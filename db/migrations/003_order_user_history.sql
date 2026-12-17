ALTER TABLE pedidos
    ADD COLUMN usuario_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
    ADD COLUMN estado VARCHAR(30) NOT NULL DEFAULT 'confirmado';

CREATE INDEX pedidos_usuario_created_at_idx
    ON pedidos (usuario_id, created_at DESC);
