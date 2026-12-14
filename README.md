# @kanmon-hq/portico-ui — Embeddable Web Components Console for Portico

**English** | [日本語](README.ja.md)

[![npm version](https://img.shields.io/npm/v/@kanmon-hq/portico-ui.svg)](https://www.npmjs.com/package/@kanmon-hq/portico-ui)
[![CI](https://github.com/kanmon-hq/portico-ui/actions/workflows/ci.yml/badge.svg)](https://github.com/kanmon-hq/portico-ui/actions/workflows/ci.yml)
[![License: MPL-2.0](https://img.shields.io/badge/License-MPL--2.0-blue.svg)](LICENSE)
[![Web Components](https://img.shields.io/badge/Web%20Components-Shadow%20DOM-06B6D4.svg)](https://developer.mozilla.org/en-US/docs/Web/API/Web_components)
[![TypeScript](https://img.shields.io/badge/TypeScript-ESM%20%2B%20UMD-3178C6.svg)](package.json)

**`@kanmon-hq/portico-ui`** is an **embeddable, framework-agnostic Web Components admin console** (`<portico-console>`) and TypeScript API client (`PorticoApiClient`) for the **[Portico](https://github.com/kanmon-hq/portico)** multi-tenant MCP Gateway.  
It drops directly into **React, Next.js, Vue 3, Angular, or Vanilla HTML** via Shadow DOM style isolation—eliminating separate dashboard servers, iframes, and host CSS conflicts.  
Ship a complete multi-tenant MCP server registry, unified tool catalog browser, and **per-user OAuth 3LO (OAuth 2.0 / MCP OAuth 2.1 Discovery Pattern B-1) & PAT connection UI** in a single ESM/UMD package.

---

## Quick Start (Under 2 Minutes)

### 1. Install

```bash
# From npm (Recommended)
npm install @kanmon-hq/portico-ui
# or: pnpm add @kanmon-hq/portico-ui / yarn add @kanmon-hq/portico-ui
```

Or from **GitHub Packages** (add `@kanmon-hq:registry=https://npm.pkg.github.com` to `.npmrc`):

```bash
npm install @kanmon-hq/portico-ui
```

### 2. Drop `<portico-console>` Into Any App

#### Vanilla HTML / CDN

```html
<!DOCTYPE html>
<html lang="en">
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

> **Vue 3 / Vite Tip**: Configure `compilerOptions.isCustomElement: (tag) => tag.startsWith('portico-')` in `@vitejs/plugin-vue` to silence custom element compiler warnings.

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

---

## Why `@kanmon-hq/portico-ui`? Comparison

| Dimension | **`@kanmon-hq/portico-ui`** | **Standalone MCP Dashboards** | **Custom-Built Admin UI** |
| :--- | :--- | :--- | :--- |
| **Embedding Model** | **Single Web Component** (`<portico-console>`) | Separate web app / iframe | Tied to host framework |
| **Framework Support** | **Any** (React, Next.js, Vue 3, Angular, Vanilla HTML) | Standalone SPA | Single framework |
| **CSS Isolation** | **Shadow DOM** (zero Tailwind/host CSS leakage) | Separate origin / iframe | Shared global CSS risk |
| **Per-User OAuth 3LO & PAT UI** | **Built-in** (Pattern B-1 OAuth 2.0 / MCP OAuth 2.1 Discovery + PAT modal) | Rarely supported | Custom build & maintenance |
| **TypeScript Client Included** | **Yes** (`PorticoApiClient` + domain interfaces) | No | Manual |
| **License** | **MPL-2.0** | Varies | Internal |

---

## When to Use `@kanmon-hq/portico-ui`

- **Embedding MCP server & OAuth management into a B2B SaaS portal or BFF**: Drop `<portico-console embedded>` directly inside your existing admin console or end-user integrations page without deploying a separate frontend server or iframe.
- **Zero-CSS-conflict micro-frontends**: Shadow DOM encapsulates all Tailwind CSS v4 styles (`data-portico-ui-tw-properties`) so host stylesheets (Bootstrap, MUI, Tailwind v3, etc.) never clash.
- **Per-user OAuth 3LO & PAT onboarding**: Pass `tenant-id` and `user-id` to display per-user connection badges (`User Auth`) and let end users connect, reconfigure, or disconnect personal PATs and OAuth 2.0 / MCP OAuth 2.1 servers directly via Pattern B-1.
- **Programmatic TypeScript integration**: Import `PorticoApiClient` directly to build custom server-registration, tool-sync, or OAuth callback flows while reusing strongly typed Portico models.

> [!WARNING]
> Do **not** ship production gateway secrets (`GATEWAY_SHARED_SECRET` / `admin-token`) directly to untrusted browsers. In production, mount `<portico-console>` behind an authenticated same-origin BFF / reverse proxy (`api-base-url="/api/portico"`) that injects `X-Gateway-Secret`, `X-Tenant-ID`, and `X-User-ID` server-side.

---

## Features & Exported APIs

### Built-In Console Capabilities

- **MCP Server Registry (`ServerListTab`)**: Search servers by name, URL, or tenant ID; filter by tenant; register external MCP servers (`none`, `bearer`, `api_key`, `oauth2`, `credential_scope: 'tenant' | 'user'`, classic OAuth 2.0 endpoints, or MCP OAuth 2.1 Discovery `.well-known` / DCR); delete servers; trigger manual tool catalog sync (`POST /v1/tools/sync`).
- **Per-User OAuth B-1 & PAT Modal (`UserAuthModal`)**: When `user-id` is provided, displays connection status badges for `credential_scope: "user"` servers and provides one-click Connect, Reconfigure, and Disconnect flows for both Pattern B-1 OAuth (`POST /oauth/authorize` → callback → `POST /oauth/exchange`, storing pending state in `localStorage['portico_oauth_pending']`) and manual PAT / API keys (`PUT /user-credentials`).
- **Unified Tool Catalog (`ToolCatalogTab`)**: Searchable card grid of aggregated tools showing namespaced tool names, descriptions, source server/app badges, and per-user auth status.
- **System Overview & Connection Settings Modal**: Architecture overview cards plus a runtime connection editor (`apiBaseUrl`, `apiPrefix`, `adminToken`) with `/livez` connectivity checks and `localStorage` persistence (`portico_ui_*`).

### Package Exports (`@kanmon-hq/portico-ui`)

- `registerPorticoUI(tagName?: string)` *(default export)* — Registers `<portico-console>` (auto-registered on module import).
- `PorticoConsoleElement` — Underlying `HTMLElement` Web Component class.
- `PorticoConsoleSFC` — Raw Vue 3 Single File Component.
- `PorticoApiClient` — Standalone TypeScript HTTP client wrapping `/livez`, `/servers*`, `/tools*`, `/user-credentials*`, and `/oauth/*`.
- **Exported TypeScript Types (`src/index.ts`)**: `McpServer`, `McpTool`, `TenantOption`, `RegisterServerInput` (`UserCredentialStatus` is also defined in `src/types/index.ts`).

---

## Configuration: Props, Dev Environment Variables & Resolution Order

### Component Attributes / Props (`<portico-console>`)

| Attribute | Property | Type | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `api-base-url` | `apiBaseUrl` | `string` | `""` | Portico API base URL (empty = same origin / reverse proxy) |
| `api-prefix` | `apiPrefix` | `string` | `"/v1"` | API path prefix |
| `admin-token` | `adminToken` | `string` | `""` | Token sent via `X-Admin-Secret` / `Authorization: Bearer` (dev only; use BFF in prod) |
| `tenant-id` | `tenantId` | `string` | `""` | Scope console operations to a fixed tenant ID |
| `user-id` | `userId` | `string` | `""` | End-user ID sent as `X-User-ID` for per-user OAuth / PAT management |
| `tenants-json` | `tenantsJson` | `string` \| `TenantOption[]` | `[]` | Selectable tenants (`[{ id, name }]`) for multi-tenant admin view |
| `embedded` | `embedded` | `boolean` | `false` | Hide outer header banner for embedded layouts |
| `title` | `title` | `string` | `"MCP Gateway 管理コンソール"` | Header banner title |

### Local Development Environment Variables (`index.html` Dev Host)

| Variable | Default | Required | Description |
| :--- | :--- | :---: | :--- |
| `VITE_PORTICO_API_BASE_URL` | `""` | No | Default Portico base URL for `index.html`. Leave empty in local dev to use Vite's proxy (`http://localhost:8001`). |
| `VITE_PORTICO_ADMIN_TOKEN` | `""` | No | Optional token injected into `<portico-console>` in local dev. |
| `VITE_PORTICO_TENANT_ID` | `"tenant_default"` | No | Initial tenant ID selected in the local dev host page. |
| `VITE_PORTICO_USER_ID` | `"dev_user_1"` | No | Initial user ID selected in the local dev host page. |

### Configuration Resolution Order

Connection settings resolve from highest to lowest precedence:

1. **Interactive Connection Modal Overrides** (`localStorage`: `portico_ui_api_base_url`, `portico_ui_api_prefix`, `portico_ui_admin_token`)
2. **Component Attributes / Props** (`api-base-url`, `api-prefix`, `admin-token`, `tenant-id`, `user-id`, `tenants-json`)
3. **Defaults** (`apiBaseUrl = ""`, `apiPrefix = "/v1"`, `adminToken = ""`, `tenantsJson = []`)

---

## Development

```bash
# Install dependencies
npm install

# Start Vite dev server on http://localhost:5173 (proxies /v1, /livez, /readyz -> http://localhost:8001)
npm run dev

# Type-check (vue-tsc) and build ESM + UMD + .d.ts library bundle into dist/
npm run build

# Preview production build
npm run preview
```

---

## Documentation & AI Agent References

- [AGENTS.md](AGENTS.md) — Concise technical reference for coding agents (exports, component props, `PorticoApiClient` methods, dev proxy, invariants)
- [llms.txt](llms.txt) — `llmstxt.org`-compliant project index for LLMs
- [Portico Backend Repository](https://github.com/kanmon-hq/portico) — Python (FastAPI + FastMCP 4) Multi-Tenant MCP Gateway
- [Security Policy](SECURITY.md)

---

## License

Licensed under the [Mozilla Public License 2.0 (MPL-2.0)](LICENSE).
