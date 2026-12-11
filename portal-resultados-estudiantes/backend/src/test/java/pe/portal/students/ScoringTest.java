package pe.portal.students;

import org.junit.jupiter.api.Test;
import pe.portal.exams.model.Exam;
import pe.portal.exams.service.OfficialScoreFormula;
import pe.portal.shared.PortalException;
import pe.portal.students.service.Scoring;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ScoringTest {
    private final Scoring scoring = new Scoring();
    private final Exam.Key key = new Exam.Key(2, 1, "M", "ABD-A");

    @Test
    void calculatesOriginalAndOfficialIncludingPenaltiesAndExcludedQuestions() {
        var points = scoring.calculate(exam("Resultado * 20 / 100"), key, "AE-EA");
        assertThat(points.correct()).isEqualTo(2);
        assertThat(points.wrong()).isEqualTo(1);
        assertThat(points.blank()).isEqualTo(1);
        assertThat(points.omitted()).isEqualTo(1);
        assertThat(points.originalScore()).isEqualByComparingTo("3.25");
        assertThat(points.officialScore()).isEqualByComparingTo("0.650");
    }

    @Test
    void awardsAutomaticCreditForBothBlankAndMarkedAnswers() {
        var autoKey = new Exam.Key(2, 1, "M", "A*D*A");
        var points = scoring.calculate(exam("Resultado * 20 / 100"), autoKey, "A-DEA");
        assertThat(points.correct()).isEqualTo(5);
        assertThat(points.wrong()).isZero();
        assertThat(points.blank()).isZero();
        assertThat(points.omitted()).isZero();
        assertThat(points.automaticCorrect()).isEqualTo(2);
        assertThat(points.originalScore()).isEqualByComparingTo("10");
        assertThat(points.officialScore()).isEqualByComparingTo("2");
    }

    @Test
    void supportsBlankSheetsAndConversionDisabled() {
        var points = scoring.calculate(exam(null), key, "-----");
        assertThat(points.blank()).isEqualTo(4);
        assertThat(points.officialScore()).isNull();
    }

    @Test
    void rejectsWrongChoicesAndUnexpectedQuestionCount() {
        assertThatThrownBy(() -> scoring.calculate(exam(null), key, "FAAAA")).isInstanceOf(PortalException.class);
        assertThatThrownBy(() -> scoring.calculate(exam(null), key, "AA")).isInstanceOf(PortalException.class);
    }

    @Test
    void allowsArithmeticOnlyAndReportsDivisionByZero() {
        assertThat(OfficialScoreFormula.compile("(Resultado+5) / 2").apply(new BigDecimal("4")))
                .isEqualByComparingTo("4.500");
        assertThatThrownBy(() -> OfficialScoreFormula.compile("10 / (7 - 7)")).isInstanceOf(PortalException.class);
        assertThatThrownBy(() -> OfficialScoreFormula.compile("otraVariable * 20")).isInstanceOf(PortalException.class);
    }

    private Exam exam(String formula) {
        return new Exam(1, "Admisión", Exam.Status.OPEN, 5, "ABCDE", new BigDecimal("2"),
                new BigDecimal("-0.75"), BigDecimal.ZERO, formula, null, null);
    }
}
