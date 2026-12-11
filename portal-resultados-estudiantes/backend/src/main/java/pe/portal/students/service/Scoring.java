package pe.portal.students.service;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import org.springframework.stereotype.Component;
import pe.portal.exams.model.Exam;
import pe.portal.exams.service.OfficialScoreFormula;
import pe.portal.shared.PortalException;
import pe.portal.students.model.Result;

import java.math.BigDecimal;
import java.util.function.UnaryOperator;

@Component
public class Scoring {
    private final Cache<String, UnaryOperator<BigDecimal>> formulas = Caffeine.newBuilder().maximumSize(128).build();

    public Result.Points calculate(Exam exam, Exam.Key key, String answers) {
        if (answers.length() != exam.questionCount()
                || answers.chars().anyMatch(answer -> answer != '-' && exam.alternatives().indexOf(answer) < 0)) {
            throw PortalException.badRequest("Las respuestas deben coincidir con el formato del examen.");
        }
        int correct = 0;
        int wrong = 0;
        int blank = 0;
        int omitted = 0;
        int automaticCorrect = 0;
        for (int index = 0; index < answers.length(); index++) {
            char expected = key.solution().charAt(index);
            char actual = answers.charAt(index);
            if (expected == Exam.Key.AUTOMATIC_CREDIT) {
                automaticCorrect++;
                correct++;
            } else if (expected == Exam.Key.LEGACY_OMITTED) omitted++;
            else if (actual == '-') blank++;
            else if (actual == expected) correct++;
            else wrong++;
        }
        BigDecimal original = exam.pointsCorrect().multiply(BigDecimal.valueOf(correct))
                .add(exam.pointsWrong().multiply(BigDecimal.valueOf(wrong)))
                .add(exam.pointsBlank().multiply(BigDecimal.valueOf(blank)));
        String formula = exam.officialFormula();
        BigDecimal official = formula == null ? null : formulas.get(formula, OfficialScoreFormula::compile).apply(original);
        return new Result.Points(correct, wrong, blank, omitted, automaticCorrect, original, official);
    }
}
