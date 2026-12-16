# study-note

`https://study-note.alphajinsei.com`

Claude と話しながら学んだことのノートを公開するサイトです。思いついた疑問を Claude に受けてもらい、説明を受けながら、テーマの全体像と自分の解釈をセットで育てた記録を、Markdown か HTML でまとめて置いています。

## ノートの置き方

ノートは Markdown でも HTML でも書けます。どちらも `/notes/<slug>/` で公開され、トップの一覧に新しい順で並びます。

### Markdown のノート

`src/content/notes/<slug>.md` を1つ置きます。サイト共通のレイアウトで表示されます。

```markdown
---
title: 表題
date: 2026-12-17
tags: [車, 暮らし]                 # 任意
description: 一覧に出す説明        # 任意。省くと本文の最初の段落から取る
dialogues:                         # 任意。もとになった会話（dia-logos の記事）
  - title: 記事の題
    url: https://dia-logos.alphajinsei.com/...
---

本文。数式は $...$ / $$...$$（KaTeX）。
```

### HTML のノート

独自のデザインや図を持つ1枚の HTML（claude.ai のアーティファクトなど）は、手を加えずにそのまま置きます。ファイルは2つです。

| ファイル | 中身 |
|---|---|
| `public/notes/<slug>/index.html` | 本体。そのまま配信する。画像などは同じフォルダに置いて相対パスで参照する |
| `src/content/html-notes/<slug>.json` | 一覧に出す情報。項目は Markdown の front matter と同じ（`description` は書く） |

ビルドのときに、本体には次の3つだけを差し込みます（[integrations/html-notes.mjs](integrations/html-notes.mjs)）。

- `<head>`：canonical と OGP
- 上端：サイト名と「ノートの一覧」へ戻る帯
- 下端：もとになった会話と、変更の履歴（GitHub）へのリンク

片方のファイルしかない場合は、ビルドが止まります。

## 手元での開発

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # dist/ に出力
npm run preview   # ビルド結果を確認
```

表示を確かめるためのダミーのノートは `src/content/notes/zz-sample-*.md` という名前にします。git には入りません。

## 公開

Cloudflare Pages と GitHub を連携しています（infra の方式⓪）。main に push すると、Cloudflare がビルドして公開します。手元から `wrangler` でデプロイすることはしません。

- ビルドコマンド：`npm run build`
- 出力先：`dist`
