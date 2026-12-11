package pe.portal.students.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.portal.exams.repository.ExamRepository;
import pe.portal.shared.Page;
import pe.portal.shared.PortalException;
import pe.portal.students.model.Result;
import pe.portal.students.model.ResultRequests;
import pe.portal.students.repository.ResultRepository;
import pe.portal.students.repository.StudentRepository;

import java.util.Objects;
import java.util.Optional;

@Service
public class ResultService {
    private final ExamRepository exams;
    private final StudentRepository students;
    private final ResultRepository results;
    private final Scoring scoring;

    public ResultService(ExamRepository exams, StudentRepository students, ResultRepository results, Scoring scoring) {
        this.exams = exams;
        this.students = students;
        this.results = results;
        this.scoring = scoring;
    }

    @Transactional(readOnly = true, timeout = 5)
    public Result.Lookup lookup(long exam, String dni) {
        exams.available(exam, false).orElseThrow(() -> closed());
        return new Result.Lookup(results.find(exam, dni).map(Result.Stored::result).orElse(null));
    }

    @Transactional(timeout = 5)
    public Result.View submit(long examId, ResultRequests.Submission request) {
        var exam = exams.available(examId, true).orElseThrow(() -> closed());
        var stored = results.find(examId, request.dni()).orElse(null);
        if (stored != null && stored.submissionId().equals(request.submissionId())) return stored.result();
        if (stored == null && request.profile() == null) {
            throw PortalException.badRequest("Completa tus datos para solicitar tu primer resultado.");
        }
        int currentRevision = stored == null ? 0 : stored.result().revision();
        if (currentRevision != request.revision()) throw stale();

        var grading = exams.gradingKey(examId, request.keyId())
                .orElseThrow(() -> PortalException.badRequest("Selecciona un tema disponible en este examen."));
        var key = grading.key();
        var points = scoring.calculate(exam, key, request.answers());
        Optional<Result.Version> saved;
        if (stored == null) {
            long student = students.findOrRegister(request.dni(), request.profile());
            saved = results.create(examId, student, request, points);
        } else {
            saved = results.replace(examId, request, points);
        }

        if (saved.isPresent()) {
            var version = saved.get();
            return new Result.View(key.id(), key.topic(), grading.area(), request.answers(), version.revision(),
                    points, version.updatedAt());
        }
        var latest = results.find(examId, request.dni()).orElseThrow(this::stale);
        if (!Objects.equals(latest.submissionId(), request.submissionId())) throw stale();
        return latest.result();
    }

    @Transactional(readOnly = true)
    public Page<Result.AdminRow> list(Long exam, String search, int page, int size) {
        return results.list(exam, search.strip(), page, size);
    }

    private PortalException closed() {
        return PortalException.notFound("La consulta para este examen no está disponible.");
    }

    private PortalException stale() {
        return PortalException.conflict("Este resultado cambió en otra sesión. Vuelve a consultarlo antes de guardar.");
    }
}
