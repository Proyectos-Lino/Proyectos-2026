package pe.portal.exams.model;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

public record KeyImport(String fingerprint, int questionCount, String sourceArea, List<Topic> topics, List<String> issues) {
    public record Topic(String code, List<Integer> missingQuestions) {}

    public record Confirmation(@NotNull @Size(max = 100) List<@NotNull @Valid Resolution> resolutions) {}

    /** Answers in the same order as the topic's missing question numbers. */
    public record Resolution(@NotNull @Pattern(regexp = "^[A-Z0-9_-]{1,16}$") String topic,
                             @NotNull @Pattern(regexp = "^[A-H*]{1,250}$") String answers) {}
}
