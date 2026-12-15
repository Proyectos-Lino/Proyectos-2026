package pe.portal.students.service;

import pe.portal.students.model.Result;

import java.io.BufferedWriter;
import java.io.IOException;
import java.io.OutputStream;
import java.io.OutputStreamWriter;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.Iterator;
import java.util.Objects;

final class StudentCsv {
    private StudentCsv() {}

    static void write(Iterator<Result.AdminRow> rows, OutputStream output) throws IOException {
        var csv = new BufferedWriter(new OutputStreamWriter(output, StandardCharsets.UTF_8));
        csv.write('\uFEFF');
        csv.write("DNI,Nombres,Apellidos,Correo,Teléfono,Carrera,Examen,Área,Tema,Puntaje original,Nota oficial,Última consulta\r\n");
        while (rows.hasNext()) {
            var student = rows.next();
            csv.write(String.join(",", cell(student.dni()), cell(student.givenNames()), cell(student.familyNames()),
                    cell(student.email()), cell(student.phone()), cell(student.career()), cell(student.exam()),
                    cell(student.area()), cell(student.topic()), score(student.originalScore()), score(student.officialScore()),
                    cell(student.updatedAt().toString())));
            csv.write("\r\n");
        }
        csv.flush();
    }

    private static String cell(String value) {
        String text = Objects.toString(value, "");
        String leading = text.stripLeading();
        // Spreadsheet programs may interpret formula prefixes even inside CSV quotes.
        if ((!leading.isEmpty() && "=+-@＝＋－＠".indexOf(leading.charAt(0)) >= 0)
                || (!text.isEmpty() && "\t\r\n".indexOf(text.charAt(0)) >= 0)) {
            text = "'" + text;
        }
        return "\"" + text.replace("\"", "\"\"") + "\"";
    }

    private static String score(BigDecimal value) {
        return value == null ? "" : value.stripTrailingZeros().toPlainString();
    }
}
