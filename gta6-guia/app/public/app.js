(() => {
  'use strict';

  const STORE = 'vice100:';
  const store = {
    get(k, d) { try { const v = localStorage.getItem(STORE + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(STORE + k, JSON.stringify(v)); } catch { /* modo privado */ } },
  };

  // Idioma, por ordem de força:
  //  1. o que a pessoa escolheu no seletor (guardado no aparelho e na conta);
  //  2. o da compra (a conta sabe se comprou em real ou em dólar);
  //  3. o sugerido pelo servidor: país do acesso + idioma do navegador (Brasil/países lusófonos → pt; resto → es).
  const ok = (l) => window.I18N[l] && !window.I18N[l]._soon;
  const chosen = store.get('lang', null);
  let lang = ok(chosen) ? chosen : /^pt\b/i.test(navigator.language || '') ? 'pt' : 'es';
  const applyLang = (l) => { if (ok(l)) { lang = l; document.documentElement.lang = l === 'es' ? 'es' : 'pt-BR'; } };
  applyLang(lang);
  // Sem escolha salva: pergunta ao servidor antes da primeira tela (evita abrir no idioma errado).
  let hintReady = ok(chosen) ? Promise.resolve() : fetch('/api/hint', { credentials: 'same-origin' })
    .then((r) => r.json()).then((h) => applyLang(h.lang)).catch(() => {});
  let done = store.get('done', {});
  let pendingOnly = store.get('pendingOnly', false);
  let ME = null;            // /api/me
  const MODS = {};          // conteúdo carregado por módulo
  const T = () => (window.I18N[lang] && !window.I18N[lang]._soon ? window.I18N[lang] : window.I18N.pt);

  // ---- util ----
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function md(s) {
    return esc(s)
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/(^|[\s(])\*(?!\s)(.+?)\*(?=[\s).,;:!?]|$)/g, '$1<i>$2</i>')
      .replace(/`(.+?)`/g, '<code>$1</code>')
      .replace(/\s*&lt;br&gt;\s*/gi, '<br>');
  }
  const plain = (s) => String(s).replace(/[*`]/g, '');
  function toast(msg) {
    const t = document.createElement('div');
    t.className = 'toast'; t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), 1800);
  }
  async function api(path, opts = {}) {
    const r = await fetch('/api' + path, {
      method: opts.method || 'GET',
      headers: opts.body ? { 'content-type': 'application/json' } : {},
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      credentials: 'same-origin',
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(data.error || 'HTTP_' + r.status); e.status = r.status; throw e; }
    return data;
  }

  // ---- progresso (local + servidor) ----
  let syncTimer = null;
  function saveDone() {
    store.set('done', done);
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => api('/progress', { method: 'PUT', body: { data: done } }).catch(() => {}), 1200);
  }
  async function pullProgress() {
    try {
      const { data } = await api('/progress');
      done = { ...data, ...done }; // une o que está no aparelho com o que está na conta
      store.set('done', done);
      if (Object.keys(done).length !== Object.keys(data).length) saveDone();
    } catch { /* offline: fica o local */ }
  }

  const stat = (ids) => {
    const n = ids.filter((id) => done[id]).length;
    return { n, total: ids.length, pct: ids.length ? Math.round((n / ids.length) * 100) : 0 };
  };
  function idsOf(m) {
    const ids = [];
    for (const s of m.sections) for (const b of s.blocks) {
      if (b.type === 'table' && b.check) b.items.forEach((x) => ids.push(x.id));
      if (b.type === 'list') b.items.forEach((x) => x.check && ids.push(x.id));
    }
    return ids;
  }
  // Sem o conteúdo carregado, conta pelos ids marcados com o prefixo do módulo.
  const modStat = (m) => {
    if (m.id === 'missoes') {
      const n = Object.keys(done).filter((k) => k.startsWith('missoes-')).length;
      return { n, total: m.total, pct: m.total ? Math.round((n / m.total) * 100) : 0 };
    }
    if (MODS[m.id]) return stat(MODS[m.id]._ids || (MODS[m.id]._ids = idsOf(MODS[m.id])));
    const n = Object.keys(done).filter((k) => k.startsWith(m.id + '-')).length;
    return { n, total: m.total, pct: m.total ? Math.round((n / m.total) * 100) : 0 };
  };

  async function loadModule(id) {
    if (MODS[id]) return MODS[id];
    const cached = store.get('mod:' + lang + ':' + id, null);
    try {
      const m = await api(`/content/${lang}/${id}`);
      store.set('mod:' + lang + ':' + id, m);
      return (MODS[id] = m);
    } catch (e) {
      if (cached && e.status !== 403) return (MODS[id] = cached); // offline
      throw e;
    }
  }

  // ---- telas ----
  const PALMS = `<svg class="palms" viewBox="0 0 240 150" fill="currentColor" aria-hidden="true">
    <path d="M150 150c4-40 8-70 22-96l4 2c-12 26-16 56-19 94z"/>
    <path d="M174 56c-14-10-36-12-52-2 16-4 34 0 46 8-18-2-34 6-42 20 12-10 30-14 44-10-10 6-16 18-16 30 8-14 18-22 24-24 4 10 4 24-2 36 12-12 14-30 8-44 14 2 28 12 34 26 0-18-14-32-30-38 14-6 32-4 44 4-8-14-28-20-44-14 6-10 18-16 30-18-16-4-32 2-40 14 0-8 4-16 10-22-12 4-20 14-22 26z"/>
    <path d="M70 150c2-30 6-52 16-72l3 2c-8 20-11 40-12 70z"/>
    <path d="M88 80c-10-8-26-9-38-2 12-3 25 0 34 6-13-1-25 4-31 14 9-7 22-10 32-7-7 4-12 13-12 22 6-10 13-16 18-17 3 7 3 17-1 26 9-9 10-22 6-32 10 1 20 9 25 19 0-13-10-23-22-28 10-4 23-3 32 3-6-10-20-14-32-10 4-7 13-12 22-13-12-3-23 1-29 10 0-6 3-12 7-16-9 3-14 10-16 19z"/>
  </svg>`;

  function topbar(back) {
    const t = T();
    const langs = Object.keys(window.I18N).map((k) =>
      `<option value="${k}" ${k === lang ? 'selected' : ''} ${window.I18N[k]._soon ? 'disabled' : ''}>${k.toUpperCase()}${window.I18N[k]._soon ? ' · ' + t.soon : ''}</option>`).join('');
    return `<header class="top">${back ? `<a class="iconbtn" href="#/" aria-label="${t.back}">←</a>` : ''}
      <div class="logo">${t.brand}<small>${t.tagline}</small></div><div class="spacer"></div>
      <select class="lang" aria-label="Idioma" onchange="VICE.setLang(this.value)">${langs}</select>
      ${ME ? `<button class="iconbtn bell" aria-label="${t.notifs}" onclick="VICE.notifs()">🔔${ME.unread ? `<span class="badge">${ME.unread > 9 ? '9+' : ME.unread}</span>` : ''}</button>` : ''}
      ${ME ? `<button class="iconbtn" aria-label="${t.account}" onclick="VICE.account()">👤</button>` : ''}</header>`;
  }

  function loginView() {
    const t = T();
    return `${topbar()}
      <section class="hero hero-login"><div class="sun"></div>${PALMS}<div class="sea"></div>
        <div class="hero-in"><div class="pct" style="font-size:38px">100%</div><div class="pct-label">${t.tagline}</div></div></section>
      <form class="card-form" id="login">
        <h2 class="display">${t.loginTitle}</h2><p class="muted">${t.loginHint}</p>
        <label>${t.email}<input name="email" type="email" autocomplete="email" required></label>
        <label>${t.password}<input name="password" type="password" autocomplete="current-password" required></label>
        <div class="err" id="err"></div>
        <button class="btn primary big">${t.enter}</button></form>`;
  }

  function home() {
    const t = T();
    let n = 0, total = 0;
    ME.modules.filter((m) => m.access).forEach((m) => { const s = modStat(m); n += s.n; total += s.total; });
    const pct = total ? Math.round((n / total) * 100) : 0;
    const nudge = ME.user.mustChangePassword ? `<button class="nudge" onclick="VICE.account()">🔑 ${t.pwNudge} <b>${t.changePw}</b></button>` : '';
    const mods = ME.modules.map((m) => {
      const info = t.modules[m.id] || { t: m.id, d: '' };
      if (!m.access) {
        return `<a class="mod locked" href="#/locked/${m.id}"><div class="ic">${m.icon}</div><div style="flex:1">
          <h3>${info.t}${t.locked ? `<span class="tag">${t.locked}</span>` : ''}<span class="lockline">🔒</span></h3><p>${info.d}</p></div></a>`;
      }
      const s = modStat(m);
      return `<a class="mod" href="${m.id === 'missoes' ? '#/missoes' : '#/m/' + m.id}"><div class="ic">${m.icon}</div><div style="flex:1">
        <h3>${info.t}</h3><p>${info.d}</p>
        <div class="bar"><i style="width:${s.pct}%"></i></div>
        <div class="meta">${s.n}/${s.total} ${t.done} · ${s.pct}%</div></div></a>`;
    }).join('');
    return `${topbar()}
      <section class="hero"><div class="sun"></div>${PALMS}<div class="sea"></div>
        <div class="hero-in"><div class="pct">${pct}%</div><div class="pct-label">${t.overall}</div>
          <div class="bar"><i style="width:${pct}%"></i></div>
          <div class="counts">${n} / ${total} ${t.items}</div></div></section>
      ${nudge}
      <form class="search" onsubmit="location.hash='#/busca/'+encodeURIComponent(this.q.value);return false">
        <span>🔎</span><input name="q" type="search" placeholder="${esc(t.search)}" autocomplete="off"></form>
      <div class="grid">${mods}</div>`;
  }

  function renderBlock(b, q) {
    const hl = (s) => { let h = md(s); if (q) h = h.replace(new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'), '<mark class="hl">$1</mark>'); return h; };
    if (b.type === 'p') return `<p>${hl(b.text)}</p>`;
    if (b.type === 'note') return `<div class="note">${hl(b.text)}</div>`;
    if (b.type === 'list') {
      const plainItems = b.items.filter((x) => !x.check);
      const chk = b.items.filter((x) => x.check);
      let h = '';
      if (plainItems.length) h += `<ul>${plainItems.map((x) => `<li class="${x.indent ? 'in' : ''}">${hl(x.text)}</li>`).join('')}</ul>`;
      if (chk.length) h += `<div class="cards">${chk.map((x) => `<div class="item chk ${done[x.id] ? 'on' : ''}" data-id="${x.id}"><div class="box"></div><div class="ib"><div class="ttl">${hl(x.text)}</div></div></div>`).join('')}</div>`;
      return h;
    }
    if (b.type === 'table') {
      const cols = b.cols;
      if (!b.check && cols.length === 2) {
        return `<div class="dl">${b.items.map((r) => `<div>${hl(r.cells[0] || '')}</div><div>${hl(r.cells[1] || '')}</div>`).join('')}</div>`;
      }
      const numCol = /^(#|nº.*|n\.?º.*|cap\.)$/i.test(cols[0]) ? 0 : -1;
      const titleCol = numCol === 0 ? 1 : 0;
      return `<div class="cards">${b.items.map((r) => {
        const c = r.cells;
        const rest = cols.map((k, i) => (i === numCol || i === titleCol || !c[i] || c[i] === '—') ? '' :
          `<div class="kv"><span>${esc(plain(k))}:</span> ${hl(c[i])}</div>`).join('');
        const num = numCol === 0 && c[0] ? `<span class="num">${esc(c[0])}</span>` : '';
        const cls = b.check ? `item chk ${done[r.id] ? 'on' : ''}` : 'item';
        return `<div class="${cls}" ${b.check ? `data-id="${r.id}"` : ''}>${b.check ? '<div class="box"></div>' : ''}
          <div class="ib"><div class="ttl">${num}${hl(c[titleCol] || '')}</div>${rest}</div></div>`;
      }).join('')}</div>`;
    }
    return '';
  }

  function moduleView(m) {
    const t = T();
    const info = t.modules[m.id];
    const s = modStat(ME.modules.find((x) => x.id === m.id));
    const toc = m.sections.filter((x) => x.title && x.level <= 3).map((x) =>
      `<li class="l${x.level}"><a href="#/m/${m.id}/${x.id}">${esc(plain(x.title))}</a></li>`).join('');
    const body = m.sections.map((x) => {
      const h = x.level === 2 ? 2 : 3;
      const head = x.title ? `<h${h} class="sec-t">${md(x.title)}</h${h}>` : '';
      return `<section class="sec" id="${x.id}">${head}${x.blocks.map((b) => renderBlock(b)).join('')}</section>`;
    }).join('');
    return `${topbar(true)}
      <div class="mhead"><div style="font-size:30px">${m.icon}</div><h1>${info.t}</h1>
        <div class="muted">${info.d}</div>
        <div class="bar"><i id="mbar" style="width:${s.pct}%"></i></div>
        <div class="meta" id="mmeta">${s.n}/${s.total} ${t.done} · ${s.pct}%</div>
        <div class="chips"><button class="chip ${pendingOnly ? '' : 'on'}" onclick="VICE.pending(false)">${t.all}</button>
          <button class="chip ${pendingOnly ? 'on' : ''}" onclick="VICE.pending(true)">${t.pending}</button></div></div>
      <details class="toc"><summary>📍 ${t.sections} <span class="n">(${m.sections.filter((x) => x.title).length})</span></summary><ol>${toc}</ol></details>
      <div id="body" class="${pendingOnly ? 'hidden-done' : ''}">${body}</div>
      <p class="foot"><button class="btn ghost" onclick="VICE.reset('${m.id}')">${t.reset}</button></p>`;
  }

  async function searchView(q) {
    const t = T();
    q = (q || '').trim();
    const ql = q.toLowerCase();
    const out = [];
    if (ql.length >= 2) {
      const open = ME.modules.filter((m) => m.access && m.id !== 'missoes');
      await Promise.all(open.map((m) => loadModule(m.id).catch(() => null)));
      for (const om of open) {
        const m = MODS[om.id];
        if (!m) continue;
        for (const s of m.sections) for (const b of s.blocks) {
          const texts = b.type === 'table' ? b.items.map((r) => r.cells.join(' · ')) : b.type === 'list' ? b.items.map((x) => x.text) : [b.text];
          for (const tx of texts) if (tx.toLowerCase().includes(ql)) out.push({ m, s, tx });
        }
      }
    }
    if (ql.length >= 2 && ME.modules.find((m) => m.id === 'missoes' && m.access)) {
      const idx = await missionIndex().catch(() => []);
      for (const x of idx) if (x.nome.toLowerCase().includes(ql)) out.unshift({ mission: x });
    }
    const list = out.slice(0, 80).map((r) => (r.mission
      ? `<a class="res" href="#/missao/${r.mission.slug}"><small>🎯 ${t.modules.missoes.t}</small><div><b>#${r.mission.ordem} ${esc(r.mission.nome)}</b></div></a>`
      : `<a class="res" href="#/m/${r.m.id}/${r.s.id}"><small>${r.m.icon} ${t.modules[r.m.id].t}${r.s.title ? ' › ' + esc(plain(r.s.title)) : ''}</small>
      <div>${renderBlock({ type: 'p', text: r.tx.length > 220 ? r.tx.slice(0, 220) + '…' : r.tx }, q).replace(/^<p>|<\/p>$/g, '')}</div></a>`)).join('');
    return `${topbar(true)}
      <form class="search" style="margin-top:8px" onsubmit="location.hash='#/busca/'+encodeURIComponent(this.q.value);return false">
        <span>🔎</span><input name="q" type="search" value="${esc(q)}" placeholder="${esc(t.search)}"></form>
      <h2 class="sec-t">${t.searchTitle} (${out.length})</h2>${list || `<p>${t.noResults}</p>`}`;
  }

  // ---- missões ----
  let MINDEX = null;
  const MDET = {};
  async function missionIndex() {
    if (MINDEX) return MINDEX;
    try { MINDEX = await api(`/missions/${lang}`); store.set('mindex:' + lang, MINDEX); } catch (e) {
      MINDEX = store.get('mindex:' + lang, null); if (!MINDEX) throw e;
    }
    return MINDEX;
  }
  async function missionDetail(slug) {
    if (MDET[slug]) return MDET[slug];
    try { MDET[slug] = await api(`/missions/${lang}/${slug}`); store.set('mis:' + lang + ':' + slug, MDET[slug]); } catch (e) {
      MDET[slug] = store.get('mis:' + lang + ':' + slug, null); if (!MDET[slug]) throw e;
    }
    return MDET[slug];
  }
  const capLabel = (c) => (c === 0 || c === '0' ? T().ms.prologue : `${T().ms.chapter} ${c}`);
  const typeTag = (tp) => {
    const ms = T().ms;
    if (tp === 'perdivel') return `<span class="mtag warn">${ms.missable}</span>`;
    if (tp === 'opcional') return `<span class="mtag">${ms.optional}</span>`;
    if (tp === 'secundaria') return `<span class="mtag">${ms.side}</span>`;
    return '';
  };

  function missionsList(list) {
    const t = T();
    const m = ME.modules.find((x) => x.id === 'missoes');
    const s = modStat(m);
    const groups = [];
    for (const x of list) {
      const key = String(x.capitulo ?? '');
      let g = groups.find((y) => y.key === key);
      if (!g) groups.push((g = { key, items: [] }));
      g.items.push(x);
    }
    const body = groups.map((g) => `<section class="sec"><h2 class="sec-t">${g.key === '' ? t.ms.others : capLabel(g.key)}</h2><div class="cards">
      ${g.items.map((x) => `<div class="item mrow ${done[x.id] ? 'on' : ''}">
        <div class="box chkbox" data-id="${x.id}" role="checkbox" aria-checked="${!!done[x.id]}"></div>
        <a class="ib mlink" href="#/missao/${x.slug}">
          ${x.capa ? `<img class="thumb" src="${x.capa}" alt="" loading="lazy">` : ''}
          <div><div class="ttl"><span class="num">${x.ordem}</span>${esc(x.nome)}</div>
          <div class="kv">${typeTag(x.tipo)} ${esc(x.personagem || '')}</div></div></a></div>`).join('')}
    </div></section>`).join('');
    return `${topbar(true)}
      <div class="mhead"><div style="font-size:30px">🎯</div><h1>${t.modules.missoes.t}</h1>
        <div class="muted">${t.modules.missoes.d}</div>
        <div class="bar"><i id="mbar" style="width:${s.pct}%"></i></div>
        <div class="meta" id="mmeta">${s.n}/${s.total} ${t.done} · ${s.pct}%</div>
        <div class="chips"><button class="chip ${pendingOnly ? '' : 'on'}" onclick="VICE.pending(false)">${t.all}</button>
          <button class="chip ${pendingOnly ? 'on' : ''}" onclick="VICE.pending(true)">${t.pending}</button></div></div>
      <div id="body" class="${pendingOnly ? 'hidden-done' : ''}">${body}</div>`;
  }

  function missionView(m, list) {
    const t = T(); const ms = t.ms;
    const i = list.findIndex((x) => x.slug === m.slug);
    const prev = list[i - 1], next = list[i + 1];
    const facts = [
      [ms.chapterL, m.capitulo === undefined || m.capitulo === null ? '' : capLabel(m.capitulo)],
      [ms.giver, m.quem_passa], [ms.character, m.personagem], [ms.counts, m.conta_100], [ms.reward, m.recompensa],
    ].filter(([, v]) => v);
    const steps = (m.passos || []).map((p, n) => `<section class="step"><h3 class="sec-t"><span class="num">${n + 1}</span>${md(p.titulo)}</h3>
      ${(p.imagens || []).map((src) => `<img class="shot" src="${src}" alt="${esc(p.titulo)}" loading="lazy" onclick="VICE.zoom(this.src)">`).join('')}
      ${(p.texto || []).map((x) => `<p>${md(x)}</p>`).join('')}
      ${(p.lista || []).length ? `<ul>${p.lista.map((x) => `<li>${md(x)}</li>`).join('')}</ul>` : ''}
      ${(p.dicas || []).map((x) => `<div class="tip">💡 ${md(x)}</div>`).join('')}</section>`).join('');
    return `${topbar(true)}
      <article class="mission">
        ${m.capa ? `<img class="cover" src="${m.capa}" alt="" onclick="VICE.zoom(this.src)">` : ''}
        <div class="mtitle"><span class="num">#${m.ordem}</span> ${typeTag(m.tipo)}<h1>${esc(m.nome)}</h1></div>
        ${m.aviso ? `<div class="note">⚠️ ${md(m.aviso)}</div>` : ''}
        ${m.resumo ? `<p class="lead">${md(m.resumo)}</p>` : ''}
        <div class="dl">${facts.map(([k, v]) => `<div>${k}</div><div>${md(String(v))}</div>`).join('')}</div>
        ${(m.objetivos || []).length ? `<h2 class="sec-t">${ms.objectives}</h2><ol class="objs">${m.objetivos.map((x) => `<li>${md(x)}</li>`).join('')}</ol>` : ''}
        ${steps ? `<h2 class="sec-t">${ms.walkthrough}</h2>${steps}` : ''}
        ${(m.recompensas || []).length ? `<h2 class="sec-t">${ms.rewards}</h2><ul>${m.recompensas.map((x) => `<li>${md(x)}</li>`).join('')}</ul>` : ''}
        ${(m.trofeus || []).length ? `<h2 class="sec-t">${ms.trophies}</h2><ul>${m.trofeus.map((x) => `<li>${md(x)}</li>`).join('')}</ul>` : ''}
        <button class="btn ${done[m.id] ? 'ghost' : 'primary'} big" onclick="VICE.toggleMission('${m.id}')">${done[m.id] ? '✓ ' + ms.isDone : ms.markDone}</button>
        <nav class="mnav">${prev ? `<a class="btn ghost" href="#/missao/${prev.slug}">← ${esc(prev.nome)}</a>` : '<span></span>'}
          ${next ? `<a class="btn ghost" href="#/missao/${next.slug}">${esc(next.nome)} →</a>` : ''}</nav>
      </article>`;
  }

  // ---- diálogos ----
  function dialog(html, onReady) {
    const el = $('#modal');
    el.innerHTML = html; el.hidden = false;
    onReady && onReady(el);
  }
  const closeDialog = () => { $('#modal').hidden = true; };

  function termsDialog() {
    const t = T().terms;
    dialog(`<div class="dlg terms"><h3>${t.title}</h3><ul>${t.body.map((x) => `<li>${x}</li>`).join('')}</ul>
      <div class="row"><button class="btn primary big" id="ok">${t.accept}</button></div></div>`, (el) => {
      $('#ok', el).onclick = async () => {
        $('#ok', el).disabled = true;
        try {
          await api('/terms', { method: 'POST', body: { version: ME.termsVersion } });
          ME.user.termsAccepted = true; closeDialog(); setTimeout(maybeAskPush, 800);
        } catch { $('#ok', el).disabled = false; toast(T().netError); }
      };
    });
  }

  // Link do checkout da Sellyo: já preenchido com os dados da conta (name, email, phone) e com UTMs,
  // para a venda chegar no webhook com utm_source=app e liberar na mesma conta.
  // O checkout só lê o telefone certo com o código do país: +5511988887777 → (11) 98888-7777.
  function intlPhone(v) {
    const d = String(v || '').replace(/\D/g, '');
    if (!d) return '';
    if (String(v).trim().startsWith('+')) return '+' + d;
    if (d.length === 10 || d.length === 11) return '+55' + d; // DDD + número, sem o país
    return '+' + d; // já vem com o 55 (ou outro país)
  }

  function withUtm(url, id) {
    if (!url) return '';
    try {
      const u = new URL(url);
      const set = {
        name: ME.user.name, email: ME.user.email, phone: intlPhone(ME.user.phone),
        utm_source: 'app', utm_medium: 'modulo_trancado', utm_campaign: 'upsell_app', utm_content: id,
      };
      for (const [k, v] of Object.entries(set)) if (v && !u.searchParams.has(k)) u.searchParams.set(k, v);
      return u.toString();
    } catch { return url; }
  }

  function lockedDialog(id) {
    const t = T();
    const m = ME.modules.find((x) => x.id === id);
    const url = withUtm(ME.bumpUrls[id] || ME.checkoutUrl, id);
    const info = t.modules[id];
    // Com link de compra: texto de venda + botão; sem link: só a descrição e o aviso.
    const body = url && info.pitch
      ? `${info.hook ? `<p class="hook">${info.hook}</p>` : ''}${info.pitch.map((x) => `<p>${x}</p>`).join('')}<p class="hint">${t.buyHint.replace('{email}', esc(ME.user.email))}</p>`
      : `<p>${info.d}</p><p>${url ? t.buyHint.replace('{email}', esc(ME.user.email)) : t.lockedHint}</p>`;
    dialog(`<div class="dlg${url ? ' sell' : ''}"><h3>${m.icon} ${info.t}</h3>${body}
      <div class="row"><button class="btn ghost" id="cx">${t.close}</button>${url ? `<a class="btn gold" href="${esc(url)}" target="_blank" rel="noopener">🔓 ${t.buy}</a>` : ''}</div></div>`, (el) => {
      $('#cx', el).onclick = () => { closeDialog(); location.hash = '#/'; };
    });
  }

  function accountDialog() {
    const t = T();
    dialog(`<form class="dlg"><h3>👤 ${t.account}</h3><p>${esc(ME.user.email)}</p>
      <label>${t.currentPw}<input name="current" type="password" autocomplete="current-password" required></label>
      <label>${t.newPw}<input name="next" type="password" minlength="6" autocomplete="new-password" required></label>
      <div class="err" id="err"></div>
      <div class="row"><button type="button" class="btn ghost" id="out">${t.logout}</button><span class="spacer"></span>
        <button type="button" class="btn ghost" id="cx">${t.cancel}</button><button class="btn primary">${t.save}</button></div></form>`, (el) => {
      $('#cx', el).onclick = closeDialog;
      $('#out', el).onclick = async () => { await api('/logout', { method: 'POST' }).catch(() => {}); ME = null; store.set('logged', false); closeDialog(); location.hash = '#/'; route(); };
      $('form', el).onsubmit = async (e) => {
        e.preventDefault();
        const f = e.target;
        try {
          await api('/password', { method: 'POST', body: { current: f.current.value, next: f.next.value } });
          ME.user.mustChangePassword = false; closeDialog(); toast(t.pwSaved); route();
        } catch { $('#err', el).textContent = t.pwError; }
      };
    });
  }

  // ---- notificações (sininho) ----
  let NOTIFS = null;
  const fmtDate = (iso) => {
    const d = new Date(iso);
    const loc = lang === 'es' ? 'es' : 'pt-BR';
    const days = Math.floor((Date.now() - d) / 86400000);
    if (days < 1 && new Date().getDate() === d.getDate()) return d.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit' });
    return d.toLocaleDateString(loc, { day: '2-digit', month: 'short' });
  };
  // Texto da notificação: parágrafos, **negrito** e links https clicáveis.
  const richText = (s) => String(s || '').split(/\n{2,}/).map((p) =>
    `<p>${md(p).replace(/\n/g, '<br>').replace(/(https:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>')}</p>`).join('');
  const setBadge = (n) => {
    if (ME) ME.unread = n;
    document.querySelectorAll('.bell').forEach((b) => {
      const old = b.querySelector('.badge'); if (old) old.remove();
      if (n) b.insertAdjacentHTML('beforeend', `<span class="badge">${n > 9 ? '9+' : n}</span>`);
    });
    try { if (navigator.setAppBadge) n ? navigator.setAppBadge(n) : navigator.clearAppBadge(); } catch { /* sem suporte */ }
  };
  async function loadNotifs() {
    NOTIFS = await api('/notifications');
    return NOTIFS;
  }

  function drawerClose() { const d = $('#drawer'); d.classList.remove('open'); setTimeout(() => { d.hidden = true; }, 200); }
  async function notifsDrawer() {
    const t = T();
    const d = $('#drawer');
    d.hidden = false; requestAnimationFrame(() => d.classList.add('open'));
    d.innerHTML = `<div class="dr-bg" onclick="VICE.drawerClose()"></div><aside class="dr-panel"><header><h3>🔔 ${t.notifs}</h3>
      <button class="iconbtn" aria-label="${t.close}" onclick="VICE.drawerClose()">✕</button></header><div class="dr-list"><p class="muted">…</p></div>
      <footer id="pushbox"></footer></aside>`;
    renderPushBox();
    let data;
    try { data = await loadNotifs(); } catch { $('.dr-list', d).innerHTML = `<p class="muted">${t.netError}</p>`; return; }
    const seen = data.seen;
    $('.dr-list', d).innerHTML = data.items.length ? data.items.map((n) => `<button class="nt ${n.id > seen ? 'new' : ''}" onclick="VICE.openNotif(${n.id})">
        <span class="dot"></span><span class="nt-b"><b>${esc(n.title)}</b><small>${esc(plain(n.body).replace(/\s+/g, ' ').slice(0, 90))}</small></span>
        <time>${fmtDate(n.created_at)}</time></button>`).join('') : `<div class="empty">🌴<p>${t.noNotifs}</p></div>`;
    const top = data.items[0]?.id || 0;
    if (top > seen) { api('/notifications/seen', { method: 'POST', body: { id: top } }).catch(() => {}); NOTIFS.seen = top; }
    setBadge(0);
  }
  async function openNotif(id) {
    const t = T();
    if (!NOTIFS || !NOTIFS.items.find((x) => x.id === id)) await loadNotifs().catch(() => null);
    const n = NOTIFS && NOTIFS.items.find((x) => x.id === id);
    if (!n) { toast(t.netError); return; }
    if (n.id > (NOTIFS.seen || 0)) { api('/notifications/seen', { method: 'POST', body: { id: n.id } }).catch(() => {}); NOTIFS.seen = n.id; setBadge(Math.max(0, (ME.unread || 1) - 1)); }
    const ext = /^https:/.test(n.url);
    dialog(`<div class="dlg notif"><small class="muted">${fmtDate(n.created_at)}</small><h3>${esc(n.title)}</h3><div class="nt-body">${richText(n.body)}</div>
      <div class="row"><button class="btn ghost" id="cx">${t.close}</button>${n.url ? `<a class="btn primary" id="go" href="${esc(n.url)}" ${ext ? 'target="_blank" rel="noopener"' : ''}>${esc(n.url_label || t.open)}</a>` : ''}</div></div>`, (el) => {
      $('#cx', el).onclick = () => { closeDialog(); if (location.hash.startsWith('#/n/')) location.hash = '#/'; };
      const go = $('#go', el); if (go && !ext) go.onclick = () => closeDialog();
    });
  }

  // ---- push ----
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  function pushState() {
    if (!ME || !ME.pushKey) return 'off';
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return isIOS && !standalone ? 'ios-install' : 'unsupported';
    return Notification.permission === 'granted' ? 'granted' : Notification.permission === 'denied' ? 'denied' : 'ask';
  }
  const keyBytes = (k) => Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((k.length + 3) % 4)), (c) => c.charCodeAt(0));
  async function subscribePush() {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    // Chave do servidor mudou: refaz a inscrição.
    if (sub && sub.options && sub.options.applicationServerKey) {
      const a = new Uint8Array(sub.options.applicationServerKey), b = keyBytes(ME.pushKey);
      if (a.length !== b.length || a.some((x, i) => x !== b[i])) { await sub.unsubscribe().catch(() => {}); sub = null; }
    }
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(ME.pushKey) });
    await api('/push/subscribe', { method: 'POST', body: { subscription: sub.toJSON() } });
    return true;
  }
  async function enablePush() {
    const t = T();
    try {
      const p = await Notification.requestPermission();
      if (p !== 'granted') { toast(t.pushNo); renderPushBox(); return false; }
      await subscribePush(); toast(t.pushOn); renderPushBox(); return true;
    } catch { toast(t.netError); renderPushBox(); return false; }
  }
  function renderPushBox() {
    const box = $('#pushbox'); if (!box) return;
    const t = T(); const st = pushState();
    box.innerHTML = st === 'granted' ? `<p class="ok">✓ ${t.pushActive}</p>`
      : st === 'ask' ? `<p>${t.pushPitch}</p><button class="btn primary big" onclick="VICE.enablePush()">🔔 ${t.pushYes}</button>`
      : st === 'denied' ? `<p>${t.pushDenied}</p>`
      : st === 'ios-install' ? `<p>${t.pushIos}</p>` : '';
  }
  // Depois de uma atualização: quem ainda não respondeu vê o convite (o navegador só deixa pedir depois de um toque).
  function maybeAskPush() {
    if (pushState() !== 'ask' || !$('#modal').hidden) return;
    const ask = store.get('pushAsk', { n: 0, at: 0 });
    if (ask.n >= 3 || Date.now() - ask.at < 3 * 86400000) return;
    store.set('pushAsk', { n: ask.n + 1, at: Date.now() });
    const t = T();
    dialog(`<div class="dlg push-ask"><div class="bigbell">🔔</div><h3>${t.pushTitle}</h3><p>${t.pushBody}</p>
      <div class="row"><button class="btn ghost" id="cx">${t.pushLater}</button><button class="btn primary" id="ok">${t.pushYes}</button></div></div>`, (el) => {
      $('#cx', el).onclick = closeDialog;
      $('#ok', el).onclick = async () => { closeDialog(); if (await enablePush()) store.set('pushAsk', { n: 9, at: Date.now() }); };
    });
  }
  // Já aceitou antes (ou em outro momento): garante que este aparelho está inscrito.
  const syncPush = () => { if (pushState() === 'granted') subscribePush().catch(() => {}); };

  // ---- roteamento ----
  // Sem escolha no aparelho, vale o idioma da conta (o da compra ou o escolhido em outro aparelho).
  const fromAccount = () => { if (!store.get('lang', null) && ME && ME.user.locale) applyLang(ME.user.locale); };

  async function route() {
    const app = $('#app');
    await hintReady;
    if (!ME) {
      try { ME = await api('/me'); store.set('logged', true); fromAccount(); await pullProgress(); syncPush(); setBadge(ME.unread || 0); } catch (e) {
        if (e.status === 401) {
          const kicked = store.get('logged', false);
          app.innerHTML = loginView();
          if (kicked) { $('#err').textContent = T().kicked; store.set('logged', false); }
          $('#login').onsubmit = async (ev) => {
            ev.preventDefault();
            const f = ev.target;
            // Trava o botão enquanto entra: toque duplo não pode contar dois logins no limite do dia.
            const btn = f.querySelector('button[type="submit"], button:not([type])');
            if (f.dataset.busy) return;
            f.dataset.busy = '1';
            if (btn) btn.disabled = true;
            try {
              ME = await api('/login', { method: 'POST', body: { email: f.email.value, password: f.password.value } });
              store.set('logged', true);
              fromAccount();
              await pullProgress(); syncPush(); route();
            } catch (err) {
              $('#err').textContent = err.status === 401 ? T().loginError : err.status === 429 ? T().tooMany : T().netError;
              delete f.dataset.busy;
              if (btn) btn.disabled = false;
            }
          };
          return;
        }
        app.innerHTML = `${topbar()}<p class="foot">${T().netError}</p>`; return;
      }
    }
    if (!ME.user.termsAccepted) termsDialog(); else closeDialog();

    const [, view, a, b] = location.hash.split('/');
    if (view === 'm') {
      try {
        const m = await loadModule(a);
        app.innerHTML = moduleView(m);
        const el = b && document.getElementById(b);
        if (el) el.scrollIntoView(); else window.scrollTo(0, 0);
      } catch (e) { if (e.status === 403) { location.hash = '#/locked/' + a; } else app.innerHTML = `${topbar(true)}<p class="foot">${T().netError}</p>`; }
    } else if (view === 'missoes' || view === 'missao') {
      try {
        const list = await missionIndex();
        if (view === 'missoes') { app.innerHTML = missionsList(list); window.scrollTo(0, 0); }
        else { app.innerHTML = missionView(await missionDetail(a), list); window.scrollTo(0, 0); }
      } catch (e) { if (e.status === 403) location.hash = '#/locked/missoes'; else app.innerHTML = `${topbar(true)}<p class="foot">${T().netError}</p>`; }
    } else if (view === 'busca') {
      app.innerHTML = await searchView(decodeURIComponent(a || '')); window.scrollTo(0, 0);
    } else if (view === 'n') {
      app.innerHTML = home(); if (ME.user.termsAccepted) openNotif(Number(a));
    } else if (view === 'locked') {
      app.innerHTML = home(); if (ME.user.termsAccepted) lockedDialog(a);
    } else {
      app.innerHTML = home();
      if (ME.user.termsAccepted) setTimeout(maybeAskPush, 1500);
    }
  }

  document.addEventListener('click', (e) => {
    const cb = e.target.closest('.chkbox');
    if (cb) {
      const id = cb.dataset.id;
      if (done[id]) delete done[id]; else done[id] = 1;
      saveDone();
      cb.closest('.item').classList.toggle('on', !!done[id]);
      const m = ME.modules.find((x) => x.id === 'missoes'); const s = modStat(m);
      if ($('#mbar')) { $('#mbar').style.width = s.pct + '%'; $('#mmeta').textContent = `${s.n}/${s.total} ${T().done} · ${s.pct}%`; }
      return;
    }
    const it = e.target.closest('.item.chk');
    if (!it) return;
    const id = it.dataset.id;
    if (done[id]) delete done[id]; else done[id] = 1;
    saveDone();
    it.classList.toggle('on', !!done[id]);
    const mid = location.hash.split('/')[2];
    const m = ME && ME.modules.find((x) => x.id === mid);
    if (m && $('#mbar')) {
      const s = modStat(m);
      $('#mbar').style.width = s.pct + '%';
      $('#mmeta').textContent = `${s.n}/${s.total} ${T().done} · ${s.pct}%`;
    }
  });

  window.VICE = {
    setLang(l) {
      applyLang(l); store.set('lang', l);
      if (ME) { ME.user.locale = l; api('/locale', { method: 'PUT', body: { lang: l } }).catch(() => {}); }
      for (const k of Object.keys(MODS)) delete MODS[k];
      for (const k of Object.keys(MDET)) delete MDET[k];
      MINDEX = null;
      route();
    },
    pending(v) { pendingOnly = v; store.set('pendingOnly', v); const y = window.scrollY; route().then(() => window.scrollTo(0, y)); },
    reset(id) {
      if (!confirm(T().resetConfirm)) return;
      Object.keys(done).filter((k) => k.startsWith(id + '-')).forEach((k) => delete done[k]);
      saveDone(); route();
    },
    account: accountDialog,
    notifs: notifsDrawer,
    drawerClose,
    openNotif(id) { drawerClose(); openNotif(id); },
    enablePush,
    toggleMission(id) { if (done[id]) delete done[id]; else done[id] = 1; saveDone(); route(); },
    zoom(src) {
      const el = $('#modal');
      el.innerHTML = `<img class="zoomed" src="${src}" alt="">`; el.hidden = false;
      el.onclick = () => { el.hidden = true; el.onclick = null; };
    },
  };

  window.addEventListener('hashchange', route);
  route();

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
    // Chegou um push com o app aberto: atualiza o sininho.
    navigator.serviceWorker.addEventListener('message', (e) => {
      if (e.data && e.data.type === 'push' && ME) { NOTIFS = null; setBadge((ME.unread || 0) + 1); }
    });
  }
  // Voltou para o app: confere se chegou notificação nova.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && ME) api('/me').then((m) => { ME.unread = m.unread; setBadge(m.unread || 0); }).catch(() => {});
  });
})();
