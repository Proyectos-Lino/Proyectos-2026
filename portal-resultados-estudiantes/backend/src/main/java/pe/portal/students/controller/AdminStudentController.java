package pe.portal.students.controller;

import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import pe.portal.shared.Page;
import pe.portal.students.model.Result;
import pe.portal.shared.PortalException;
import pe.portal.students.service.ResultService;
import pe.portal.students.service.StudentExportService;

import java.io.IOException;
import java.nio.file.Files;
import java.util.Locale;

@RestController
public class AdminStudentController {
    private final ResultService results;
    private final StudentExportService exports;

    public AdminStudentController(ResultService results, StudentExportService exports) {
        this.results = results;
        this.exports = exports;
    }

    @GetMapping("/api/admin/students")
    public Page<Result.AdminRow> students(@RequestParam(required = false) Long exam,
                                          @RequestParam(defaultValue = "") @Size(max = 140) String search,
                                          @RequestParam(defaultValue = "0") @Min(0) @Max(10000) int page,
                                          @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return results.list(exam, search, page, size);
    }

    @GetMapping("/api/admin/students/export/{format}")
    public void export(@PathVariable String format, @RequestParam(required = false) Long exam,
                       @RequestParam(defaultValue = "") @Size(max = 140) String search,
                       HttpServletResponse response) throws IOException {
        StudentExportService.Format selected;
        try {
            selected = StudentExportService.Format.valueOf(format.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException error) {
            throw PortalException.badRequest("Elige CSV o PDF para exportar.");
        }

        var file = Files.createTempFile("portal-estudiantes-", "." + selected.extension());
        try {
            try (var output = Files.newOutputStream(file)) {
                exports.write(selected, exam, search, output);
            }
            response.setContentType(selected.contentType());
            response.setHeader(HttpHeaders.CACHE_CONTROL, "no-store");
            response.setHeader(HttpHeaders.CONTENT_DISPOSITION,
                    ContentDisposition.attachment().filename("estudiantes." + selected.extension()).build().toString());
            response.setContentLengthLong(Files.size(file));
            Files.copy(file, response.getOutputStream());
        } finally {
            Files.deleteIfExists(file);
        }
    }
}
