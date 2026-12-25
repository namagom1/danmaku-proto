---
description: danmaku-proto における用語集（glossary.html / src/data/glossaryData.js）の自動更新ルール
---

# danmaku-proto 開発ルール：用語集の自動更新

このプロジェクト（`danmaku-proto`）に新しいゲーム要素（新しい武器、ダメージタイプ、状態異常、能力値、チャージ、キーストーン、戦闘システム、計算ルール、リソースなど）を追加したり、既存要素の仕様を変更したりした場合は、**ユーザーから毎回明示的に指示されなくても、必ず `src/data/glossaryData.js` の用語集データにも新しく記載・更新すること。**

- 用語集ページ：`glossary.html`
- 用語集データ：`src/data/glossaryData.js`
- 武器カタログやキーストーン一覧は `glossary.html` がゲームデータから自動同期表示するが、新システム・新用語・仕様変更の解説は必ず `src/data/glossaryData.js` の `GLOSSARY_ENTRIES` に追記・反映する。
