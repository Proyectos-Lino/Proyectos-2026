package pe.portal.students.model;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.util.UUID;

public final class ResultRequests {
    private ResultRequests() {}

    public record Lookup(@NotBlank @Pattern(regexp = "^[0-9]{8}$") String dni) {}

    public record Submission(@NotBlank @Pattern(regexp = "^[0-9]{8}$") String dni,
                             @Positive long keyId,
                             @NotBlank @Size(max = 250) @Pattern(regexp = "^[A-H-]+$") String answers,
                             @NotNull UUID submissionId,
                             @PositiveOrZero @Max(Integer.MAX_VALUE - 1) int revision,
                             @Valid Student.Profile profile) {}
}
