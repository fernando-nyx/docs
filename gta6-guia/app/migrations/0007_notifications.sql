-- Notificações: ficam salvas (aparecem no sininho do app) e podem sair também como push.

CREATE TABLE notifications (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  title       TEXT NOT NULL,
  body        TEXT NOT NULL DEFAULT '',
  url         TEXT NOT NULL DEFAULT '',                    -- link opcional (botão no modal)
  url_label   TEXT NOT NULL DEFAULT '',
  lang        TEXT NOT NULL DEFAULT 'all',                 -- all | pt | es
  audience    TEXT NOT NULL DEFAULT 'all',                 -- all | has:<módulo> | not:<módulo>
  push        INTEGER NOT NULL DEFAULT 1,                  -- 1 = também envia push
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Aparelhos que aceitaram notificações (uma linha por navegador/aparelho).
CREATE TABLE push_subscriptions (
  endpoint    TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  p256dh      TEXT NOT NULL,
  auth        TEXT NOT NULL,
  device      TEXT NOT NULL DEFAULT '',
  fails       INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  last_ok_at  TEXT
);
CREATE INDEX idx_push_user ON push_subscriptions(user_id);

-- Fila de envio do push de cada notificação (o envio sai em lotes: painel admin e agendador).
CREATE TABLE push_deliveries (
  notification_id INTEGER NOT NULL REFERENCES notifications(id) ON DELETE CASCADE,
  endpoint        TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'pending',          -- pending | sent | failed | gone
  detail          TEXT NOT NULL DEFAULT '',
  updated_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (notification_id, endpoint)
);
CREATE INDEX idx_push_deliveries_pending ON push_deliveries(status, notification_id);

-- Última notificação que a pessoa viu (o que vier depois conta como não lida).
ALTER TABLE users ADD COLUMN notif_seen_id INTEGER NOT NULL DEFAULT 0;
