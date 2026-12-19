package pe.portal.exams.repository;

import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import pe.portal.exams.model.Exam;
import pe.portal.exams.model.ExamRequests;
import pe.portal.shared.Page;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public class ExamRepository {
    private static final String AVAILABLE = """
            status='OPEN' AND (opens_at IS NULL OR opens_at<=now())
            AND (closes_at IS NULL OR closes_at>now())
            """;

    private final JdbcClient db;

    public ExamRepository(JdbcClient db) {
        this.db = db;
    }

    public Optional<Exam> find(long id, boolean lock) {
        return db.sql("SELECT * FROM exams WHERE id=:id" + (lock ? " FOR UPDATE" : ""))
                .param("id", id).query(ExamRepository::exam).optional();
    }

    public Optional<Exam> available(long id, boolean lock) {
        return db.sql("SELECT * FROM exams WHERE id=:id AND " + AVAILABLE + (lock ? " FOR SHARE" : ""))
                .param("id", id).query(ExamRepository::exam).optional();
    }

    public List<Exam.Summary> publicExams() {
        return db.sql("SELECT * FROM exams WHERE " + AVAILABLE + " ORDER BY id DESC LIMIT 100")
                .query(summaryMapper()).list();
    }

    public Page<Exam.Summary> list(String search, String status, int page, int size) {
        String filter = """
                 FROM exams WHERE
                 (:search='' OR strpos(lower(title), lower(:search))>0) AND (:status='' OR status=:status)
                """;
        long total = db.sql("SELECT count(*)" + filter).param("search", search).param("status", status)
                .query(Long.class).single();
        List<Exam.Summary> items = db.sql("SELECT *" + filter + " ORDER BY id DESC LIMIT :size OFFSET :offset")
                .param("search", search).param("status", status).param("size", size).param("offset", (long) page * size)
                .query(summaryMapper()).list();
        return new Page<>(items, total, page, size);
    }

    public long create(ExamRequests.Draft draft, String formula) {
        return draftParams(db.sql("""
                INSERT INTO exams(title,question_count,alternatives,points_correct,points_wrong,points_blank,
                                  official_formula,opens_at,closes_at)
                VALUES(:title,:count,:alternatives,:correct,:wrong,:blank,:formula,:opens,:closes) RETURNING id
                """), draft, formula).query(Long.class).single();
    }

    public void update(long id, ExamRequests.Draft draft, String formula) {
        draftParams(db.sql("""
                UPDATE exams SET title=:title,question_count=:count,alternatives=:alternatives,
                    points_correct=:correct,points_wrong=:wrong,points_blank=:blank,
                    official_formula=:formula,opens_at=:opens,closes_at=:closes WHERE id=:id
                """), draft, formula).param("id", id).update();
    }

    public void updateWindow(long id, ExamRequests.AccessWindow window) {
        db.sql("UPDATE exams SET opens_at=:opens,closes_at=:closes WHERE id=:id")
                .param("opens", window.opensAt()).param("closes", window.closesAt()).param("id", id).update();
    }

    public void updateStatus(long id, Exam.Status status) {
        db.sql("UPDATE exams SET status=:status WHERE id=:id").param("status", status.name()).param("id", id).update();
    }

    public List<Exam.Area> areas(long id) {
        return db.sql("SELECT id,code,name FROM exam_areas WHERE exam_id=:id ORDER BY id")
                .param("id", id).query((row, index) -> new Exam.Area(row.getLong(1), row.getString(2), row.getString(3))).list();
    }

    public void putArea(long exam, String code, String name) {
        db.sql("""
                INSERT INTO exam_areas(exam_id,code,name) VALUES (:exam,:code,:name)
                ON CONFLICT (exam_id,code) DO UPDATE SET name=excluded.name
                """).param("exam", exam).param("code", code).param("name", name).update();
    }

    public void deleteAreas(long exam) {
        db.sql("DELETE FROM exam_areas WHERE exam_id=:exam").param("exam", exam).update();
    }

    public List<Exam.Topic> topics(long exam) {
        return db.sql("""
                SELECT id,area_id,topic,length(solution)-length(replace(solution,'-','')) AS omitted,
                       length(solution)-length(replace(solution,'*','')) AS automatic_correct
                FROM answer_keys WHERE exam_id=:exam ORDER BY area_id,topic
                """).param("exam", exam).query((row, index) ->
                new Exam.Topic(row.getLong(1), row.getLong(2), row.getString(3), row.getInt(4), row.getInt(5))).list();
    }

    public Optional<Exam.GradingKey> gradingKey(long exam, long key) {
        return db.sql("""
                SELECT k.id,k.area_id,k.topic,k.solution,a.name
                FROM answer_keys k JOIN exam_areas a ON a.id=k.area_id
                WHERE k.exam_id=:exam AND k.id=:key
                """).param("exam", exam).param("key", key).query((row, index) ->
                        new Exam.GradingKey(new Exam.Key(row.getLong(1), row.getLong(2), row.getString(3),
                                row.getString(4)), row.getString(5))).optional();
    }

    public boolean hasKey(long exam, long area, String topic) {
        return db.sql("SELECT EXISTS(SELECT 1 FROM answer_keys WHERE exam_id=:exam AND area_id=:area AND topic=:topic)")
                .param("exam", exam).param("area", area).param("topic", topic).query(Boolean.class).single();
    }

    public void putKey(long exam, long area, String topic, String solution) {
        db.sql("""
                INSERT INTO answer_keys(exam_id,area_id,topic,solution) VALUES (:exam,:area,:topic,:solution)
                ON CONFLICT (area_id,topic) DO UPDATE SET solution=excluded.solution,created_at=now()
                """)
                .param("exam", exam).param("area", area).param("topic", topic).param("solution", solution).update();
    }

    public void updateKey(long exam, long key, String solution) {
        db.sql("UPDATE answer_keys SET solution=:solution WHERE exam_id=:exam AND id=:key")
                .param("exam", exam).param("key", key).param("solution", solution).update();
    }

    public void deleteKeys(long exam, long area) {
        db.sql("DELETE FROM answer_keys WHERE exam_id=:exam AND area_id=:area").param("exam", exam).param("area", area).update();
    }

    private static JdbcClient.StatementSpec draftParams(JdbcClient.StatementSpec sql, ExamRequests.Draft draft, String formula) {
        return sql.param("title", draft.title().strip()).param("count", draft.questionCount())
                .param("alternatives", draft.alternatives()).param("correct", draft.pointsCorrect())
                .param("wrong", draft.pointsWrong()).param("blank", draft.pointsBlank())
                .param("formula", formula).param("opens", draft.opensAt()).param("closes", draft.closesAt());
    }

    private static Exam exam(ResultSet row, int index) throws SQLException {
        return new Exam(row.getLong("id"), row.getString("title"), Exam.Status.valueOf(row.getString("status")),
                row.getInt("question_count"), row.getString("alternatives"), row.getBigDecimal("points_correct"),
                row.getBigDecimal("points_wrong"), row.getBigDecimal("points_blank"), row.getString("official_formula"),
                row.getObject("opens_at", OffsetDateTime.class), row.getObject("closes_at", OffsetDateTime.class));
    }

    private static RowMapper<Exam.Summary> summaryMapper() {
        return (row, index) -> new Exam.Summary(row.getLong("id"), row.getString("title"),
                Exam.Status.valueOf(row.getString("status")), row.getInt("question_count"),
                row.getObject("opens_at", OffsetDateTime.class), row.getObject("closes_at", OffsetDateTime.class));
    }
}
