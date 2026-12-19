package pe.portal.exams.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import pe.portal.exams.model.Exam;
import pe.portal.exams.model.ExamRequests;
import pe.portal.exams.model.KeyImport;
import pe.portal.exams.service.ExamService;
import pe.portal.exams.service.OfficialScoreFormula;
import pe.portal.shared.Page;

import java.math.BigDecimal;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/exams")
public class AdminExamController {
    private final ExamService exams;

    public AdminExamController(ExamService exams) {
        this.exams = exams;
    }

    @GetMapping
    public Page<Exam.Summary> list(@RequestParam(defaultValue = "") @Size(max = 140) String search,
                                   @RequestParam(defaultValue = "") @Size(max = 8) String status,
                                   @RequestParam(defaultValue = "0") @Min(0) @Max(10000) int page,
                                   @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return exams.list(search, status, page, size);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Exam.Configuration create(@Valid @RequestBody ExamRequests.Draft draft) {
        return exams.create(draft);
    }

    @GetMapping("/{exam}")
    public Exam.Configuration configuration(@PathVariable long exam) {
        return exams.configuration(exam);
    }

    @PutMapping("/{exam}")
    public Exam.Configuration update(@PathVariable long exam, @Valid @RequestBody ExamRequests.Draft draft) {
        return exams.update(exam, draft);
    }

    @PutMapping("/{exam}/window")
    public Exam.Configuration window(@PathVariable long exam, @RequestBody ExamRequests.AccessWindow window) {
        return exams.changeWindow(exam, window);
    }

    @PutMapping("/{exam}/status/{status}")
    public Exam.Configuration status(@PathVariable long exam, @PathVariable Exam.Status status) {
        return exams.changeStatus(exam, status);
    }

    @PostMapping("/formula-preview")
    public Map<String, BigDecimal> formula(@Valid @RequestBody ExamRequests.FormulaPreview preview) {
        return Map.of("officialScore", OfficialScoreFormula.compile(preview.formula().strip()).apply(preview.originalScore()));
    }

    @GetMapping("/{exam}/keys/{key}")
    public ResponseEntity<Exam.KeyDetails> key(@PathVariable long exam, @PathVariable long key) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(exams.keyDetails(exam, key));
    }

    @PutMapping("/{exam}/keys/{key}")
    public Exam.Configuration updateKey(@PathVariable long exam, @PathVariable long key,
                                        @Valid @RequestBody ExamRequests.KeyUpdate request) {
        return exams.updateKey(exam, key, request);
    }

    @PostMapping("/{exam}/areas/{area}/keys/preview")
    public KeyImport keyPreview(@PathVariable long exam, @PathVariable long area, @RequestPart MultipartFile file) {
        return exams.preview(exam, area, file);
    }

    @PostMapping("/{exam}/areas/{area}/keys")
    public Exam.Configuration importKeys(@PathVariable long exam, @PathVariable long area, @RequestPart MultipartFile file,
                                         @RequestParam @Size(min = 64, max = 64) String fingerprint,
                                         @RequestPart @Valid KeyImport.Confirmation confirmation) {
        return exams.importKeys(exam, area, file, fingerprint, confirmation.resolutions());
    }

    @PostMapping("/{exam}/areas/{area}/keys/manual")
    public Exam.Configuration saveManualKey(@PathVariable long exam, @PathVariable long area,
                                            @Valid @RequestBody ExamRequests.ManualKey request) {
        return exams.saveManualKey(exam, area, request);
    }

    @DeleteMapping("/{exam}/areas/{area}/keys")
    public Exam.Configuration removeKeys(@PathVariable long exam, @PathVariable long area) {
        return exams.removeKeys(exam, area);
    }
}
