package pe.portal.students.repository;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import pe.portal.shared.Page;
import pe.portal.students.model.Result;
import pe.portal.students.model.ResultRequests;

import javax.sql.DataSource;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Stream;

@Repository
public class ResultRepository {
    private static final String STUDENT_FILTER = """
             FROM results r JOIN students s ON s.id=r.student_id
             WHERE (CAST(:exam AS bigint) IS NULL OR r.exam_id=:exam) AND
             (:search='' OR s.dni LIKE :prefix OR strpos(lower(s.given_names || ' ' || s.family_names), lower(:search))>0
                         OR strpos(lower(s.email),lower(:search))>0 OR strpos(lower(r.career),lower(:search))>0)
            """;

    private final JdbcClient db;
    private final JdbcClient exportDb;

    public ResultRepository(JdbcClient db, DataSource dataSource) {
        this.db = db;
        var exportTemplate = new JdbcTemplate(dataSource);
        exportTemplate.setFetchSize(256);
        this.exportDb = JdbcClient.create(exportTemplate);
    }

    public Optional<Result.Stored> find(long exam, String dni) {
        return db.sql("""
                SELECT r.*,k.topic,a.name AS area,length(k.solution)-length(replace(k.solution,'*','')) AS automatic_correct
                FROM results r JOIN students s ON s.id=r.student_id
                JOIN answer_keys k ON k.id=r.key_id JOIN exam_areas a ON a.id=k.area_id
                WHERE r.exam_id=:exam AND s.dni=:dni
                """).param("exam", exam).param("dni", dni).query((row, index) -> {
            var points = new Result.Points(row.getInt("correct"), row.getInt("wrong"), row.getInt("blank"),
                    row.getInt("omitted"), row.getInt("automatic_correct"), row.getBigDecimal("original_score"), row.getBigDecimal("official_score"));
            var result = new Result.View(row.getLong("key_id"), row.getString("topic"), row.getString("area"),
                    row.getString("answers"), row.getInt("revision"), points, row.getObject("updated_at", OffsetDateTime.class));
            return new Result.Stored(result, row.getObject("submission_id", UUID.class));
        }).optional();
    }

    public Optional<Result.Version> create(long exam, long student, ResultRequests.Submission request, Result.Points points) {
        return values(db.sql("""
                INSERT INTO results(exam_id,student_id,key_id,career,answers,correct,wrong,blank,omitted,
                                    original_score,official_score,submission_id)
                VALUES(:exam,:student,:key,:career,:answers,:correct,:wrong,:blank,:omitted,:original,:official,:submission)
                ON CONFLICT (exam_id,student_id) DO NOTHING RETURNING revision,updated_at
                """), exam, request, points).param("student", student).param("career", request.profile().career().strip())
                .query(Result.Version.class).optional();
    }

    public Optional<Result.Version> replace(long exam, ResultRequests.Submission request, Result.Points points) {
        return values(db.sql("""
                UPDATE results SET key_id=:key,answers=:answers,correct=:correct,wrong=:wrong,blank=:blank,
                    omitted=:omitted,original_score=:original,official_score=:official,submission_id=:submission,
                    revision=revision+1,updated_at=now()
                WHERE exam_id=:exam AND student_id=(SELECT id FROM students WHERE dni=:dni) AND revision=:revision
                RETURNING revision,updated_at
                """), exam, request, points).param("dni", request.dni()).param("revision", request.revision())
                .query(Result.Version.class).optional();
    }

    public Page<Result.AdminRow> list(Long exam, String search, int page, int size) {
        long total = filter(db.sql("SELECT count(*)" + STUDENT_FILTER), exam, search).query(Long.class).single();
        List<Result.AdminRow> rows = filter(db.sql(studentRows(" LIMIT :size OFFSET :offset")), exam, search)
                .param("size", size).param("offset", (long) page * size).query(ResultRepository::adminRow).list();
        return new Page<>(rows, total, page, size);
    }

    public Stream<Result.AdminRow> export(Long exam, String search) {
        return filter(exportDb.sql(studentRows("")), exam, search).query(ResultRepository::adminRow).stream();
    }

    private static String studentRows(String slice) {
        return """
                SELECT matches.*,e.title,k.topic,a.name AS area FROM (
                    SELECT s.dni,s.given_names,s.family_names,s.phone,s.email,r.career,r.exam_id,
                           r.student_id,r.key_id,r.original_score,r.official_score,r.revision,r.updated_at
                """ + STUDENT_FILTER + "\n ORDER BY r.updated_at DESC,r.exam_id,r.student_id" + slice + """
                ) matches
                JOIN exams e ON e.id=matches.exam_id JOIN answer_keys k ON k.id=matches.key_id
                JOIN exam_areas a ON a.id=k.area_id
                ORDER BY matches.updated_at DESC,matches.exam_id,matches.student_id
                """;
    }

    private static Result.AdminRow adminRow(ResultSet row, int index) throws SQLException {
        return new Result.AdminRow(row.getString("dni"), row.getString("given_names"),
                row.getString("family_names"), row.getString("phone"), row.getString("email"), row.getString("career"),
                row.getLong("exam_id"), row.getString("title"), row.getString("area"), row.getString("topic"),
                row.getBigDecimal("original_score"), row.getBigDecimal("official_score"), row.getInt("revision"),
                row.getObject("updated_at", OffsetDateTime.class));
    }

    private JdbcClient.StatementSpec filter(JdbcClient.StatementSpec statement, Long exam, String search) {
        String prefix = search.matches("[0-9]{1,8}") ? search + "%" : "";
        return statement.param("exam", exam).param("search", search).param("prefix", prefix);
    }

    private JdbcClient.StatementSpec values(JdbcClient.StatementSpec statement, long exam,
                                            ResultRequests.Submission request, Result.Points points) {
        return statement.param("exam", exam).param("key", request.keyId()).param("answers", request.answers())
                .param("correct", points.correct()).param("wrong", points.wrong()).param("blank", points.blank())
                .param("omitted", points.omitted()).param("original", points.originalScore())
                .param("official", points.officialScore()).param("submission", request.submissionId());
    }
}
