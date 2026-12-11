package pe.portal.exams.service;

import pe.portal.exams.model.Exam;
import pe.portal.exams.model.KeyImport;
import pe.portal.shared.PortalException;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

final class MissingKeyResolver {
    private MissingKeyResolver() {}

    static List<Exam.Key> resolve(DbfKeys.Parsed parsed, String alternatives, List<KeyImport.Resolution> resolutions) {
        Map<String, String> answersByTopic = new HashMap<>();
        for (var resolution : resolutions) {
            if (answersByTopic.putIfAbsent(resolution.topic(), resolution.answers()) != null) {
                throw PortalException.badRequest("La resolución del tema " + resolution.topic() + " está repetida.");
            }
        }

        var keys = parsed.keys().stream()
                .map(key -> resolveTopic(key, alternatives, answersByTopic.remove(key.topic())))
                .toList();
        if (!answersByTopic.isEmpty()) {
            throw PortalException.badRequest("Las decisiones deben corresponder a temas del archivo.");
        }
        return keys;
    }

    private static Exam.Key resolveTopic(Exam.Key key, String alternatives, String answers) {
        long missing = key.solution().chars().filter(value -> value == Exam.Key.LEGACY_OMITTED).count();
        if (missing == 0 && answers == null) return key;
        if (answers == null || answers.length() != missing) {
            throw PortalException.badRequest("Resuelve exactamente las preguntas sin clave del tema " + key.topic() + ".");
        }
        if (answers.chars().anyMatch(value -> value != Exam.Key.AUTOMATIC_CREDIT && alternatives.indexOf(value) < 0)) {
            throw PortalException.badRequest("El tema " + key.topic() + " tiene una alternativa fuera del formato del examen.");
        }

        var solution = new StringBuilder(key.solution());
        int next = 0;
        for (int index = 0; index < solution.length(); index++) {
            if (solution.charAt(index) == Exam.Key.LEGACY_OMITTED) solution.setCharAt(index, answers.charAt(next++));
        }
        return new Exam.Key(key.id(), key.areaId(), key.topic(), solution.toString());
    }
}
