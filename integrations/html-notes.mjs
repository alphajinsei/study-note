// HTML のノート（public/notes/<slug>/index.html）を、中身に手を加えずに配信するための仕組み。
//
// - 本体の HTML はそのまま。差し込むのは次の3つだけ：
//   1. <head> の末尾：canonical、OGP、favicon（SNS で共有したときのカード用）
//   2. <body> の先頭：サイト名と「ノートの一覧」へ戻る帯
//   3. </body> の前：このノートのもとになった会話（dialogues）と、変更の履歴（GitHub）へのリンク
// - 情報（題名・日付・タグ・説明・会話）は src/content/html-notes/<slug>.json に書く。
// - JSON と HTML の片方しかないノートがあれば、ビルドを止める（一覧に出ない・リンク切れを防ぐ）。
// - 差し込む部品は div と a だけにし、スタイルはすべてインラインで書く。
//   ノートの HTML が header・nav・main・p などに独自のスタイルを当てていても崩れないようにするため。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = {
  name: 'study-note.alphajinsei.com',
  url: 'https://study-note.alphajinsei.com',
  repo: 'https://github.com/alphajinsei/study-note',
};

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function listNotes(root) {
  const metaDir = path.join(root, 'src/content/html-notes');
  const htmlDir = path.join(root, 'public/notes');
  const metas = fs.existsSync(metaDir)
    ? fs.readdirSync(metaDir).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5))
    : [];
  const htmls = fs.existsSync(htmlDir)
    ? fs.readdirSync(htmlDir).filter((d) => fs.existsSync(path.join(htmlDir, d, 'index.html')))
    : [];
  const errors = [
    ...metas.filter((s) => !htmls.includes(s)).map((s) => `public/notes/${s}/index.html がない（src/content/html-notes/${s}.json はある）`),
    ...htmls.filter((s) => !metas.includes(s)).map((s) => `src/content/html-notes/${s}.json がない（public/notes/${s}/index.html はある）`),
  ];
  if (errors.length) throw new Error(`HTML のノートの JSON と本体がそろっていない：\n- ${errors.join('\n- ')}`);
  return metas.map((slug) => ({ slug, meta: JSON.parse(fs.readFileSync(path.join(metaDir, `${slug}.json`), 'utf8')) }));
}

const font = `font-family:'Noto Sans JP','Hiragino Sans','Hiragino Kaku Gothic ProN','Yu Gothic UI',Meiryo,sans-serif`;
const box = `box-sizing:border-box;margin:0;${font};-webkit-font-smoothing:antialiased`;
const link = `color:#2f6b5a;text-decoration:none`;

function headPart(slug, meta) {
  const url = `${SITE.url}/notes/${slug}/`;
  return [
    `<link rel="canonical" href="${url}">`,
    `<link rel="icon" href="/favicon.svg" type="image/svg+xml">`,
    `<meta property="og:site_name" content="${esc(SITE.name)}">`,
    `<meta property="og:title" content="${esc(meta.title)}">`,
    meta.description ? `<meta name="description" content="${esc(meta.description)}">` : '',
    meta.description ? `<meta property="og:description" content="${esc(meta.description)}">` : '',
    `<meta property="og:type" content="article">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:locale" content="ja_JP">`,
    `<meta name="twitter:card" content="summary">`,
  ].filter(Boolean).join('\n');
}

function topBar() {
  return `<div data-study-note="top" style="${box};background:#f1f3f5;border-bottom:1px solid #dde1e6;font-size:14px;line-height:1.6">
<div style="${box};max-width:880px;margin:0 auto;padding:10px 18px;display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 16px">
<a href="/" style="${link};font-weight:700">${SITE.name}</a>
<a href="/" style="color:#586069;text-decoration:none">← ノートの一覧</a>
</div></div>`;
}

function bottomPart(slug, meta) {
  const dialogues = (meta.dialogues ?? [])
    .map((d) => `<div style="${box}"><a href="${esc(d.url)}" style="${link}">${esc(d.title)}</a></div>`)
    .join('');
  const history = `${SITE.repo}/commits/main/public/notes/${slug}/index.html`;
  return `<div data-study-note="bottom" style="${box};background:#f1f3f5;border-top:1px solid #dde1e6;color:#1c2027;font-size:14px;line-height:1.8">
<div style="${box};max-width:880px;margin:0 auto;padding:18px 18px 28px;display:grid;gap:12px">
${dialogues ? `<div style="${box}"><div style="${box};font-size:12px;font-weight:500;color:#586069">このノートのもとになった会話</div>${dialogues}</div>` : ''}
<div style="${box};display:flex;flex-wrap:wrap;gap:4px 18px;font-size:13px">
<a href="${history}" style="color:#586069">このノートの変更の履歴（GitHub）</a>
<a href="/" style="color:#586069">${SITE.name}</a>
</div></div></div>`;
}

export function inject(html, slug, meta) {
  if (html.includes('data-study-note="top"')) return html;
  return html
    .replace(/<\/head>/i, `${headPart(slug, meta)}\n</head>`)
    .replace(/<body([^>]*)>/i, (m) => `${m}\n${topBar()}`)
    .replace(/<\/body>(?![\s\S]*<\/body>)/i, `${bottomPart(slug, meta)}\n</body>`);
}

export default function htmlNotes() {
  let root;
  return {
    name: 'study-note:html-notes',
    hooks: {
      'astro:config:done': ({ config }) => {
        root = fileURLToPath(config.root);
      },
      // 開発サーバー：/notes/<slug>/ を差し込み済みの HTML で返す。
      'astro:server:setup': ({ server }) => {
        server.middlewares.use((req, res, next) => {
          const m = req.url?.match(/^\/notes\/([^/?#]+)\/(?:index\.html)?(?:[?#].*)?$/);
          if (!m) return next();
          const note = listNotes(root).find((n) => n.slug === decodeURIComponent(m[1]));
          if (!note) return next();
          const html = fs.readFileSync(path.join(root, 'public/notes', note.slug, 'index.html'), 'utf8');
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(inject(html, note.slug, note.meta));
        });
      },
      'astro:build:start': () => {
        listNotes(root);
      },
      // ビルド：public からそのまま dist に写された HTML に差し込む。
      'astro:build:done': ({ dir, logger }) => {
        const out = fileURLToPath(dir);
        for (const { slug, meta } of listNotes(root)) {
          const file = path.join(out, 'notes', slug, 'index.html');
          fs.writeFileSync(file, inject(fs.readFileSync(file, 'utf8'), slug, meta));
          logger.info(`HTML のノート：/notes/${slug}/`);
        }
      },
    },
  };
}
