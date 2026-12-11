CREATE TABLE exams (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title varchar(140) NOT NULL,
    status varchar(8) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','OPEN','CLOSED')),
    question_count integer NOT NULL CHECK (question_count BETWEEN 1 AND 250),
    alternatives varchar(8) NOT NULL CHECK (alternatives ~ '^[A-H]{2,8}$'),
    points_correct numeric(10,4) NOT NULL CHECK (points_correct > 0),
    points_wrong numeric(10,4) NOT NULL,
    points_blank numeric(10,4) NOT NULL,
    official_formula varchar(200),
    opens_at timestamptz,
    closes_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    CHECK (opens_at IS NULL OR closes_at IS NULL OR opens_at < closes_at)
);

CREATE TABLE exam_areas (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    exam_id bigint NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
    code varchar(16) NOT NULL,
    name varchar(80),
    UNIQUE (exam_id, code),
    UNIQUE (exam_id, id)
);

CREATE TABLE answer_keys (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    exam_id bigint NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
    area_id bigint NOT NULL,
    topic varchar(16) NOT NULL,
    solution varchar(250) NOT NULL CHECK (solution ~ '^[A-H-]+$'),
    created_at timestamptz NOT NULL DEFAULT now(),
    FOREIGN KEY (exam_id, area_id) REFERENCES exam_areas(exam_id, id) ON DELETE CASCADE,
    UNIQUE (area_id, topic),
    UNIQUE (exam_id, id)
);

CREATE TABLE students (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    dni varchar(8) NOT NULL UNIQUE CHECK (dni ~ '^[0-9]{8}$'),
    given_names varchar(100) NOT NULL,
    family_names varchar(100) NOT NULL,
    phone varchar(24) NOT NULL,
    email varchar(160) NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE results (
    exam_id bigint NOT NULL REFERENCES exams(id),
    student_id bigint NOT NULL REFERENCES students(id),
    key_id bigint NOT NULL,
    career varchar(120) NOT NULL,
    answers varchar(250) NOT NULL CHECK (answers ~ '^[A-H-]+$'),
    correct integer NOT NULL CHECK (correct >= 0),
    wrong integer NOT NULL CHECK (wrong >= 0),
    blank integer NOT NULL CHECK (blank >= 0),
    omitted integer NOT NULL CHECK (omitted >= 0),
    original_score numeric(18,4) NOT NULL,
    official_score numeric(15,3),
    revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
    submission_id uuid NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (exam_id, student_id),
    FOREIGN KEY (exam_id, key_id) REFERENCES answer_keys(exam_id, id)
);

CREATE INDEX results_updated_idx ON results (updated_at DESC, exam_id, student_id);
CREATE INDEX results_student_idx ON results (student_id);
CREATE INDEX results_exam_updated_idx ON results (exam_id, updated_at DESC, student_id);
CREATE INDEX students_family_idx ON students (family_names, given_names, id);
