package pe.portal.exams.model;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

public final class ExamRequests {
    private ExamRequests() {}

    public record Area(@NotBlank @Pattern(regexp = "^[A-Za-z0-9_-]{1,16}$") String code,
                       @NotBlank @Size(max = 80) String name) {}

    public record Draft(@NotBlank @Size(max = 140) String title,
                        @NotNull @Min(1) @Max(250) Integer questionCount,
                        @NotBlank @Pattern(regexp = "^[A-H]{2,8}$") String alternatives,
                        @NotNull @Positive @Digits(integer = 6, fraction = 4) BigDecimal pointsCorrect,
                        @NotNull @Digits(integer = 6, fraction = 4) BigDecimal pointsWrong,
                        @NotNull @Digits(integer = 6, fraction = 4) BigDecimal pointsBlank,
                        @Size(max = 200) String officialFormula,
                        OffsetDateTime opensAt, OffsetDateTime closesAt,
                        @NotNull @Size(max = 30) List<@NotNull @Valid Area> areas) {}

    public record ManualKey(
            @NotBlank @Pattern(regexp = "^[A-Z0-9_-]{1,16}$") String topic,
            @NotBlank @Pattern(regexp = "^[A-H*]{1,250}$") String answers,
            boolean replaceExisting) {}

    public record KeyUpdate(
            @NotBlank @Pattern(regexp = "^[A-H*-]{1,250}$") String previousAnswers,
            @NotBlank @Pattern(regexp = "^[A-H*]{1,250}$") String answers) {}

    public record AccessWindow(OffsetDateTime opensAt, OffsetDateTime closesAt) {}

    public record FormulaPreview(@NotBlank @Size(max = 200) String formula,
                                 @NotNull @Digits(integer = 12, fraction = 4) BigDecimal originalScore) {}
}
