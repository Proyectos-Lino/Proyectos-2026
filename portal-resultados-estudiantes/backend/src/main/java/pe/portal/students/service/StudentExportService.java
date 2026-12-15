package pe.portal.students.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.portal.shared.PortalException;
import pe.portal.students.repository.ResultRepository;

import java.io.IOException;
import java.io.OutputStream;
import java.util.concurrent.Semaphore;

@Service
public class StudentExportService {
    private final ResultRepository results;
    private final Semaphore exports = new Semaphore(1);

    public StudentExportService(ResultRepository results) {
        this.results = results;
    }

    @Transactional(readOnly = true, timeout = 25)
    public void write(Format format, Long exam, String search, OutputStream output) throws IOException {
        if (!exports.tryAcquire()) {
            throw PortalException.conflict("Ya se está preparando una exportación. Inténtalo en unos instantes.");
        }
        try (var rows = results.export(exam, search.strip())) {
            switch (format) {
                case CSV -> StudentCsv.write(rows.iterator(), output);
                case PDF -> StudentPdf.write(rows.iterator(), exam, search.strip(), output);
            }
        } finally {
            exports.release();
        }
    }

    public enum Format {
        CSV("csv", "text/csv;charset=UTF-8"),
        PDF("pdf", "application/pdf");

        private final String extension;
        private final String contentType;

        Format(String extension, String contentType) {
            this.extension = extension;
            this.contentType = contentType;
        }

        public String extension() { return extension; }
        public String contentType() { return contentType; }
    }
}
