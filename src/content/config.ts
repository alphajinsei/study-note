import { defineCollection, z } from 'astro:content';

// ノートの情報。Markdown のノートは front matter に、HTML のノートは横の JSON に書く（項目は同じ）。
const meta = z.object({
  // 表題。
  title: z.string(),
  // 公開した日（YYYY-MM-DD）。
  date: z.coerce.date(),
  // 書き直した日（任意）。
  updated: z.coerce.date().optional(),
  // タグ（任意）。
  tags: z.array(z.string()).default([]),
  // 一覧・SNS のカード・RSS に出す説明。Markdown では省くと本文の冒頭から取る。
  description: z.string().optional(),
  // このノートのもとになった会話（任意。dia-logos の記事）。ノートの末尾に出る。
  dialogues: z.array(z.object({ title: z.string(), url: z.string().url() })).default([]),
});

// Markdown のノート：src/content/notes/<slug>.md → /notes/<slug>/
const notes = defineCollection({ type: 'content', schema: meta });

// HTML のノート：src/content/html-notes/<slug>.json（情報）＋ public/notes/<slug>/index.html（本体）→ /notes/<slug>/
// HTML 本体はそのまま配信する。ビルドのときに、上に一覧へ戻る帯、下に会話と履歴へのリンクだけを差し込む（integrations/html-notes.mjs）。
const htmlNotes = defineCollection({ type: 'data', schema: meta });

export const collections = { notes, 'html-notes': htmlNotes };
