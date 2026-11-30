-- Ofertas em dólar (Sellyo Global, app em espanhol). "lang" define o idioma dos e-mails e da conta de quem compra.
ALTER TABLE products ADD COLUMN lang TEXT NOT NULL DEFAULT '';

INSERT INTO products (external_id, name, grants, lang) VALUES
  ('offmiqrjsuc', 'Vice Al 100% - GTA VI', 'principal', 'es'),
  ('offlycdbym2', 'Ruta Del Dinero', 'dinheiro', 'es'),
  ('offxgkzfsi3', 'Guía Del Platino - GTA VI', 'platina', 'es'),
  ('off4xdu9tkc', 'Garaje Y Arsenal - GTA VI', 'garagem', 'es')
ON CONFLICT(external_id) DO UPDATE SET grants = excluded.grants, lang = excluded.lang;

-- Ofertas em real (Brasil): português.
UPDATE products SET lang = 'pt' WHERE external_id IN ('offwchcw3hz', 'offi9vxtscf', 'off7mltcb13', 'offj1kp8q0r');
