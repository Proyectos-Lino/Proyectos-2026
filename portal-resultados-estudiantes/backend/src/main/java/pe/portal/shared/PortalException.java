package pe.portal.shared;

import org.springframework.http.HttpStatus;

public final class PortalException extends RuntimeException {
    private final HttpStatus status;

    public PortalException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus status() { return status; }

    public static PortalException badRequest(String message) {
        return new PortalException(HttpStatus.BAD_REQUEST, message);
    }

    public static PortalException conflict(String message) {
        return new PortalException(HttpStatus.CONFLICT, message);
    }

    public static PortalException notFound(String message) {
        return new PortalException(HttpStatus.NOT_FOUND, message);
    }

    public static PortalException tooManyRequests() {
        return new PortalException(HttpStatus.TOO_MANY_REQUESTS, "Hay muchas solicitudes. Espera un momento y vuelve a intentarlo.");
    }
}
