package pe.portal.exams;

import com.linuxense.javadbf.DBFDataType;
import com.linuxense.javadbf.DBFField;
import com.linuxense.javadbf.DBFWriter;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import pe.portal.exams.model.Exam;
import pe.portal.exams.service.DbfKeys;
import pe.portal.shared.PortalException;

import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class DbfKeysTest {
    private final DbfKeys parser = new DbfKeys();
    private final Exam exam = new Exam(1, "Admisión", Exam.Status.DRAFT, 2, "ABCDE",
            BigDecimal.ONE, BigDecimal.ZERO, BigDecimal.ZERO, null, null, null);
    private final Exam.Area area = new Exam.Area(3, "HUM", "Humanidades");

    @Test
    void listsTopicsAndBlankKeysWithoutRevealingAlternativesInPreview() {
        var file = file(new Object[]{"M", "A", "", "B"}, new Object[]{"N", "B", "D", "B"});
        var parsed = parser.read(file, exam, area);
        assertThat(parsed.preview().issues()).isEmpty();
        assertThat(parsed.preview().sourceArea()).isEqualTo("B");
        assertThat(parsed.preview().topics()).extracting("code").containsExactly("M", "N");
        assertThat(parsed.preview().topics().getFirst().missingQuestions()).containsExactly(2);
        assertThat(parsed.keys()).extracting(Exam.Key::solution).containsExactly("A-", "BD");
        assertThat(parser.read(file, exam, new Exam.Area(4, "SAL", "Salud")).preview().fingerprint())
                .isNotEqualTo(parsed.preview().fingerprint());
    }

    @Test
    void reportsInvalidAlternativesDuplicateTopicsAndMixedAreas() {
        var parsed = parser.read(file(new Object[]{"M", "F", "A", "G"}, new Object[]{"M", "B", "D", "B"}), exam, area);
        assertThat(parsed.preview().issues()).containsExactly(
                "Tema M, pregunta 1: alternativa inválida.", "Tema inválido o duplicado: M",
                "El archivo contiene varias áreas. Separa las claves en un DBF por área.");
    }

    @Test
    void allowsEveryAnswerInATopicToBeResolvedInThePreview() {
        var parsed = parser.read(file(new Object[]{"M", "", "", "B"}), exam, area);
        assertThat(parsed.preview().issues()).isEmpty();
        assertThat(parsed.preview().topics().getFirst().missingQuestions()).containsExactly(1, 2);
    }

    @Test
    void rejectsBrokenHeader() {
        assertThatThrownBy(() -> parser.read(new MockMultipartFile("file", new byte[32]), exam, area))
                .isInstanceOf(PortalException.class);
    }

    private MockMultipartFile file(Object[]... rows) {
        var out = new ByteArrayOutputStream();
        try (var writer = new DBFWriter(out)) {
            writer.setFields(new DBFField[]{field("TEMA"), field("PREG_001"), field("PREG_002"), field("AREA")});
            for (Object[] row : rows) writer.addRecord(row);
        }
        return new MockMultipartFile("file", "CLAVES.DBF", "application/octet-stream", out.toByteArray());
    }

    private DBFField field(String name) {
        return new DBFField(name, DBFDataType.CHARACTER, 1);
    }
}
