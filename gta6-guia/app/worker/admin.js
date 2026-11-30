/**
 * Painel admin — rotas /api/admin/*. Acesso com a senha do segredo ADMIN_PASSWORD
 * (`npx wrangler secret put ADMIN_PASSWORD`); trocar a senha derruba as sessões abertas.
 */
import { queuePush, runPushBatch } from './push.js';

const MODULES = ['principal', 'dinheiro', 'platina', 'garagem', 'tudo'];
const ADMIN_HOURS = 12;

// ---------- público de uma notificação ----------
// Mesma regra no SQL (para o push) e em JS (para o sininho de cada pessoa).
const grantLike = (m) => `(p.grants = 'tudo' OR (',' || REPLACE(p.grants, ' ', '') || ',') LIKE '%,${m},%')`;
export function audienceSql({ lang = 'all', audience = 'all' }) {
  const parts = [];
  if (lang === 'pt') parts.push("u.locale IN ('', 'pt')");
  if (lang === 'es') parts.push("u.locale = 'es'");
  const [kind, mod] = String(audience).split(':');
  if ((kind === 'has' || kind === 'not') && MODULES.includes(mod)) {
    // "principal" = qualquer compra válida (quem tem um bump também tem o principal).
    const cond = mod === 'principal' ? "p.grants <> ''" : grantLike(mod);
    parts.push(`${kind === 'not' ? 'NOT ' : ''}EXISTS (SELECT 1 FROM purchases pu JOIN products p ON p.external_id = pu.external_id
      WHERE pu.status = 'approved' AND (pu.user_id = u.id OR pu.buyer_email = u.email) AND ${cond})`);
  }
  return { where: parts.length ? parts.join(' AND ') : '1 = 1', binds: [] };
}
export function audienceMatches(n, { grants, locale }) {
  const l = locale || 'pt';
  if (n.lang !== 'all' && n.lang !== l) return false;
  const [kind, mod] = String(n.audience || 'all').split(':');
  if (kind !== 'has' && kind !== 'not') return true;
  const has = grants.has('tudo') || grants.has(mod);
  return kind === 'has' ? has : !has;
}

export async function adminApi(req, env, url, ctx, h) {
  const { json, readJson, sameText, hmac } = h;
  const path = url.pathname.replace(/^\/api\/admin/, '') || '/';
  const method = req.method;
  const cookieName = h.isDev ? 'vd_admin' : '__Host-vd_admin';
  const secure = h.isDev ? '' : '; Secure';

  if (!env.ADMIN_PASSWORD) return json({ error: 'ADMIN_DISABLED', detail: 'Defina o segredo ADMIN_PASSWORD.' }, 503);

  // ---- login ----
  if (path === '/login' && method === 'POST') {
    const b = (await readJson(req)) || {};
    if (!sameText(String(b.password || ''), env.ADMIN_PASSWORD)) {
      await new Promise((r) => setTimeout(r, 1200)); // freio contra chute
      return json({ error: 'INVALID_PASSWORD' }, 401);
    }
    const exp = Date.now() + ADMIN_HOURS * 3600000;
    const token = `${exp}.${await hmac(env.ADMIN_PASSWORD, 'admin:' + exp)}`;
    return json({ ok: true }, 200, { 'set-cookie': `${cookieName}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${ADMIN_HOURS * 3600}${secure}` });
  }
  if (path === '/logout' && method === 'POST') {
    return json({ ok: true }, 200, { 'set-cookie': `${cookieName}=; Path=/; Max-Age=0${secure}` });
  }
  const raw = h.getCookie(req, cookieName) || '';
  const [exp, sig] = raw.split('.');
  const valid = exp && sig && Number(exp) > Date.now() && sameText(sig, await hmac(env.ADMIN_PASSWORD, 'admin:' + exp));
  if (!valid) return json({ error: 'UNAUTHENTICATED' }, 401);

  const all = async (sql, ...binds) => (await env.DB.prepare(sql).bind(...binds).all()).results;
  const one = (sql, ...binds) => env.DB.prepare(sql).bind(...binds).first();

  if (path === '/me' && method === 'GET') return json({ ok: true });

  // ---- visão geral ----
  if (path === '/overview' && method === 'GET') {
    const day = new Date(Date.now() - 86400000).toISOString();
    const week = new Date(Date.now() - 7 * 86400000).toISOString();
    const [users, sales, refunds, push, unmapped, emails, recovery, products] = await Promise.all([
      one('SELECT COUNT(*) AS total, SUM(created_at >= ?) AS day FROM users', day),
      one("SELECT COUNT(DISTINCT COALESCE(order_id, transaction_id)) AS orders, SUM(created_at >= ?) AS day, SUM(created_at >= ?) AS week FROM purchases WHERE status = 'approved'", day, week),
      one("SELECT SUM(status = 'refunded') AS refunded, SUM(status = 'chargeback') AS chargeback FROM purchases"),
      one('SELECT COUNT(*) AS devices, COUNT(DISTINCT user_id) AS users FROM push_subscriptions'),
      all(`SELECT p.external_id, p.name, COUNT(pu.transaction_id) AS purchases FROM products p
            LEFT JOIN purchases pu ON pu.external_id = p.external_id AND pu.status = 'approved'
           WHERE p.grants = '' GROUP BY p.external_id ORDER BY purchases DESC`),
      one("SELECT SUM(status = 'sent') AS sent, SUM(status = 'failed') AS failed FROM email_log WHERE created_at >= ?", week),
      one("SELECT SUM(status = 'active') AS active, SUM(status = 'bought') AS bought FROM recovery"),
      all(`SELECT p.grants, COUNT(*) AS total, SUM(pu.created_at >= ?) AS day FROM purchases pu JOIN products p ON p.external_id = pu.external_id
           WHERE pu.status = 'approved' AND p.grants <> '' GROUP BY p.grants ORDER BY total DESC`, day),
    ]);
    // Agrupa por módulo (o mesmo bump pode ter dois cadastros: código da oferta e id do produto).
    const byModule = {};
    for (const r of products) {
      const k = r.grants;
      byModule[k] = byModule[k] || { grants: k, total: 0, day: 0 };
      byModule[k].total += r.total || 0;
      byModule[k].day += r.day || 0;
    }
    return json({ users, sales, refunds, push, unmapped, emails, recovery, byModule: Object.values(byModule).sort((a, b) => b.total - a.total) });
  }

  // ---- produtos ----
  if (path === '/products' && method === 'GET') {
    return json(await all(`SELECT p.external_id, p.name, p.grants, p.created_at,
        SUM(pu.status = 'approved') AS approved, SUM(pu.status IN ('refunded','chargeback')) AS refunded
      FROM products p LEFT JOIN purchases pu ON pu.external_id = p.external_id
      GROUP BY p.external_id ORDER BY (p.grants = '') DESC, approved DESC`));
  }
  const pm = path.match(/^\/products\/(.+)$/);
  if (pm && method === 'PUT') {
    const b = (await readJson(req)) || {};
    const grants = [...new Set(String(b.grants || '').split(',').map((s) => s.trim()).filter((s) => MODULES.includes(s)))].join(',');
    const r = await env.DB.prepare('UPDATE products SET grants = ? WHERE external_id = ?').bind(grants, decodeURIComponent(pm[1])).run();
    return r.meta?.changes ? json({ ok: true, grants }) : json({ error: 'NOT_FOUND' }, 404);
  }

  // ---- clientes ----
  if (path === '/users' && method === 'GET') {
    const q = String(url.searchParams.get('q') || '').trim().toLowerCase();
    const rows = await all(`SELECT u.email, u.name, u.locale, u.created_at,
        (SELECT COUNT(*) FROM sessions s WHERE s.user_id = u.id) AS devices,
        (SELECT COUNT(*) FROM push_subscriptions ps WHERE ps.user_id = u.id) AS push
      FROM users u ${q ? 'WHERE u.email LIKE ?1 OR LOWER(u.name) LIKE ?1' : ''} ORDER BY u.created_at DESC LIMIT 50`, ...(q ? [`%${q}%`] : []));
    return json(rows);
  }
  const um = path.match(/^\/users\/([^/]+)(\/[a-z-]+)?$/);
  if (um) {
    const email = h.normEmail(decodeURIComponent(um[1]));
    const action = um[2] || '';
    const user = await one('SELECT * FROM users WHERE email = ?', email);
    if (!user) return json({ error: 'NOT_FOUND' }, 404);

    if (!action && method === 'GET') {
      const grants = [...(await h.grantsFor(env, user))];
      const [purchases, sessions, emails, push] = await Promise.all([
        all(`SELECT pu.transaction_id, pu.order_id, pu.external_id, p.name, p.grants, pu.status, pu.created_at
               FROM purchases pu LEFT JOIN products p ON p.external_id = pu.external_id
              WHERE pu.user_id = ? OR pu.buyer_email = ? ORDER BY pu.created_at DESC`, user.id, email),
        all('SELECT device, created_at, expires_at FROM sessions WHERE user_id = ? ORDER BY created_at DESC', user.id),
        all('SELECT id, kind, status, detail, created_at FROM email_log WHERE to_email = ? ORDER BY created_at DESC LIMIT 20', email),
        all('SELECT device, created_at, last_ok_at FROM push_subscriptions WHERE user_id = ?', user.id),
      ]);
      return json({
        user: { email: user.email, name: user.name, phone: user.phone, locale: user.locale, created_at: user.created_at,
          mustChangePassword: !!user.must_change_password, termsAccepted: !!user.terms_version },
        grants, purchases, sessions, emails, push,
      });
    }
    if (action === '/resend-access' && method === 'POST') {
      const grants = await h.grantsFor(env, user);
      if (!grants.size) return json({ error: 'SEM_ACESSO', detail: 'Essa conta não tem nenhum módulo liberado.' }, 400);
      const lang = user.locale === 'es' ? 'es' : 'pt';
      const msg = h.accessEmail(env, { name: user.name, email, grants, isDefaultPassword: user.must_change_password !== 0, lang });
      const id = `access-resend:${email}:${Date.now()}`;
      const r = await h.sendEmail(env, { to: email, ...msg, idempotencyKey: id, lang });
      await env.DB.prepare('INSERT INTO email_log (id, kind, to_email, status, detail) VALUES (?, ?, ?, ?, ?)')
        .bind(id, 'access', email, r.ok ? 'sent' : 'failed', r.ok ? r.id || '' : r.error || '').run();
      return r.ok ? json({ ok: true }) : json({ error: 'EMAIL', detail: r.error }, 502);
    }
    if (action === '/reset-password' && method === 'POST') {
      await env.DB.batch([
        env.DB.prepare('UPDATE users SET password_hash = ?, must_change_password = 1, updated_at = ? WHERE id = ?')
          .bind(await h.hashPassword(env.DEFAULT_PASSWORD || '12345678'), new Date().toISOString(), user.id),
        env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id),
      ]);
      return json({ ok: true, password: env.DEFAULT_PASSWORD || '12345678' });
    }
    if (action === '/logout-all' && method === 'POST') {
      await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id).run();
      return json({ ok: true });
    }
    // Libera um módulo na mão (suporte): vira uma "compra" manual, que aparece no histórico.
    if (action === '/grant' && method === 'POST') {
      const b = (await readJson(req)) || {};
      const mod = String(b.module || '');
      if (!MODULES.includes(mod)) return json({ error: 'MODULE' }, 400);
      const pid = `manual:${mod}`;
      await env.DB.batch([
        env.DB.prepare('INSERT OR IGNORE INTO products (external_id, name, grants) VALUES (?, ?, ?)').bind(pid, `Liberação manual (${mod})`, mod),
        env.DB.prepare(`INSERT INTO purchases (transaction_id, order_id, external_id, user_id, buyer_email, status, last_event)
          VALUES (?, NULL, ?, ?, ?, 'approved', 'admin_grant')
          ON CONFLICT(transaction_id) DO UPDATE SET status = 'approved', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')`)
          .bind(`manual:${email}:${mod}`, pid, user.id, email),
      ]);
      return json({ ok: true });
    }
    if (action === '/revoke' && method === 'POST') {
      const b = (await readJson(req)) || {};
      await env.DB.prepare("UPDATE purchases SET status = 'refunded', last_event = 'admin_revoke', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE transaction_id = ?")
        .bind(`manual:${email}:${String(b.module || '')}`).run();
      return json({ ok: true });
    }
  }

  // ---- webhooks ----
  if (path === '/webhooks' && method === 'GET') {
    const only = url.searchParams.get('outcome');
    return json(await all(`SELECT id, event, outcome, detail, received_at FROM webhook_events
      ${only ? 'WHERE outcome = ?' : ''} ORDER BY received_at DESC LIMIT 100`, ...(only ? [only] : [])));
  }

  if (path === '/webhooks/reprocess-abandoned' && method === 'POST') return json({ ok: true, results: await h.reprocessAbandoned(env) });

  // ---- notificações ----
  if (path === '/notifications/count' && method === 'GET') {
    const aud = audienceSql({ lang: url.searchParams.get('lang') || 'all', audience: url.searchParams.get('audience') || 'all' });
    const [users, devices] = await Promise.all([
      one(`SELECT COUNT(*) AS n FROM users u WHERE ${aud.where}`),
      one(`SELECT COUNT(*) AS n FROM push_subscriptions ps JOIN users u ON u.id = ps.user_id WHERE ${aud.where}`),
    ]);
    return json({ users: users?.n || 0, devices: devices?.n || 0 });
  }
  if (path === '/notifications' && method === 'GET') {
    return json(await all(`SELECT n.*,
        (SELECT COUNT(*) FROM push_deliveries d WHERE d.notification_id = n.id) AS queued,
        (SELECT COUNT(*) FROM push_deliveries d WHERE d.notification_id = n.id AND d.status = 'sent') AS sent,
        (SELECT COUNT(*) FROM push_deliveries d WHERE d.notification_id = n.id AND d.status = 'pending') AS pending,
        (SELECT COUNT(*) FROM push_deliveries d WHERE d.notification_id = n.id AND d.status IN ('failed','gone')) AS failed
      FROM notifications n ORDER BY n.id DESC LIMIT 50`));
  }
  if (path === '/notifications' && method === 'POST') {
    const b = (await readJson(req)) || {};
    const title = String(b.title || '').trim().slice(0, 120);
    const body = String(b.body || '').trim().slice(0, 4000);
    const link = String(b.url || '').trim().slice(0, 500);
    if (!title) return json({ error: 'TITLE' }, 400);
    if (link && !/^https:\/\/|^#\//.test(link)) return json({ error: 'URL', detail: 'O link precisa começar com https:// ou #/' }, 400);
    const lang = ['pt', 'es'].includes(b.lang) ? b.lang : 'all';
    const audience = /^(all|(has|not):(principal|dinheiro|platina|garagem))$/.test(b.audience || '') ? b.audience : 'all';
    const push = b.push === false ? 0 : 1;
    const n = await env.DB.prepare(`INSERT INTO notifications (title, body, url, url_label, lang, audience, push)
        VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING *`)
      .bind(title, body, link, String(b.url_label || '').trim().slice(0, 40), lang, audience, push).first();
    if (push) await queuePush(env, n, audienceSql({ lang, audience }));
    const q = await one("SELECT COUNT(*) AS n FROM push_deliveries WHERE notification_id = ? AND status = 'pending'", n.id);
    return json({ ok: true, id: n.id, queued: q?.n || 0 });
  }
  const ns = path.match(/^\/notifications\/(\d+)(\/send)?$/);
  if (ns && ns[2] && method === 'POST') return json(await runPushBatch(env, { notificationId: Number(ns[1]) }));
  if (ns && !ns[2] && method === 'DELETE') {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM push_deliveries WHERE notification_id = ?').bind(Number(ns[1])),
      env.DB.prepare('DELETE FROM notifications WHERE id = ?').bind(Number(ns[1])),
    ]);
    return json({ ok: true });
  }

  return json({ error: 'NOT_FOUND' }, 404);
}
