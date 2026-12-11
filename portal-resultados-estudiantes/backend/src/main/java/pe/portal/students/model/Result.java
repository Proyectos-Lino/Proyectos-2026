package pe.portal.students.model;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

public final class Result {
    private Result() {}

    public record Points(int correct, int wrong, int blank, int omitted, int automaticCorrect, BigDecimal originalScore, BigDecimal officialScore) {}

    public record View(long keyId, String topic, String area, String answers, int revision, Points points, OffsetDateTime updatedAt) {}

    public record Version(int revision, OffsetDateTime updatedAt) {}

    public record Stored(View result, UUID submissionId) {}

    public record Lookup(View result) {}

    public record AdminRow(String dni, String givenNames, String familyNames, String phone, String email, String career,
                           long examId, String exam, String area, String topic, BigDecimal originalScore,
                           BigDecimal officialScore, int revision, OffsetDateTime updatedAt) {}
}
