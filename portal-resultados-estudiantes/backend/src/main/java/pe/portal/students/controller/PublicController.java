package pe.portal.students.controller;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import pe.portal.exams.model.Exam;
import pe.portal.exams.service.ExamService;
import pe.portal.security.RequestLimits;
import pe.portal.students.model.Result;
import pe.portal.students.model.ResultRequests;
import pe.portal.students.service.ResultService;

import java.util.List;

@RestController
@RequestMapping("/api/public/exams")
public class PublicController {
    private final ExamService exams;
    private final ResultService results;

    private final RequestLimits limits;

    public PublicController(ExamService exams, ResultService results, RequestLimits limits) {
        this.exams = exams;
        this.results = results;
        this.limits = limits;
    }

    @GetMapping
    public List<Exam.Summary> exams() {
        return exams.publicExams();
    }

    @GetMapping("/{exam}")
    public Exam.PublicExam configuration(@PathVariable long exam) {
        return exams.publicExam(exam);
    }

    @PostMapping("/{exam}/lookup")
    public Result.Lookup lookup(@PathVariable long exam, @Valid @RequestBody ResultRequests.Lookup request) {
        limits.require("lookup", request.dni(), 30);
        return results.lookup(exam, request.dni());
    }

    @PostMapping("/{exam}/results")
    public Result.View submit(@PathVariable long exam, @Valid @RequestBody ResultRequests.Submission request) {
        limits.require("grade", request.dni(), 20);
        return results.submit(exam, request);
    }
}
