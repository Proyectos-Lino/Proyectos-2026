ALTER TABLE answer_keys
    DROP CONSTRAINT answer_keys_solution_check,
    ADD CONSTRAINT answer_keys_solution_check CHECK (solution ~ '^[A-H*-]+$');
