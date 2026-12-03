ALTER TABLE assistant_messages
    ADD COLUMN author_id BIGINT UNSIGNED NULL,
    ADD CONSTRAINT fk_assistant_message_author FOREIGN KEY (author_id) REFERENCES users(id),
    ADD INDEX assistant_messages_elder_author_id (elder_id, author_id, id);
