package pe.portal.students.controller;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import pe.portal.shared.Page;
import pe.portal.students.model.Result;
import pe.portal.students.service.ResultService;

@RestController
public class AdminStudentController {
    private final ResultService results;

    public AdminStudentController(ResultService results) {
        this.results = results;
    }

    @GetMapping("/api/admin/students")
    public Page<Result.AdminRow> students(@RequestParam(required = false) Long exam,
                                          @RequestParam(defaultValue = "") @Size(max = 140) String search,
                                          @RequestParam(defaultValue = "0") @Min(0) @Max(10000) int page,
                                          @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return results.list(exam, search, page, size);
    }
}
