package pe.portal.exams.service;

import org.junit.jupiter.api.Test;
import pe.portal.exams.model.Exam;
import pe.portal.exams.model.KeyImport;
import pe.portal.shared.PortalException;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class MissingKeyResolverTest {
    private final DbfKeys.Parsed parsed = new DbfKeys.Parsed(null, List.of(
            new Exam.Key(0, 0, "M", "-B-"), new Exam.Key(0, 0, "N", "CCA")));

    @Test
    void combinesManualKeysAndAutomaticCreditWithoutChangingOtherTopics() {
        var resolved = MissingKeyResolver.resolve(parsed, "ABCD", List.of(new KeyImport.Resolution("M", "D*")));
        assertThat(resolved).extracting(Exam.Key::solution).containsExactly("DB*", "CCA");
    }

    @Test
    void rejectsIncompleteOrUnrelatedDecisions() {
        assertThatThrownBy(() -> MissingKeyResolver.resolve(parsed, "ABCD", List.of(new KeyImport.Resolution("M", "D"))))
                .isInstanceOf(PortalException.class).hasMessageContaining("preguntas sin clave del tema M");
        assertThatThrownBy(() -> MissingKeyResolver.resolve(parsed, "ABCD",
                List.of(new KeyImport.Resolution("M", "DD"), new KeyImport.Resolution("X", "*"))))
                .isInstanceOf(PortalException.class).hasMessageContaining("temas del archivo");
        assertThatThrownBy(() -> MissingKeyResolver.resolve(parsed, "ABCD", List.of(new KeyImport.Resolution("M", "EE"))))
                .isInstanceOf(PortalException.class).hasMessageContaining("fuera del formato");
        assertThatThrownBy(() -> MissingKeyResolver.resolve(parsed, "ABCD",
                List.of(new KeyImport.Resolution("M", "**"), new KeyImport.Resolution("N", "D"))))
                .isInstanceOf(PortalException.class).hasMessageContaining("preguntas sin clave del tema N");
    }
}
