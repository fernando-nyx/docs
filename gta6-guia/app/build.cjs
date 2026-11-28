// Converte o conteúdo em markdown (../conteudo, versão para o cliente) em worker/content/<lang>.json.
// Uso: node build.js
const fs = require('fs');
const path = require('path');

const FILES = ['01-historia-e-inicio.md', '02a-checklist-100-e-progress-database.md', '02b-colecionaveis-localizacoes.md',
  '03-dinheiro-e-roubos.md', '04-carros-armas-segredos.md', '05-trofeus-platina.md'];
// Um diretório de conteúdo por idioma. O português é a referência (os ids dos itens marcáveis vêm dele).
const LANGS = [['pt', 'conteudo'], ['es', 'conteudo-es']];
const hasAll = (dir) => FILES.every((f) => fs.existsSync(path.join(__dirname, '..', dir, f)));
let BASE = path.join(__dirname, '..', 'conteudo');

// Módulos do app. "bump" = vendido como order bump (trancado até liberar com código).
const MODULES = [
  { id: 'inicio', files: ['01-historia-e-inicio.md'], icon: '🎮', bump: null },
  { id: 'cem', files: ['02a-checklist-100-e-progress-database.md', '02b-colecionaveis-localizacoes.md'], icon: '💯', bump: null },
  { id: 'dinheiro', files: ['03-dinheiro-e-roubos.md'], icon: '💰', bump: 'dinheiro' },
  { id: 'platina', files: ['05-trofeus-platina.md'], icon: '🏆', bump: 'platina' },
  { id: 'garagem', files: ['04-carros-armas-segredos.md'], icon: '🏎️', bump: 'garagem' },
];

// Seções que não entram no app (referências internas de compilação).
const SKIP_SECTION = /^(fontes|fontes usadas|arquivos-fonte|source)/i;

function hash(s) {
  let h = 5381;
  for (const c of s) h = ((h << 5) + h + c.codePointAt(0)) >>> 0;
  return h.toString(36);
}

function splitRow(line) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
}

function parseFile(file, modId) {
  const lines = fs.readFileSync(path.join(BASE, file), 'utf8').split('\n');
  const sections = [];
  let cur = null;
  let skipping = false;
  let i = 0;
  const push = (b) => { if (cur && !skipping) cur.blocks.push(b); };

  while (i < lines.length) {
    const line = lines[i];
    const h = line.match(/^(#{1,4})\s+(.*)$/);
    if (h) {
      const level = h[1].length;
      const title = h[2].trim();
      if (level === 1) { i++; continue; } // título do arquivo
      skipping = SKIP_SECTION.test(title.replace(/^[\d.\s]+/, ''));
      cur = { id: modId + '-' + hash(file + title + sections.length), level, title, blocks: [] };
      if (!skipping) sections.push(cur);
      i++; continue;
    }
    if (!cur) { // texto antes da primeira seção: vira seção "Visão geral"
      if (line.trim()) {
        cur = { id: modId + '-' + hash(file + 'intro'), level: 2, title: '', blocks: [] };
        sections.push(cur);
      } else { i++; continue; }
    }
    if (/^\s*\|/.test(line)) {
      const rows = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) { rows.push(lines[i]); i++; }
      const header = splitRow(rows[0]);
      const body = rows.slice(1).filter((r) => !/^\s*\|?\s*:?-{2,}/.test(r)).map(splitRow);
      const ITEM_COL = /^(#|Missão|Troféu|Banco|Alvo|Questline|Tarefa|Arma|Carro|Local|Gangue|Segredo|Referência|Garagem)$/;
      const check = /✔|✓|feito/i.test(header[0]) || body.some((r) => /^- \[[ x]\]$/.test(r[0]))
        || ITEM_COL.test(header[0]) || (/^(#|Cap\.)$/.test(header[0]) && ITEM_COL.test(header[1] || ''))
        || /checklist/i.test(cur.title) && !/categoria/i.test(header[0]);
      const hasBox = /✔|✓|feito/i.test(header[0]) || body.some((r) => /^- \[[ x]\]$/.test(r[0]));
      const cols = hasBox ? header.slice(1) : header;
      const items = body.map((r) => {
        const cells = hasBox ? r.slice(1) : r;
        const key = cells.slice(0, 3).join('|');
        return { id: check ? modId + '-' + hash(file + cur.title + key) : null, cells };
      });
      push({ type: 'table', check, cols, items });
      continue;
    }
    if (/^\s*>/.test(line)) {
      const q = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) { q.push(lines[i].replace(/^\s*>\s?/, '')); i++; }
      const text = q.join(' ');
      // notas de compilação (citam arquivos-fonte) não vão para o app
      if (!/listad[oa]s no fim|arquivos?-fonte|\.md`?|guias-fonte/i.test(text)) push({ type: 'note', text });
      continue;
    }
    const li = line.match(/^(\s*)(?:[-*]|\d+\.)\s+(.*)$/);
    if (li) {
      const items = [];
      while (i < lines.length) {
        const m = lines[i].match(/^(\s*)(?:[-*]|\d+\.)\s+(.*)$/);
        if (!m) {
          if (/^\s{2,}\S/.test(lines[i]) && items.length) { items[items.length - 1].text += ' ' + lines[i].trim(); i++; continue; }
          break;
        }
        let text = m[2];
        const cb = text.match(/^\[( |x)\]\s+(.*)$/i);
        const indent = m[1].length >= 2 ? 1 : 0;
        if (cb) items.push({ id: modId + '-' + hash(file + cur.title + cb[2]), check: true, text: cb[2], indent });
        else items.push({ text, indent });
        i++;
      }
      push({ type: 'list', items });
      continue;
    }
    if (/^---+\s*$/.test(line) || !line.trim()) { i++; continue; }
    const para = [];
    while (i < lines.length && lines[i].trim() && !/^(#|\s*\||\s*>|\s*[-*]\s|\s*\d+\.\s|---)/.test(lines[i])) { para.push(lines[i].trim()); i++; }
    if (para.length) push({ type: 'p', text: para.join(' ') });
    else i++;
  }
  return sections.filter((s) => s.blocks.length);
}

const dir = path.join(__dirname, 'worker', 'content');
fs.mkdirSync(dir, { recursive: true });
const IMGDIR = path.join(__dirname, 'public', 'img', 'm');
const imgUrl = (file) => {
  const webp = file.replace(/\.(jpe?g|png|webp|avif)$/i, '') + '.webp';
  return fs.existsSync(path.join(IMGDIR, webp)) ? `/img/m/${webp}` : null;
};

/** Copia os ids dos itens marcáveis da versão de referência (pt), posição por posição,
 *  para o progresso valer em qualquer idioma. Onde a estrutura não bate, mantém o id próprio. */
function alignIds(ref, mod) {
  let copied = 0, own = 0;
  mod.sections.forEach((s, si) => {
    const rs = ref.sections[si];
    s.blocks.forEach((b, bi) => {
      const rb = rs && rs.blocks[bi];
      const items = b.type === 'table' || b.type === 'list' ? b.items : [];
      const same = rb && rb.type === b.type && rb.items && rb.items.length === items.length;
      // Tabela marcável ou não: decide o português (o nome das colunas muda com a tradução).
      if (same && b.type === 'table') b.check = rb.check;
      items.forEach((it, ii) => {
        if (same) {
          const rid = rb.items[ii].id || null;
          if (b.type === 'table') { it.id = b.check ? rid : null; if (rid) copied++; return; }
          if (it.check || rb.items[ii].check) { it.check = !!rb.items[ii].check; it.id = rid; if (rid) copied++; }
          return;
        }
        if (it.id) own++;
      });
    });
  });
  return { copied, own };
}

let REF = null;
for (const [lang, folder] of LANGS) {
  if (!hasAll(folder)) {
    if (lang === 'pt') throw new Error('conteúdo em português incompleto');
    // Idioma ainda não traduzido: publica o português no lugar, para o app não quebrar.
    fs.copyFileSync(path.join(dir, 'pt.json'), path.join(dir, `${lang}.json`));
    fs.copyFileSync(path.join(dir, 'missoes-pt.json'), path.join(dir, `missoes-${lang}.json`));
    console.log(`${lang}: sem tradução completa, usando o português`);
    continue;
  }
  BASE = path.join(__dirname, '..', folder);
  const out = { built: new Date().toISOString(), lang, modules: [] };
  for (const m of MODULES) {
    const sections = m.files.flatMap((f) => parseFile(f, m.id));
    const total = sections.reduce((n, s) => n + s.blocks.reduce((k, b) =>
      k + (b.type === 'table' && b.check ? b.items.length : b.type === 'list' ? b.items.filter((x) => x.check).length : 0), 0), 0);
    const mod = { id: m.id, icon: m.icon, bump: m.bump, total, sections };
    if (REF) {
      const r = alignIds(REF.modules.find((x) => x.id === m.id), mod);
      if (r.own) console.log(`  ${lang}/${m.id}: ${r.own} itens com estrutura diferente do português (progresso não compartilhado nesses)`);
      mod.total = sections.reduce((n, s) => n + s.blocks.reduce((k, b) =>
        k + (b.type === 'table' && b.check ? b.items.length : b.type === 'list' ? b.items.filter((x) => x.check).length : 0), 0), 0);
    }
    out.modules.push(mod);
  }

  // Missões passo a passo: <pasta>/missoes/*.json → missoes-<lang>.json (índice + detalhes).
  const MDIR = path.join(__dirname, '..', folder, 'missoes');
  const missions = fs.existsSync(MDIR)
    ? fs.readdirSync(MDIR).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(MDIR, f), 'utf8')))
        .sort((a, b) => a.ordem - b.ordem)
    : [];
  for (const m of missions) {
    m.id = 'missoes-' + m.slug;
    for (const p of m.passos || []) p.imagens = (p.imagens || []).map((f) => (f.startsWith('/img/') ? f : imgUrl(f))).filter(Boolean);
    m.capa = (m.passos || []).flatMap((p) => p.imagens)[0] || (m.capa_arquivo && imgUrl(m.capa_arquivo)) || null;
    delete m.capa_arquivo;
    // "Conta pro 100%" só nas principais: nas opcionais a informação varia e confunde.
    if (m.tipo !== 'principal') delete m.conta_100;
  }
  fs.writeFileSync(path.join(dir, `missoes-${lang}.json`), JSON.stringify({
    index: missions.map((m) => ({ slug: m.slug, id: m.id, ordem: m.ordem, nome: m.nome, capitulo: m.capitulo, tipo: m.tipo, personagem: m.personagem, capa: m.capa })),
    detail: Object.fromEntries(missions.map((m) => [m.slug, m])),
  }));
  out.modules.splice(1, 0, { id: 'missoes', icon: '🎯', bump: null, total: missions.length, sections: [] });
  fs.writeFileSync(path.join(dir, `${lang}.json`), JSON.stringify(out));
  console.log(`${lang}: fonte ${folder}, missões ${missions.length}`);
  for (const m of out.modules) console.log('  ' + m.id.padEnd(10), 'seções:', String(m.sections.length).padStart(3), ' itens marcáveis:', m.total);
  if (lang === 'pt') REF = out;
}
