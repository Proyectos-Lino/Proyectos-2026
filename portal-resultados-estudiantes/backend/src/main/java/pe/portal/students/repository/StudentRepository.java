package pe.portal.students.repository;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import pe.portal.students.model.Student;

import java.util.Locale;
import java.util.Optional;

@Repository
public class StudentRepository {
    private final JdbcClient db;

    public StudentRepository(JdbcClient db) {
        this.db = db;
    }

    public Optional<Long> id(String dni) {
        return db.sql("SELECT id FROM students WHERE dni=:dni").param("dni", dni).query(Long.class).optional();
    }

    public long findOrRegister(String dni, Student.Profile profile) {
        var created = db.sql("""
                INSERT INTO students(dni,given_names,family_names,phone,email)
                VALUES(:dni,:given,:family,:phone,:email)
                ON CONFLICT (dni) DO NOTHING RETURNING id
                """).param("dni", dni).param("given", profile.givenNames().strip())
                .param("family", profile.familyNames().strip()).param("phone", profile.phone().strip())
                .param("email", profile.email().strip().toLowerCase(Locale.ROOT)).query(Long.class).optional();
        return created.orElseGet(() -> id(dni).orElseThrow());
    }
}
