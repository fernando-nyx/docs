/**
 * Web Push (RFC 8030/8291/8292) só com WebCrypto: assinatura VAPID (ES256) e payload criptografado (aes128gcm).
 * Chaves: VAPID_PUBLIC_KEY (var, base64url do ponto P-256 sem compressão) e VAPID_PRIVATE_JWK (segredo, JWK).
 * Gerar: node scripts/vapid-keys.mjs
 */
const enc = new TextEncoder();

function b64url(bytes) {
  let s = '';
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromB64url(v) {
  const b = String(v).replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((String(v).length + 3) % 4);
  return Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
}
const concat = (...parts) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let i = 0;
  for (const p of parts) { out.set(p, i); i += p.length; }
  return out;
};

async function hkdf(salt, ikm, info, bytes) {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, bytes * 8));
}

let vapidKey = null;
async function vapidJwt(env, audience) {
  if (!vapidKey) {
    const jwk = JSON.parse(env.VAPID_PRIVATE_JWK);
    vapidKey = await crypto.subtle.importKey('jwk', { ...jwk, key_ops: ['sign'] }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  }
  const header = b64url(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const claims = b64url(enc.encode(JSON.stringify({
    aud: audience,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    sub: env.VAPID_SUBJECT || 'https://app.vicedetonado.com',
  })));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, vapidKey, enc.encode(`${header}.${claims}`));
  return `${header}.${claims}.${b64url(sig)}`;
}

/** Criptografa o payload para a inscrição (RFC 8291, aes128gcm, um registro só). */
async function encrypt(sub, payload) {
  const uaPublic = fromB64url(sub.p256dh);
  const authSecret = fromB64url(sub.auth);
  const local = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', local.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, local.privateKey, 256));

  const ikm = await hkdf(authSecret, shared, concat(enc.encode('WebPush: info\0'), uaPublic, asPublic), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);

  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const plain = concat(enc.encode(payload), new Uint8Array([2])); // 0x02 = último registro
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, plain));

  const rs = new Uint8Array(4);
  new DataView(rs.buffer).setUint32(0, 4096);
  return concat(salt, rs, new Uint8Array([asPublic.length]), asPublic, cipher);
}

/**
 * Envia um push. Retorna { ok, gone, status, error }.
 * gone = a inscrição não existe mais (404/410): apagar.
 */
export async function sendPush(env, sub, data, { ttl = 7 * 86400, urgency = 'normal' } = {}) {
  if (!env.VAPID_PRIVATE_JWK || !env.VAPID_PUBLIC_KEY) return { ok: false, error: 'sem chaves VAPID' };
  try {
    const endpoint = new URL(sub.endpoint);
    const body = await encrypt(sub, JSON.stringify(data));
    const jwt = await vapidJwt(env, endpoint.origin);
    const r = await fetch(sub.endpoint, {
      method: 'POST',
      headers: {
        authorization: `vapid t=${jwt}, k=${env.VAPID_PUBLIC_KEY}`,
        'content-encoding': 'aes128gcm',
        'content-type': 'application/octet-stream',
        ttl: String(ttl),
        urgency,
      },
      body,
    });
    if (r.ok) return { ok: true, status: r.status };
    const text = (await r.text().catch(() => '')).slice(0, 200);
    return { ok: false, gone: r.status === 404 || r.status === 410, status: r.status, error: `${r.status} ${text}`.trim() };
  } catch (e) {
    return { ok: false, error: String(e?.message || e).slice(0, 200) };
  }
}

/** Monta o que vai no push a partir da notificação salva. */
export const pushPayload = (n) => ({ id: n.id, title: n.title, body: String(n.body || '').replace(/\*\*/g, '').slice(0, 240) });

/** Enfileira o push de uma notificação para todos os aparelhos do público dela. */
export async function queuePush(env, n, audienceSql) {
  const { where, binds } = audienceSql;
  await env.DB.prepare(
    `INSERT OR IGNORE INTO push_deliveries (notification_id, endpoint)
     SELECT ?, ps.endpoint FROM push_subscriptions ps JOIN users u ON u.id = ps.user_id WHERE ${where}`,
  ).bind(n.id, ...binds).run();
}

/** Envia um lote da fila (até `limit`), com algumas requisições em paralelo. Retorna quantos faltam. */
export async function runPushBatch(env, { notificationId = null, limit = 40, parallel = 8 } = {}) {
  const { results } = await env.DB.prepare(
    `SELECT d.notification_id, d.endpoint, s.p256dh, s.auth, n.id, n.title, n.body
       FROM push_deliveries d
       JOIN notifications n ON n.id = d.notification_id
       LEFT JOIN push_subscriptions s ON s.endpoint = d.endpoint
      WHERE d.status = 'pending' ${notificationId ? 'AND d.notification_id = ?1' : ''}
      ORDER BY d.notification_id LIMIT ${Number(limit) || 40}`,
  ).bind(...(notificationId ? [notificationId] : [])).all();

  const stamp = () => new Date().toISOString();
  const queue = [...results];
  const work = async () => {
    for (let row = queue.shift(); row; row = queue.shift()) {
      const mark = (status, detail = '') =>
        env.DB.prepare('UPDATE push_deliveries SET status = ?, detail = ?, updated_at = ? WHERE notification_id = ? AND endpoint = ?')
          .bind(status, detail, stamp(), row.notification_id, row.endpoint).run();
      if (!row.p256dh) { await mark('gone', 'inscrição removida'); continue; }
      const r = await sendPush(env, row, pushPayload(row));
      if (r.ok) {
        await env.DB.batch([
          env.DB.prepare("UPDATE push_deliveries SET status = 'sent', detail = '', updated_at = ? WHERE notification_id = ? AND endpoint = ?").bind(stamp(), row.notification_id, row.endpoint),
          env.DB.prepare('UPDATE push_subscriptions SET fails = 0, last_ok_at = ? WHERE endpoint = ?').bind(stamp(), row.endpoint),
        ]);
      } else if (r.gone) {
        await env.DB.batch([
          env.DB.prepare("UPDATE push_deliveries SET status = 'gone', detail = ?, updated_at = ? WHERE notification_id = ? AND endpoint = ?").bind(r.error || '', stamp(), row.notification_id, row.endpoint),
          env.DB.prepare('DELETE FROM push_subscriptions WHERE endpoint = ?').bind(row.endpoint),
        ]);
      } else {
        await env.DB.batch([
          env.DB.prepare("UPDATE push_deliveries SET status = 'failed', detail = ?, updated_at = ? WHERE notification_id = ? AND endpoint = ?").bind(r.error || '', stamp(), row.notification_id, row.endpoint),
          // 5 falhas seguidas: considera o aparelho perdido.
          env.DB.prepare('UPDATE push_subscriptions SET fails = fails + 1 WHERE endpoint = ?').bind(row.endpoint),
          env.DB.prepare('DELETE FROM push_subscriptions WHERE endpoint = ? AND fails >= 5').bind(row.endpoint),
        ]);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(parallel, results.length) }, work));
  const left = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM push_deliveries WHERE status = 'pending' ${notificationId ? 'AND notification_id = ?' : ''}`,
  ).bind(...(notificationId ? [notificationId] : [])).first();
  return { processed: results.length, left: left?.n || 0 };
}
