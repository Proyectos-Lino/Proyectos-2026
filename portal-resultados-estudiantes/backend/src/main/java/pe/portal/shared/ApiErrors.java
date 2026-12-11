package pe.portal.shared;

import org.springframework.dao.QueryTimeoutException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.CannotGetJdbcConnectionException;
import org.springframework.transaction.CannotCreateTransactionException;
import org.springframework.transaction.TransactionTimedOutException;
import org.springframework.http.ProblemDetail;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;

import java.util.LinkedHashMap;

@RestControllerAdvice
public class ApiErrors {
    @ExceptionHandler(PortalException.class)
    public ProblemDetail operation(PortalException error) {
        return ProblemDetail.forStatusAndDetail(error.status(), error.getMessage());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ProblemDetail fields(MethodArgumentNotValidException error) {
        var messages = new LinkedHashMap<String, String>();
        error.getBindingResult().getFieldErrors().forEach(field ->
                messages.putIfAbsent(field.getField(), field.getDefaultMessage()));
        var problem = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Revisa los datos ingresados.");
        problem.setProperty("fields", messages);
        return problem;
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, HandlerMethodValidationException.class,
            MethodArgumentTypeMismatchException.class, MissingServletRequestPartException.class})
    public ProblemDetail malformed(Exception error) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Los datos enviados tienen un formato inválido.");
    }

    @ExceptionHandler({CannotGetJdbcConnectionException.class, CannotCreateTransactionException.class,
            QueryTimeoutException.class, TransactionTimedOutException.class})
    public ResponseEntity<ProblemDetail> temporarilyUnavailable(RuntimeException error) {
        var status = HttpStatus.SERVICE_UNAVAILABLE;
        return ResponseEntity.status(status).header("Retry-After", "3")
                .body(ProblemDetail.forStatusAndDetail(status, "El portal está ocupado. Inténtalo nuevamente en unos instantes."));
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ProblemDetail fileSize(MaxUploadSizeExceededException error) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.PAYLOAD_TOO_LARGE, "El archivo DBF supera 256 KB.");
    }
}
