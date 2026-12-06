-- Índices para as consultas mais caras (limite diário de linhas lidas do D1).
-- grantsFor: "user_id = ? OR buyer_email = ?" só usa índice se as duas colunas tiverem um.
CREATE INDEX IF NOT EXISTS idx_purchases_email ON purchases(buyer_email, status);
-- Reprocessamento de carrinhos (cron) filtra por evento e resultado.
CREATE INDEX IF NOT EXISTS idx_webhook_events_kind ON webhook_events(event, outcome);
-- Limpeza de logins antigos a cada login.
CREATE INDEX IF NOT EXISTS idx_logins_at ON logins(at);
