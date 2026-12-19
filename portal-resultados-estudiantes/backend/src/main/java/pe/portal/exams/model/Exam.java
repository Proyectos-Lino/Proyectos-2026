package pe.portal.exams.model;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

public record Exam(long id, String title, Status status, int questionCount, String alternatives,
                   BigDecimal pointsCorrect, BigDecimal pointsWrong, BigDecimal pointsBlank,
                   String officialFormula, OffsetDateTime opensAt, OffsetDateTime closesAt) {
    public enum Status { DRAFT, OPEN, CLOSED }

    public record Area(long id, String code, String name) {}
    public record Topic(long id, long areaId, String topic, int omitted, int automaticCorrect) {}
    public record Key(long id, long areaId, String topic, String solution) {
        public static final char AUTOMATIC_CREDIT = '*';
        public static final char LEGACY_OMITTED = '-';
    }
    public record KeyDetails(Key key, boolean editable) {}
    public record GradingKey(Key key, String area) {}
    public record Configuration(Exam exam, List<Area> areas, List<Topic> topics) {}

    public record PublicExam(long id, String title, int questionCount, String alternatives,
                             List<Area> areas, List<Topic> topics) {}

    public record Summary(long id, String title, Status status, int questionCount,
                          OffsetDateTime opensAt, OffsetDateTime closesAt) {}
}
