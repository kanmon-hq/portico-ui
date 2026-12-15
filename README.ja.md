# @kanmon-hq/portico-ui — Portico 向け組み込み型 Web Components 管理コンソール

[English](README.md) | **日本語**

[![npm version](https://img.shields.io/npm/v/@kanmon-hq/portico-ui.svg)](https://www.npmjs.com/package/@kanmon-hq/portico-ui)
[![CI](https://github.com/kanmon-hq/portico-ui/actions/workflows/ci.yml/badge.svg)](https://github.com/kanmon-hq/portico-ui/actions/workflows/ci.yml)
[![License: MPL-2.0](https://img.shields.io/badge/License-MPL--2.0-blue.svg)](LICENSE)
[![Web Components](https://img.shields.io/badge/Web%20Components-Shadow%20DOM-06B6D4.svg)](https://developer.mozilla.org/en-US/docs/Web/API/Web_components)
[![TypeScript](https://img.shields.io/badge/TypeScript-ESM%20%2B%20UMD-3178C6.svg)](package.json)

**`@kanmon-hq/portico-ui`** は、マルチテナント MCP Gateway **[Portico](https://github.com/kanmon-hq/portico)** 向けの **組み込み型・フレームワーク非依存 Web Components 管理コンソール**（`<portico-console>`）および TypeScript API クライアント（`PorticoApiClient`）です。  
Shadow DOM によるスタイル完全隔離により、**React / Next.js / Vue 3 / Angular / Vanilla HTML** のいずれにも単一タグで組み込め、外部 MCP サーバー管理、統合ツールカタログ、**ユーザー別 OAuth 3LO（Pattern B-1 / MCP OAuth 2.1 Discovery）& PAT 連携 UI** を提供します。

---

## クイックスタート

### 1. インストール

```bash
# npm からインストール (推奨)
npm install @kanmon-hq/portico-ui
# または: pnpm add @kanmon-hq/portico-ui / yarn add @kanmon-hq/portico-ui
```

**GitHub Packages** からインストールする場合は、プロジェクト直下の `.npmrc` に `@kanmon-hq:registry=https://npm.pkg.github.com` を追加してください。

### 2. `<portico-console>` を埋め込む

#### Vanilla HTML / CDN

```html
<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <script type="module" src="https://unpkg.com/@kanmon-hq/portico-ui/dist/portico-ui.js"></script>
</head>
<body class="bg-slate-950 p-8">
  <portico-console
    api-base-url="http://localhost:8001"
    tenant-id="tenant_acme"
    user-id="user_alice"
    tenants-json='[{"id":"tenant_acme","name":"Acme Corp"},{"id":"tenant_demo","name":"Demo Tenant"}]'
  ></portico-console>
</body>
</html>
```

#### Vue 3

```vue
<script setup lang="ts">
import '@kanmon-hq/portico-ui'

const tenants = [
  { id: 'tenant_acme', name: 'Acme Corp' },
  { id: 'tenant_demo', name: 'Demo Tenant' }
]
</script>

<template>
  <portico-console
    api-base-url="/api/portico"
    tenant-id="tenant_acme"
    user-id="user_alice"
    :tenants-json="tenants"
  />
</template>
```

> **Vue 3 / Vite 補足**: `@vitejs/plugin-vue` で `compilerOptions.isCustomElement: (tag) => tag.startsWith('portico-')` を設定するとカスタム要素の警告を抑制できます。

#### React / Next.js

```tsx
import { useEffect } from 'react'

export function PorticoAdminPage() {
  useEffect(() => {
    import('@kanmon-hq/portico-ui')
  }, [])

  const tenants = [
    { id: 'tenant_acme', name: 'Acme Corp' },
    { id: 'tenant_demo', name: 'Demo Tenant' }
  ]

  return (
    // @ts-ignore custom element
    <portico-console
      api-base-url={process.env.NEXT_PUBLIC_PORTICO_API_URL ?? ''}
      tenant-id="tenant_acme"
      user-id="user_alice"
      tenants-json={JSON.stringify(tenants)}
    />
  )
}
```

> [!WARNING]
> 本番環境のブラウザへ `GATEWAY_SHARED_SECRET` や `ADMIN_API_KEY`（`admin-token`）を直接埋め込まないでください。本番運用では認証済み BFF / リバースプロキシ（例: `api-base-url="/api/portico"`）経由でサーバー側から `Authorization` / `X-Admin-Secret` / `X-Gateway-Secret` / `X-Tenant-ID` / `X-User-ID` を注入する構成を推奨します。

---

## 主な機能とエクスポート API

### コンソール機能

- **MCP サーバー管理 (`ServerListTab`)**: サーバー検索・テナント絞り込み（`GET /v1/admin/tenants` 自動取得対応）、外部 MCP サーバー登録（`POST /v1/admin/servers`）・削除（`DELETE /v1/admin/servers/{tenant_id}/{server_id}`）、手動ツールカタログ同期（`POST /v1/admin/tools/sync`）。
- **ユーザー別 OAuth B-1 & PAT 連携 (`UserAuthModal`)**: `user-id` 指定時、`credential_scope: "user"` サーバーの連携ステータスを表示し、Pattern B-1 OAuth（`POST /oauth/authorize` → コールバック → `POST /oauth/exchange`）および手動 PAT / API キー（`PUT /user-credentials`）の登録・再設定・解除を提供。
- **統合ツールカタログ (`ToolCatalogTab`)**: 名前空間付きツール一覧、説明、提供元サーバー、ユーザー認証ステータスをカード形式で検索・閲覧。
- **接続設定モーダル**: `apiBaseUrl` / `apiPrefix` / `adminToken` のランタイム変更、`/livez` 疎通チェック、`localStorage`（`portico_ui_*`）永続化。

### パッケージエクスポート (`@kanmon-hq/portico-ui`)

- `registerPorticoUI(tagName?: string)` *(default export)* — `<portico-console>` を登録（モジュールインポート時に自動登録）。
- `PorticoConsoleElement` — Web Component クラス本体。
- `PorticoConsoleSFC` — 生の Vue 3 SFC。
- `PorticoApiClient` — `/livez`, `/v1/admin/*`, `/v1/servers*`, `/v1/tools*`, `/user-credentials*`, `/oauth/*` をラップする TypeScript HTTP クライアント。
- `resolvePorticoConfig` — `localStorage` / Props / `window.__PORTICO_CONFIG__` / Vite 環境変数の優先順位解決ヘルパー。

---

## 設定: Props・環境変数・優先順位

### コンポーネント属性 / Props (`<portico-console>`)

| 属性 | プロパティ | 型 | デフォルト | 説明 |
| :--- | :--- | :--- | :--- | :--- |
| `api-base-url` | `apiBaseUrl` | `string` | `""` | Portico API ベース URL（空文字 = 同一オリジン / リバースプロキシ） |
| `api-prefix` | `apiPrefix` | `string` | `"/v1"` | API パスプレフィックス |
| `admin-token` | `adminToken` | `string` | `""` | `X-Admin-Secret` / `Authorization: Bearer` で送信する管理者トークン（開発用） |
| `tenant-id` | `tenantId` | `string` | `""` | コンソール操作を特定テナント ID に固定 |
| `user-id` | `userId` | `string` | `""` | `X-User-ID` として送信するエンドユーザー ID（OAuth / PAT 管理用） |
| `tenants-json` | `tenantsJson` | `string` \| `TenantOption[]` | `[]` | 選択可能なテナント一覧（`[{ id, name }]`） |
| `embedded` | `embedded` | `boolean` | `false` | 埋め込み表示時に外枠ヘッダーバナーを非表示 |
| `title` | `title` | `string` | `"MCP Gateway 管理コンソール"` | ヘッダーバナーのタイトル |

### ローカル開発用環境変数 (`.env.example`)

| 変数名 | デフォルト | 説明 |
| :--- | :--- | :--- |
| `VITE_PORTICO_API_BASE_URL` | `""` | ローカル開発時は空のままにすると Vite プロキシ（`http://localhost:8001`）を使用 |
| `VITE_PORTICO_API_PREFIX` | `"/v1"` | API パスプレフィックス |
| `VITE_PORTICO_ADMIN_TOKEN` | `""` | ローカル開発用の管理者 API キー（`ADMIN_API_KEY`） |
| `VITE_PORTICO_TENANT_ID` | `"tenant_default"` | 開発ホスト画面の初期テナント ID |
| `VITE_PORTICO_USER_ID` | `"dev_user_1"` | 開発ホスト画面の初期ユーザー ID |

### 設定の解決優先順位

1. **接続設定モーダルによる上書き** (`localStorage`: `portico_ui_api_base_url`, `portico_ui_api_prefix`, `portico_ui_admin_token`)
2. **コンポーネント属性 / Props** (`api-base-url`, `api-prefix`, `admin-token`, `tenant-id`, `user-id`, `tenants-json`)
3. **ランタイムグローバル設定** (`window.__PORTICO_CONFIG__`)
4. **ビルド時環境変数** (`VITE_PORTICO_*`)
5. **デフォルト値** (`apiBaseUrl = ""`, `apiPrefix = "/v1"`, `adminToken = ""`)

---

## 開発コマンド

```bash
# 依存関係インストール
npm install

# ローカル開発サーバー起動 (http://localhost:5173 -> /v1, /livez, /readyz を :8001 へプロキシ)
npm run dev

# ユニットテスト実行 (Vitest)
npm test

# 型チェック (vue-tsc) & ライブラリビルド (ESM + UMD + .d.ts)
npm run build
```

---

## ドキュメント & 関連リポジトリ

- [AGENTS.md](AGENTS.md) — コーディングエージェント向け技術リファレンス
- [llms.txt](llms.txt) — LLM 向けプロジェクトインデックス
- [CONTRIBUTING.md](CONTRIBUTING.md) / [CONTRIBUTING.ja.md](CONTRIBUTING.ja.md) — コントリビューションガイド
- [Portico 本体リポジトリ](https://github.com/kanmon-hq/portico) — Python (FastAPI + FastMCP 4) マルチテナント MCP Gateway
- [SECURITY.md](SECURITY.md) — セキュリティポリシー

---

## ライセンス

[Mozilla Public License 2.0 (MPL-2.0)](LICENSE)
