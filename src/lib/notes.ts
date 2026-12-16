import { getCollection } from 'astro:content';
import { SITE } from './site';

// Markdown と HTML のノートを、一覧で同じに扱うための形。
export interface Note {
  slug: string;
  kind: 'md' | 'html';
  title: string;
  date: Date;
  updated?: Date;
  tags: string[];
  description: string;
  dialogues: { title: string; url: string }[];
  // GitHub の変更の履歴で見るファイル。
  source: string;
}

// Markdown の説明文：front matter の description、なければ本文の最初の段落から。
function describeBody(body: string, max = 120): string {
  const para = body
    .split(/\n\s*\n/)
    .map((s) => s.trim())
    .find((s) => s && !/^(#|```|\$\$|<|!\[|---|\||>)/.test(s));
  if (!para) return SITE.description;
  const text = para
    .replace(/^[-*+]\s+|^\d+\.\s+/gm, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`~]/g, '')
    .replace(/\s*\n\s*/g, ' ')
    .trim();
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

// 新しい順。
export async function getNotes(): Promise<Note[]> {
  const md = (await getCollection('notes')).map((e): Note => ({
    slug: e.slug,
    kind: 'md',
    ...e.data,
    description: e.data.description ?? describeBody(e.body),
    source: `src/content/notes/${e.id}`,
  }));
  const html = (await getCollection('html-notes')).map((e): Note => ({
    slug: e.id,
    kind: 'html',
    ...e.data,
    description: e.data.description ?? SITE.description,
    source: `public/notes/${e.id}/index.html`,
  }));
  return [...md, ...html].sort((a, b) => b.date.valueOf() - a.date.valueOf());
}

// 日付は日本時間で出す（front matter の日付は UTC の 0 時として読まれる）。
const parts = (d: Date) => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return { y: p.year as string, m: p.month as string, d: p.day as string };
};
export const ymd = (d: Date) => { const p = parts(d); return `${p.y}-${p.m}-${p.d}`; };
export const md = (d: Date) => { const p = parts(d); return `${p.m}.${p.d}`; };
export const year = (d: Date) => parts(d).y;

// 並びを保ったまま、キーごとにまとめる。
export function groupBy<T>(items: T[], key: (x: T) => string): [string, T[]][] {
  const map = new Map<string, T[]>();
  for (const x of items) {
    const k = key(x);
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(x);
  }
  return [...map.entries()];
}

// タグごとのノート数。多い順、同じなら最近使った順。
export function tagCounts(notes: Note[]): { tag: string; count: number }[] {
  const m = new Map<string, { count: number; last: number }>();
  for (const n of notes) {
    for (const t of n.tags) {
      const cur = m.get(t) ?? { count: 0, last: 0 };
      cur.count += 1;
      cur.last = Math.max(cur.last, n.date.valueOf());
      m.set(t, cur);
    }
  }
  return [...m.entries()]
    .sort((a, b) => b[1].count - a[1].count || b[1].last - a[1].last)
    .map(([tag, v]) => ({ tag, count: v.count }));
}

export const noteUrl = (n: Note) => `/notes/${n.slug}/`;
export const tagUrl = (tag: string) => `/tags/${encodeURIComponent(tag)}/`;
export const historyUrl = (n: Note) => `${SITE.repo}/commits/main/${n.source}`;
