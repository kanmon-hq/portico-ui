# @kanmon-hq/portico-ui コントリビューションガイド

**`@kanmon-hq/portico-ui`** への貢献をご検討いただき、ありがとうございます！

> For the English version, see [CONTRIBUTING.md](CONTRIBUTING.md).

## ローカル開発環境のセットアップ

### 前提ツール

- **Node.js**: 22+
- **npm**: 10+

### セットアップ手順

```bash
git clone https://github.com/kanmon-hq/portico-ui.git
cd portico-ui
npm install
cp .env.example .env.local
npm run dev
```

## 開発コマンド

```bash
npm run dev       # Vite 開発サーバー起動 (/v1, /livez, /readyz を http://localhost:8001 へプロキシ)
npm test          # Vitest ユニットテスト実行
npm run build     # 型チェック (vue-tsc) & ESM + UMD + .d.ts ビルド
```

## 開発ガイドライン

- コミットメッセージは [Conventional Commits](https://www.conventionalcommits.org/) に準拠してください（`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`）。
- Shadow DOM のスタイル隔離を維持し、ホストアプリへグローバル CSS が漏洩しないようにしてください。
- 管理者トークンやゲートウェイシークレットをコード内にハードコードしないでください。
- Props や仕様を変更する場合は `README.md` と `README.ja.md` を同期更新してください。
- PR 作成前に `npm test` と `npm run build` が成功することを確認してください。
