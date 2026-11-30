// Painel admin do Vice Detonado (/admin). Fala com /api/admin/* (worker/admin.js).
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const root = $('#root');
  const MODS = { principal: '🎮 Principal', dinheiro: '💰 Rota do Dinheiro', platina: '🏆 Guia da Platina', garagem: '🏎️ Garagem & Arsenal', tudo: '⭐ Tudo' };
  const fmt = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—');
  const n = (v) => Number(v || 0).toLocaleString('pt-BR');

  function toast(msg, bad) {
    const t = $('#toast'); t.textContent = msg; t.className = 'toast' + (bad ? ' bad' : ''); t.hidden = false;
    clearTimeout(t._h); t._h = setTimeout(() => { t.hidden = true; }, 2600);
  }
  async function api(path, opts = {}) {
    const r = await fetch('/api/admin' + path, {
      method: opts.method || 'GET', credentials: 'same-origin',
      headers: opts.body ? { 'content-type': 'application/json' } : {},
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
    const data = await r.json().catch(() => ({}));
    if (r.status === 401 && path !== '/login') { loginView(); throw new Error('login'); }
    if (!r.ok) { const e = new Error(data.detail || data.error || 'Erro ' + r.status); e.status = r.status; throw e; }
    return data;
  }

  // ---------- login ----------
  function loginView(msg = '') {
    root.innerHTML = `<div class="login"><form id="lf"><div class="logo">VICE DETONADO<small>admin</small></div>
      <label class="f">Senha do painel</label><input class="i" name="pw" type="password" autocomplete="current-password" autofocus required>
      <div class="err" id="err">${esc(msg)}</div><button class="btn primary" style="width:100%;margin-top:6px">Entrar</button></form></div>`;
    $('#lf').onsubmit = async (e) => {
      e.preventDefault();
      const btn = $('button', e.target); btn.disabled = true;
      try { await api('/login', { method: 'POST', body: { password: e.target.pw.value } }); route(); } catch (err) {
        $('#err').textContent = err.status === 401 ? 'Senha incorreta.' : err.status === 503 ? 'Painel desligado: defina o segredo ADMIN_PASSWORD.' : err.message;
        btn.disabled = false;
      }
    };
  }

  // ---------- moldura ----------
  const TABS = [['', '📊 Visão geral'], ['notificacoes', '🔔 Notificações'], ['clientes', '👥 Clientes'], ['produtos', '📦 Produtos'], ['webhooks', '🛰️ Webhooks']];
  let unmappedCount = 0;
  function shell(tab, html) {
    root.innerHTML = `<div class="shell"><nav class="side"><div class="logo">VICE DETONADO<small>admin</small></div>
      ${TABS.map(([k, l]) => `<a class="nav ${k === tab ? 'on' : ''}" href="#/${k}">${l}${k === 'produtos' && unmappedCount ? `<span class="n">${unmappedCount}</span>` : ''}</a>`).join('')}
      <div class="grow"></div><a class="nav" href="/" target="_blank">↗ Abrir o app</a><a class="nav" href="#" id="out">⎋ Sair</a></nav>
      <main id="main">${html}</main></div>`;
    $('#out').onclick = async (e) => { e.preventDefault(); await api('/logout', { method: 'POST' }).catch(() => {}); loginView(); };
  }

  // ---------- visão geral ----------
  async function overview() {
    shell('', '<h1>Visão geral</h1><p class="sub">Carregando…</p>');
    const o = await api('/overview');
    unmappedCount = o.unmapped.length;
    const unm = o.unmapped.length ? `<div class="alert">⚠️ <b>${o.unmapped.length} produto(s) sem liberação cadastrada</b>, com ${n(o.unmapped.reduce((s, x) => s + x.purchases, 0))} compra(s) aprovada(s) que não liberaram nada.
      <a href="#/produtos">Resolver em Produtos →</a></div>` : '<div class="okbox">✓ Todos os produtos que chegaram pelo webhook estão liberando o módulo certo.</div>';
    shell('', `<h1>Visão geral</h1><p class="sub">Atualizado ${fmt(new Date().toISOString())}</p>${unm}
      <div class="cards">
        <div class="card"><div class="k">Pedidos aprovados</div><div class="v">${n(o.sales.orders)}</div><div class="d"><b>+${n(o.sales.day)}</b> itens em 24h · ${n(o.sales.week)} em 7 dias</div></div>
        <div class="card"><div class="k">Clientes</div><div class="v">${n(o.users.total)}</div><div class="d"><b>+${n(o.users.day)}</b> em 24h</div></div>
        <div class="card"><div class="k">Push ativo</div><div class="v">${n(o.push.users)}</div><div class="d">pessoas · ${n(o.push.devices)} aparelhos</div></div>
        <div class="card"><div class="k">Reembolsos</div><div class="v">${n(o.refunds.refunded)}</div><div class="d">${n(o.refunds.chargeback)} chargeback(s)</div></div>
        <div class="card"><div class="k">E-mails (7 dias)</div><div class="v">${n(o.emails.sent)}</div><div class="d">${o.emails.failed ? `<span style="color:var(--bad)">${n(o.emails.failed)} falharam</span>` : 'nenhuma falha'}</div></div>
        <div class="card"><div class="k">Recuperação</div><div class="v">${n(o.recovery.active)}</div><div class="d">em andamento · <b>${n(o.recovery.bought)}</b> recuperados</div></div>
      </div>
      <h2>Vendas por módulo</h2>
      <div class="tw"><table><tr><th>Módulo</th><th>Itens aprovados</th><th>Últimas 24h</th></tr>
        ${o.byModule.map((r) => `<tr><td>${r.grants.split(',').map((g) => MODS[g] || g).join(' + ')}</td><td>${n(r.total)}</td><td>${n(r.day)}</td></tr>`).join('') || '<tr><td colspan="3" class="muted">Sem vendas ainda.</td></tr>'}
      </table></div>`);
  }

  // ---------- notificações ----------
  const AUD = [['all', 'Todo mundo'], ['has:dinheiro', 'Quem tem a Rota do Dinheiro'], ['not:dinheiro', 'Quem NÃO tem a Rota do Dinheiro'],
    ['has:platina', 'Quem tem o Guia da Platina'], ['not:platina', 'Quem NÃO tem o Guia da Platina'],
    ['has:garagem', 'Quem tem Garagem & Arsenal'], ['not:garagem', 'Quem NÃO tem Garagem & Arsenal']];
  const audLabel = (a) => (AUD.find((x) => x[0] === a) || [a, a])[1];
  const langLabel = { all: 'Todos os idiomas', pt: 'Português', es: 'Espanhol' };

  async function notifications() {
    shell('notificacoes', `<h1>Notificações</h1><p class="sub">Fica salva no sininho do app e, se marcar, sai também como push no celular de quem ativou.</p>
      <div class="compose"><form class="panel" id="nf">
        <label class="f">Título</label><input class="i" name="title" maxlength="120" required placeholder="Ex.: Missões do Capítulo 3 atualizadas 🎯">
        <label class="f">Mensagem</label><textarea class="i" name="body" maxlength="4000" placeholder="Escreva a mensagem. Use **negrito** e deixe uma linha em branco para separar parágrafos."></textarea>
        <div class="grid2">
          <div><label class="f">Link (opcional)</label><input class="i" name="url" placeholder="https://… ou #/missoes"><div class="hint">Vira um botão no fim da notificação. #/missoes, #/m/cem, #/locked/dinheiro abrem telas do app.</div></div>
          <div><label class="f">Texto do botão</label><input class="i" name="url_label" maxlength="40" placeholder="Abrir"></div>
        </div>
        <div class="grid2">
          <div><label class="f">Público</label><select class="i" name="audience">${AUD.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></div>
          <div><label class="f">Idioma</label><select class="i" name="lang"><option value="all">Todos</option><option value="pt">Só português</option><option value="es">Só espanhol</option></select></div>
        </div>
        <label class="chk"><input type="checkbox" name="push" checked> Enviar push também</label>
        <div class="reach" id="reach">Calculando alcance…</div>
        <div class="row" style="margin-top:16px"><button class="btn primary" id="send">🚀 Publicar notificação</button><span class="muted" id="sendst"></span></div>
        <div class="progress" id="prog" hidden><i style="width:0"></i></div>
      </form>
      <div class="prev"><h3>Prévia do push</h3><div class="os"><img src="/icon-192.png" alt=""><div><small>VICE DETONADO · agora</small><b id="pt">Título</b><p id="pb">Mensagem</p></div></div>
        <h3 style="margin-top:20px">Dentro do app</h3><div class="inapp"><small class="muted">agora</small><h4 id="it">Título</h4><div id="ib"></div><span id="ibtn"></span></div></div></div>
      <h2>Enviadas</h2><div id="sent" class="tw"><p class="muted" style="padding:14px">Carregando…</p></div>`);
    const f = $('#nf');
    const preview = () => {
      const t = f.title.value.trim() || 'Título', b = f.body.value.trim();
      $('#pt').textContent = t; $('#pb').textContent = b.replace(/\*\*/g, '') || 'Mensagem';
      $('#it').textContent = t;
      $('#ib').innerHTML = (b || 'Mensagem').split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>')}</p>`).join('');
      $('#ibtn').innerHTML = f.url.value.trim() ? `<span class="btn primary sm">${esc(f.url_label.value.trim() || 'Abrir')}</span>` : '';
    };
    let reachT;
    const reach = () => {
      clearTimeout(reachT);
      reachT = setTimeout(async () => {
        try {
          const r = await api(`/notifications/count?audience=${encodeURIComponent(f.audience.value)}&lang=${f.lang.value}`);
          $('#reach').innerHTML = `Aparece no sininho de <b>${n(r.users)}</b> pessoa(s)${f.push.checked ? ` · push para <b>${n(r.devices)}</b> aparelho(s)` : ' · sem push'}.`;
        } catch { /* sessão caiu: api() já mostrou o login */ }
      }, 250);
    };
    f.addEventListener('input', preview); f.addEventListener('change', reach); preview(); reach();
    f.onsubmit = async (e) => {
      e.preventDefault();
      if (!f.title.value.trim()) return;
      const body = { title: f.title.value, body: f.body.value, url: f.url.value.trim(), url_label: f.url_label.value, audience: f.audience.value, lang: f.lang.value, push: f.push.checked };
      if (!confirm(`Publicar "${body.title}" para: ${audLabel(body.audience)} (${langLabel[body.lang]})${body.push ? ', com push' : ''}?`)) return;
      $('#send').disabled = true;
      try {
        const r = await api('/notifications', { method: 'POST', body });
        await pump(r.id, r.queued);
        toast('Notificação publicada!'); f.reset(); preview(); reach(); loadSent();
      } catch (err) { if (err.message !== 'login') toast(err.message, true); }
      $('#send').disabled = false;
    };
    loadSent();
  }
  // Envia a fila de push em lotes, mostrando o progresso.
  async function pump(id, total) {
    const st = $('#sendst'), prog = $('#prog');
    if (!total) { if (st) st.textContent = 'Salva no sininho (ninguém desse público com push ativo).'; return; }
    if (prog) prog.hidden = false;
    let left = total, guard = 0;
    while (left > 0 && guard++ < 500) {
      const r = await api(`/notifications/${id}/send`, { method: 'POST' });
      left = r.left;
      if (st) st.textContent = `Enviando push… ${n(total - left)}/${n(total)}`;
      if (prog) $('i', prog).style.width = Math.round(((total - left) / total) * 100) + '%';
      if (!r.processed) break;
    }
    if (st) st.textContent = left ? `${n(left)} na fila: o agendador termina em alguns minutos.` : `Push enviado para ${n(total)} aparelho(s).`;
  }
  async function loadSent() {
    const list = await api('/notifications');
    $('#sent').innerHTML = list.length ? `<table><tr><th>Quando</th><th>Notificação</th><th>Público</th><th>Push</th><th></th></tr>
      ${list.map((x) => `<tr><td class="muted">${fmt(x.created_at)}</td><td><b>${esc(x.title)}</b><div class="muted">${esc(String(x.body).slice(0, 90))}</div></td>
        <td>${esc(audLabel(x.audience))}<div class="muted">${langLabel[x.lang] || x.lang}</div></td>
        <td>${x.push ? `<span class="pill ok">${n(x.sent)} entregues</span>${x.failed ? `<span class="pill bad">${n(x.failed)} falhas</span>` : ''}${x.pending ? `<span class="pill warn">${n(x.pending)} na fila</span>` : ''}` : '<span class="muted">só no app</span>'}</td>
        <td class="row">${x.pending ? `<button class="btn sm" data-go="${x.id}" data-left="${x.pending}">Continuar envio</button>` : ''}<button class="btn sm danger" data-del="${x.id}">Apagar</button></td></tr>`).join('')}</table>`
      : '<p class="muted" style="padding:14px">Nenhuma notificação ainda.</p>';
    $('#sent').onclick = async (e) => {
      const del = e.target.closest('[data-del]'), go = e.target.closest('[data-go]');
      if (del && confirm('Apagar essa notificação? Ela some do sininho de todo mundo (o push já enviado não volta).')) {
        await api('/notifications/' + del.dataset.del, { method: 'DELETE' }); toast('Apagada.'); loadSent();
      }
      if (go) { go.disabled = true; await pump(Number(go.dataset.go), Number(go.dataset.left)); loadSent(); }
    };
  }

  // ---------- clientes ----------
  async function clients(q = '', open = '') {
    shell('clientes', `<h1>Clientes</h1><p class="sub">Busque por e-mail ou nome para ver compras, acesso e aparelhos, e resolver o suporte.</p>
      <form id="cf" class="row"><input class="i" name="q" value="${esc(q)}" placeholder="email@cliente.com ou nome" style="flex:1;min-width:220px"><button class="btn primary">Buscar</button></form>
      <div id="list" class="tw" style="margin-top:14px"></div><div id="det" class="detail"></div>`);
    $('#cf').onsubmit = (e) => { e.preventDefault(); location.hash = '#/clientes/' + encodeURIComponent(e.target.q.value.trim()); };
    const rows = await api('/users' + (q ? '?q=' + encodeURIComponent(q) : ''));
    $('#list').innerHTML = `<table><tr><th>Cliente</th><th>Idioma</th><th>Desde</th><th>Aparelhos</th><th>Push</th></tr>
      ${rows.map((u) => `<tr class="click" data-e="${esc(u.email)}"><td><b>${esc(u.email)}</b><div class="muted">${esc(u.name)}</div></td><td>${esc(u.locale || 'pt')}</td>
        <td class="muted">${fmt(u.created_at)}</td><td>${u.devices}</td><td>${u.push ? '<span class="pill ok">ativo</span>' : '<span class="muted">—</span>'}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">Ninguém encontrado.</td></tr>'}</table>`;
    $('#list').onclick = (e) => { const tr = e.target.closest('[data-e]'); if (tr) clientDetail(tr.dataset.e); };
    if (open || rows.length === 1) clientDetail(open || rows[0].email);
  }
  async function clientDetail(email) {
    const box = $('#det');
    box.innerHTML = '<p class="muted">Carregando…</p>';
    const d = await api('/users/' + encodeURIComponent(email));
    const u = d.user;
    const st = { approved: 'ok', refunded: 'bad', chargeback: 'bad', pending: 'warn' };
    box.innerHTML = `<div class="panel"><div class="row" style="justify-content:space-between"><div><h1 style="font-size:18px">${esc(u.email)}</h1><div class="muted">${esc(u.name)} ${u.phone ? '· ' + esc(u.phone) : ''}</div></div>
        <div class="row"><button class="btn sm" data-a="resend-access">✉️ Reenviar acesso</button><button class="btn sm" data-a="reset-password">🔑 Resetar senha</button><button class="btn sm danger" data-a="logout-all">⎋ Desconectar aparelhos</button></div></div>
      <h2>Acesso</h2><div>${d.grants.length ? d.grants.map((g) => `<span class="pill ok">${MODS[g] || g}</span>`).join('') : '<span class="pill bad">Nada liberado</span>'}</div>
      <div class="row" style="margin-top:10px"><select class="i" id="gm" style="max-width:260px">${Object.entries(MODS).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select>
        <button class="btn sm" data-a="grant">+ Liberar na mão</button><button class="btn sm danger" data-a="revoke">Tirar liberação manual</button></div>
      <h2>Compras</h2><div class="tw"><table><tr><th>Quando</th><th>Produto</th><th>Libera</th><th>Status</th><th>Pedido</th></tr>
        ${d.purchases.map((p) => `<tr><td class="muted">${fmt(p.created_at)}</td><td>${esc(p.name || p.external_id)}<div class="mono">${esc(p.external_id)}</div></td>
          <td>${p.grants ? p.grants.split(',').map((g) => `<span class="pill">${MODS[g] || g}</span>`).join('') : '<span class="pill bad">sem cadastro</span>'}</td>
          <td><span class="pill ${st[p.status] || ''}">${esc(p.status)}</span></td><td class="mono">${esc(p.order_id || p.transaction_id)}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">Nenhuma.</td></tr>'}</table></div>
      <div class="grid2"><div><h2>Aparelhos conectados</h2>${d.sessions.map((s) => `<div>${esc(s.device || 'aparelho')} <span class="muted">· desde ${fmt(s.created_at)}</span></div>`).join('') || '<div class="muted">Nenhum.</div>'}
        <h2>Push</h2>${d.push.map((s) => `<div>${esc(s.device || 'aparelho')} <span class="muted">· último envio ok ${fmt(s.last_ok_at)}</span></div>`).join('') || '<div class="muted">Não ativou.</div>'}</div>
      <div><h2>E-mails</h2>${d.emails.map((e) => `<div><span class="pill ${e.status === 'sent' ? 'ok' : e.status === 'failed' ? 'bad' : ''}">${esc(e.status)}</span> ${esc(e.kind)} <span class="muted">· ${fmt(e.created_at)}</span></div>`).join('') || '<div class="muted">Nenhum.</div>'}
        <h2>Conta</h2><div class="kv"><div>Criada</div><div>${fmt(u.created_at)}</div><div>Idioma</div><div>${esc(u.locale || 'pt')}</div><div>Senha</div><div>${u.mustChangePassword ? 'ainda a inicial' : 'trocada pela pessoa'}</div><div>Termo</div><div>${u.termsAccepted ? 'aceito' : 'não aceitou'}</div></div></div></div></div>`;
    box.onclick = async (e) => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const a = b.dataset.a;
      const ask = { 'resend-access': 'Reenviar o e-mail de acesso?', 'reset-password': 'Voltar a senha para a inicial e desconectar todos os aparelhos?', 'logout-all': 'Desconectar todos os aparelhos dessa conta?',
        grant: `Liberar ${MODS[$('#gm').value]} para essa conta?`, revoke: `Tirar a liberação manual de ${MODS[$('#gm').value]}?` }[a];
      if (!confirm(ask)) return;
      b.disabled = true;
      try {
        const r = await api(`/users/${encodeURIComponent(email)}/${a}`, { method: 'POST', body: a === 'grant' || a === 'revoke' ? { module: $('#gm').value } : {} });
        toast(a === 'reset-password' ? `Senha voltou para ${r.password}` : 'Feito!');
        clientDetail(email);
      } catch (err) { if (err.message !== 'login') toast(err.message, true); b.disabled = false; }
    };
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ---------- produtos ----------
  async function products() {
    shell('produtos', '<h1>Produtos</h1><p class="sub">Carregando…</p>');
    const list = await api('/products');
    unmappedCount = list.filter((p) => !p.grants && p.approved).length;
    shell('produtos', `<h1>Produtos</h1><p class="sub">Todo produto que chega pelo webhook aparece aqui. Marque o que cada um libera: vale na hora, inclusive para quem já comprou.
      O mesmo módulo pode aparecer duas vezes: pelo <b>código da oferta</b> (compra avulsa) e pelo <b>id do produto</b> (bump dentro do checkout).</p>
      ${unmappedCount ? `<div class="alert">⚠️ <b>${unmappedCount}</b> produto(s) com compras e sem liberação. Marque o módulo deles abaixo.</div>` : ''}
      <div class="tw"><table><tr><th>Produto</th><th>Compras</th><th>Libera</th></tr>
      ${list.map((p) => `<tr data-id="${esc(p.external_id)}" ${!p.grants ? 'style="background:rgba(255,107,139,.07)"' : ''}><td><b>${esc(p.name || '—')}</b><div class="mono">${esc(p.external_id)}</div></td>
        <td>${n(p.approved)}${p.refunded ? ` <span class="muted">· ${n(p.refunded)} reemb.</span>` : ''}</td>
        <td>${Object.entries(MODS).map(([k, l]) => `<label class="chk" style="margin:2px 0"><input type="checkbox" value="${k}" ${String(p.grants).split(',').includes(k) ? 'checked' : ''}> ${l}</label>`).join('')}</td></tr>`).join('')}
      </table></div>`);
    $('#main').onchange = async (e) => {
      const tr = e.target.closest('tr[data-id]'); if (!tr) return;
      const grants = [...tr.querySelectorAll('input:checked')].map((i) => i.value).join(',');
      try { await api('/products/' + encodeURIComponent(tr.dataset.id), { method: 'PUT', body: { grants } }); toast(grants ? 'Salvo: libera ' + grants : 'Salvo: não libera nada'); tr.style.background = grants ? '' : 'rgba(255,107,139,.07)'; }
      catch (err) { if (err.message !== 'login') toast(err.message, true); }
    };
  }

  // ---------- webhooks ----------
  async function webhooks(outcome = '') {
    shell('webhooks', '<h1>Webhooks</h1><p class="sub">Carregando…</p>');
    const list = await api('/webhooks' + (outcome ? '?outcome=' + outcome : ''));
    const oc = { granted: 'ok', revoked: 'bad', unmapped_product: 'bad', recorded: 'warn', recovery: 'warn' };
    shell('webhooks', `<h1>Webhooks</h1><p class="sub">Os últimos 100 avisos da Sellyo.</p>
      <div class="row" style="margin-bottom:12px"><select class="i" id="wf" style="max-width:260px"><option value="">Todos</option>
        ${['granted', 'unmapped_product', 'revoked', 'recorded', 'recovery', 'ignored', 'duplicate'].map((x) => `<option ${x === outcome ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
      <div class="tw"><table><tr><th>Quando</th><th>Evento</th><th>Resultado</th><th>Detalhe</th></tr>
      ${list.map((w) => `<tr><td class="muted">${fmt(w.received_at)}</td><td>${esc(w.event)}</td><td><span class="pill ${oc[w.outcome] || ''}">${esc(w.outcome)}</span></td><td class="mono">${esc(w.detail)}</td></tr>`).join('') || '<tr><td colspan="4" class="muted">Nada.</td></tr>'}
      </table></div>`);
    $('#wf').onchange = (e) => webhooks(e.target.value);
  }

  // ---------- rotas ----------
  async function route() {
    const [, tab = '', arg = ''] = location.hash.split('/');
    try {
      await api('/me');
      if (tab === 'notificacoes') await notifications();
      else if (tab === 'clientes') await clients(decodeURIComponent(arg));
      else if (tab === 'produtos') await products();
      else if (tab === 'webhooks') await webhooks();
      else await overview();
    } catch (e) {
      if (e.message === 'login') return;
      if (e.status === 503) return loginView('Painel desligado: defina o segredo ADMIN_PASSWORD.');
      toast(e.message, true);
    }
  }
  window.addEventListener('hashchange', route);
  route();
})();
