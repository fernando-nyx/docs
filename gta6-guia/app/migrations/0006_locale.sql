-- Idioma de cada pessoa ('pt' | 'es'): vem da moeda da compra e muda quando ela escolhe outro idioma no app.
ALTER TABLE users ADD COLUMN locale TEXT NOT NULL DEFAULT '';
-- Idioma dos e-mails de recuperação (o da moeda do checkout abandonado).
ALTER TABLE recovery ADD COLUMN lang TEXT NOT NULL DEFAULT 'pt';
