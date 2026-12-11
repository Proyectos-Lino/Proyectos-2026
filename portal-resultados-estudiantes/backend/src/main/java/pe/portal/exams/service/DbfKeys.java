package pe.portal.exams.service;

import com.linuxense.javadbf.DBFException;
import com.linuxense.javadbf.DBFReader;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;
import pe.portal.exams.model.Exam;
import pe.portal.exams.model.KeyImport;
import pe.portal.shared.PortalException;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.*;
import java.util.regex.Pattern;

@Component
public class DbfKeys {
    private static final Pattern QUESTION = Pattern.compile("^PREG_(\\d{1,3})$");
    private static final Pattern TOPIC = Pattern.compile("^[A-Z0-9_-]{1,16}$");
    private static final int MAX_RECORDS = 100;

    public Parsed read(MultipartFile file, Exam exam, Exam.Area area) {
        byte[] data;
        try {
            data = file.getBytes();
        } catch (IOException error) {
            throw PortalException.badRequest("No se pudo leer el archivo.");
        }
        validateHeader(data);

        var codes = new HashSet<String>();
        var sourceAreas = new TreeSet<String>();
        var topics = new ArrayList<KeyImport.Topic>();
        var keys = new ArrayList<Exam.Key>();
        var issues = new ArrayList<String>();
        try (var reader = new DBFReader(new ByteArrayInputStream(data), StandardCharsets.ISO_8859_1)) {
            var fields = fields(reader, exam.questionCount());
            Object[] row;
            while ((row = reader.nextRecord()) != null) {
                if ("T".equals(value(row, fields.cancelled())) || Boolean.TRUE.equals(object(row, fields.cancelled()))) {
                    continue;
                }
                String sourceArea = value(row, fields.area());
                if (!sourceArea.isBlank()) sourceAreas.add(sourceArea);
                String code = value(row, fields.topic());
                if (!TOPIC.matcher(code).matches() || !codes.add(code)) {
                    issues.add("Tema inválido o duplicado: " + (code.isBlank() ? "(vacío)" : code));
                    continue;
                }
                addTopic(exam, row, fields, code, topics, keys, issues);
            }
        } catch (DBFException | IndexOutOfBoundsException | NegativeArraySizeException error) {
            throw PortalException.badRequest("El archivo DBF está dañado o su formato no es compatible.");
        }
        if (topics.isEmpty()) issues.add("El archivo no contiene claves activas.");
        if (sourceAreas.size() > 1) issues.add("El archivo contiene varias áreas. Separa las claves en un DBF por área.");
        var preview = new KeyImport(fingerprint(data, exam, area), exam.questionCount(),
                sourceAreas.size() == 1 ? sourceAreas.first() : null, topics, issues);
        return new Parsed(preview, keys);
    }

    private void addTopic(Exam exam, Object[] row, Fields fields, String code, List<KeyImport.Topic> topics,
                          List<Exam.Key> keys, List<String> issues) {
        var missing = new ArrayList<Integer>();
        var solution = new StringBuilder(exam.questionCount());
        for (int question = 1; question <= exam.questionCount(); question++) {
            String answer = value(row, fields.questions()[question - 1]);
            if (answer.isBlank() || answer.equals("-")) {
                missing.add(question);
                solution.append(Exam.Key.LEGACY_OMITTED);
            } else if (answer.length() == 1 && exam.alternatives().contains(answer)) {
                solution.append(answer);
            } else {
                issues.add("Tema " + code + ", pregunta " + question + ": alternativa inválida.");
            }
        }
        topics.add(new KeyImport.Topic(code, missing));
        keys.add(new Exam.Key(0, 0, code, solution.toString()));
    }

    private Fields fields(DBFReader reader, int count) {
        int[] questions = new int[count];
        Arrays.fill(questions, -1);
        int topic = -1;
        int cancelled = -1;
        int area = -1;
        for (int index = 0; index < reader.getFieldCount(); index++) {
            String name = reader.getField(index).getName().strip().toUpperCase(Locale.ROOT);
            if (name.equals("TEMA")) topic = index;
            if (name.equals("ANULADO")) cancelled = index;
            if (name.equals("AREA")) area = index;
            var matcher = QUESTION.matcher(name);
            if (matcher.matches()) {
                int number = Integer.parseInt(matcher.group(1));
                if (number < 1 || number > count || questions[number - 1] >= 0) {
                    throw PortalException.badRequest("La numeración de preguntas del DBF no coincide con el examen.");
                }
                questions[number - 1] = index;
            }
        }
        if (topic < 0 || Arrays.stream(questions).anyMatch(index -> index < 0)) {
            throw PortalException.badRequest("Se requieren la columna TEMA y todas las columnas PREG_001 a PREG_"
                    + String.format("%03d", count) + ".");
        }
        return new Fields(topic, cancelled, area, questions);
    }

    private void validateHeader(byte[] data) {
        if (data.length < 33 || data.length > 256 * 1024) throw PortalException.badRequest("Selecciona un archivo DBF válido.");
        var bytes = ByteBuffer.wrap(data).order(ByteOrder.LITTLE_ENDIAN);
        long rows = Integer.toUnsignedLong(bytes.getInt(4));
        int header = Short.toUnsignedInt(bytes.getShort(8));
        int width = Short.toUnsignedInt(bytes.getShort(10));
        if (rows < 1 || rows > MAX_RECORDS || header < 33 || header > 12_000 || width < 2
                || header + rows * width > data.length) {
            throw PortalException.badRequest("El encabezado del DBF no es válido o hay más de 100 filas.");
        }
    }

    private String fingerprint(byte[] data, Exam exam, Exam.Area area) {
        try {
            var digest = MessageDigest.getInstance("SHA-256");
            digest.update((exam.id() + ":" + area.id() + ":" + exam.questionCount() + ":" + exam.alternatives() + ":")
                    .getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest.digest(data));
        } catch (NoSuchAlgorithmException error) {
            throw new IllegalStateException(error);
        }
    }

    private static String value(Object[] row, int index) {
        return Objects.toString(object(row, index), "").strip().toUpperCase(Locale.ROOT);
    }

    private static Object object(Object[] row, int index) {
        return index < 0 ? null : row[index];
    }

    public record Parsed(KeyImport preview, List<Exam.Key> keys) {}

    private record Fields(int topic, int cancelled, int area, int[] questions) {}
}
