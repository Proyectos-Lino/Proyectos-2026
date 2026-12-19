package pe.portal.exams.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import pe.portal.exams.model.Exam;
import pe.portal.exams.model.ExamRequests;
import pe.portal.exams.model.KeyImport;
import pe.portal.exams.repository.ExamRepository;
import pe.portal.shared.Page;
import pe.portal.shared.PortalException;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;

@Service
public class ExamService {
    private final ExamRepository exams;
    private final DbfKeys dbf;

    public ExamService(ExamRepository exams, DbfKeys dbf) {
        this.exams = exams;
        this.dbf = dbf;
    }

    public Page<Exam.Summary> list(String search, String status, int page, int size) {
        return exams.list(search.strip(), status, page, size);
    }

    @Transactional(readOnly = true)
    public Exam.Configuration configuration(long id) {
        return configuration(require(id, false));
    }

    public List<Exam.Summary> publicExams() {
        return exams.publicExams();
    }

    @Transactional(readOnly = true)
    public Exam.PublicExam publicExam(long id) {
        var exam = exams.available(id, false).orElseThrow(() -> PortalException.notFound("Este examen no está disponible."));
        return new Exam.PublicExam(exam.id(), exam.title(), exam.questionCount(), exam.alternatives(),
                exams.areas(id), exams.topics(id));
    }

    @Transactional
    public Exam.Configuration create(ExamRequests.Draft request) {
        String formula = validateDraft(request);
        long id = exams.create(request, formula);
        saveAreas(id, request.areas());
        return configuration(id);
    }

    @Transactional
    public Exam.Configuration update(long id, ExamRequests.Draft request) {
        var previous = draft(id, true);
        String formula = validateDraft(request);
        var current = exams.areas(id).stream().map(Exam.Area::code).collect(Collectors.toSet());
        var requested = request.areas().isEmpty() ? java.util.Set.of("") : request.areas().stream()
                .map(ExamRequests.Area::code).map(code -> code.toUpperCase(Locale.ROOT)).collect(Collectors.toSet());
        boolean areasChanged = !current.equals(requested);
        boolean formatChanged = previous.questionCount() != request.questionCount()
                || !previous.alternatives().equals(request.alternatives());
        if ((areasChanged || formatChanged) && !exams.topics(id).isEmpty()) {
            throw PortalException.conflict("Retira las claves antes de cambiar los códigos de área o el formato de las preguntas.");
        }
        exams.update(id, request, formula);
        if (areasChanged) exams.deleteAreas(id);
        saveAreas(id, request.areas());
        return configuration(id);
    }

    @Transactional
    public Exam.Configuration changeWindow(long id, ExamRequests.AccessWindow request) {
        require(id, true);
        validateWindow(request.opensAt(), request.closesAt());
        exams.updateWindow(id, request);
        return configuration(id);
    }

    @Transactional
    public Exam.Configuration changeStatus(long id, Exam.Status status) {
        var exam = require(id, true);
        if (status == Exam.Status.DRAFT || (status == Exam.Status.CLOSED && exam.status() == Exam.Status.DRAFT)) {
            throw PortalException.conflict("Este cambio de estado no está disponible.");
        }
        if (status == Exam.Status.OPEN) {
            var config = configuration(exam);
            if (config.areas().stream().anyMatch(area -> config.topics().stream().noneMatch(topic -> topic.areaId() == area.id()))) {
                throw PortalException.conflict("Carga al menos una clave en cada área antes de habilitar la consulta.");
            }
            if (exam.status() == Exam.Status.DRAFT) {
                if (config.topics().stream().anyMatch(topic -> topic.omitted() > 0)) {
                    throw PortalException.conflict("Completa las claves pendientes mediante DBF o registro manual antes de habilitar el examen.");
                }
                validateFormulaForScores(exam, config.topics());
            }
        }
        exams.updateStatus(id, status);
        return configuration(id);
    }

    @Transactional(readOnly = true)
    public KeyImport preview(long id, long area, MultipartFile file) {
        var exam = draft(id, false);
        return dbf.read(file, exam, area(id, area)).preview();
    }

    @Transactional
    public Exam.Configuration importKeys(long id, long area, MultipartFile file, String fingerprint,
                                         List<KeyImport.Resolution> resolutions) {
        var exam = draft(id, true);
        var parsed = dbf.read(file, exam, area(id, area));
        if (!parsed.preview().fingerprint().equals(fingerprint)) {
            throw PortalException.conflict("El archivo o el formato cambió. Revisa la vista previa nuevamente.");
        }
        if (!parsed.preview().issues().isEmpty()) {
            throw PortalException.badRequest("Corrige los problemas del DBF antes de importar.");
        }
        var keys = MissingKeyResolver.resolve(parsed, exam.alternatives(), resolutions);
        keys.forEach(key -> exams.putKey(id, area, key.topic(), key.solution()));
        return configuration(id);
    }

    @Transactional(readOnly = true)
    public Exam.KeyDetails keyDetails(long id, long keyId) {
        var exam = require(id, false);
        return new Exam.KeyDetails(requireKey(id, keyId), exam.status() == Exam.Status.DRAFT);
    }

    @Transactional
    public Exam.Configuration updateKey(long id, long keyId, ExamRequests.KeyUpdate request) {
        var exam = draft(id, true);
        var key = requireKey(id, keyId);
        if (!key.solution().equals(request.previousAnswers())) {
            throw PortalException.conflict("La clave cambió. Cierra el editor y vuelve a abrir la clave antes de guardar.");
        }
        validateKeyAnswers(exam, request.answers());
        exams.updateKey(id, keyId, request.answers());
        return configuration(exam);
    }

    @Transactional
    public Exam.Configuration saveManualKey(long id, long area, ExamRequests.ManualKey request) {
        var exam = draft(id, true);
        area(id, area);
        String answers = request.answers();
        validateKeyAnswers(exam, answers);
        if (exams.hasKey(id, area, request.topic()) != request.replaceExisting()) {
            throw PortalException.conflict("Cambió la disponibilidad de la clave del tema. Actualiza el examen y revisa la clave antes de guardar.");
        }
        exams.putKey(id, area, request.topic(), answers);
        return configuration(exam);
    }

    @Transactional
    public Exam.Configuration removeKeys(long id, long area) {
        draft(id, true);
        area(id, area);
        exams.deleteKeys(id, area);
        return configuration(id);
    }

    private Exam.Key requireKey(long exam, long keyId) {
        return exams.gradingKey(exam, keyId).map(Exam.GradingKey::key)
                .orElseThrow(() -> PortalException.notFound("La clave no existe en este examen."));
    }

    private void validateKeyAnswers(Exam exam, String answers) {
        if (answers.length() != exam.questionCount()) {
            throw PortalException.badRequest("La clave debe tener exactamente " + exam.questionCount() + " respuestas.");
        }
        for (int index = 0; index < answers.length(); index++) {
            char answer = answers.charAt(index);
            if (answer != Exam.Key.AUTOMATIC_CREDIT && exam.alternatives().indexOf(answer) < 0) {
                throw PortalException.badRequest("Pregunta " + (index + 1) + ": la alternativa no está configurada para este examen.");
            }
        }
    }

    private Exam require(long id, boolean lock) {
        return exams.find(id, lock).orElseThrow(() -> PortalException.notFound("El examen seleccionado no existe."));
    }

    private Exam draft(long id, boolean lock) {
        var exam = require(id, lock);
        if (exam.status() != Exam.Status.DRAFT) {
            throw PortalException.conflict("Las reglas y las claves quedan fijas al habilitar el examen.");
        }
        return exam;
    }

    private Exam.Area area(long id, long area) {
        return exams.areas(id).stream().filter(item -> item.id() == area).findFirst()
                .orElseThrow(() -> PortalException.notFound("El área no pertenece a este examen."));
    }

    private Exam.Configuration configuration(Exam exam) {
        return new Exam.Configuration(exam, exams.areas(exam.id()), exams.topics(exam.id()));
    }

    private void saveAreas(long id, List<ExamRequests.Area> areas) {
        if (areas.isEmpty()) exams.putArea(id, "", null);
        areas.forEach(area -> exams.putArea(id, area.code().toUpperCase(Locale.ROOT), area.name().strip()));
    }

    private String validateDraft(ExamRequests.Draft draft) {
        validateWindow(draft.opensAt(), draft.closesAt());
        if (draft.alternatives().chars().distinct().count() != draft.alternatives().length()) {
            throw PortalException.badRequest("Las alternativas deben ser distintas.");
        }
        if (draft.areas().stream().map(area -> area.code().toUpperCase(Locale.ROOT)).distinct().count() != draft.areas().size()) {
            throw PortalException.badRequest("Los códigos de área deben ser únicos.");
        }
        if (draft.areas().stream().map(area -> area.name().strip().toLowerCase(Locale.ROOT)).distinct().count() != draft.areas().size()) {
            throw PortalException.badRequest("Los nombres de área deben ser distintos.");
        }
        String formula = draft.officialFormula() == null ? null : draft.officialFormula().strip();
        OfficialScoreFormula.compile(formula);
        return formula;
    }

    private void validateFormulaForScores(Exam exam, List<Exam.Topic> topics) {
        if (exam.officialFormula() == null) return;
        var formula = OfficialScoreFormula.compile(exam.officialFormula());
        var creditCounts = topics.stream().map(Exam.Topic::automaticCorrect).distinct().toList();
        var base = exam.pointsBlank();
        var correctDelta = exam.pointsCorrect().subtract(base);
        var wrongDelta = exam.pointsWrong().subtract(base);
        for (int automaticCorrect : creditCounts) {
            int total = exam.questionCount() - automaticCorrect;
            var allBlank = base.multiply(BigDecimal.valueOf(total))
                    .add(exam.pointsCorrect().multiply(BigDecimal.valueOf(automaticCorrect)));
            for (int correct = 0; correct <= total; correct++) {
                var initial = allBlank.add(correctDelta.multiply(BigDecimal.valueOf(correct)));
                for (int wrong = 0; wrong <= total - correct; wrong++) {
                    try {
                        formula.apply(initial.add(wrongDelta.multiply(BigDecimal.valueOf(wrong))));
                    } catch (PortalException error) {
                        throw PortalException.conflict("Ajusta la fórmula antes de habilitar el examen. " + error.getMessage()
                                + " (correctas: " + (correct + automaticCorrect) + ", incorrectas: " + wrong + ", en blanco: " + (total - correct - wrong) + ").");
                    }
                    if (wrongDelta.signum() == 0) break;
                }
                if (correctDelta.signum() == 0 && wrongDelta.signum() == 0) break;
            }
        }
    }

    private void validateWindow(OffsetDateTime opens, OffsetDateTime closes) {
        if (opens != null && closes != null && !closes.isAfter(opens)) {
            throw PortalException.badRequest("El cierre debe ser posterior a la apertura.");
        }
    }
}
