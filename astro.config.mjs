import { defineConfig } from 'astro/config';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import htmlNotes from './integrations/html-notes.mjs';

export default defineConfig({
  site: 'https://study-note.alphajinsei.com',
  // HTML のノート（public/notes/<slug>/index.html）に、一覧へ戻る帯と末尾の情報を差し込む。
  integrations: [htmlNotes()],
  markdown: {
    smartypants: false,
    // 数式を書いたときだけ KaTeX で描画する（$...$、$$...$$）。
    remarkPlugins: [remarkMath],
    rehypePlugins: [rehypeKatex],
    shikiConfig: { theme: 'github-light' },
  },
});
