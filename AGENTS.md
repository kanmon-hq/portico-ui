# AGENTS.md — `@kanmon-hq/portico-ui` Technical Reference

Concise architectural reference for coding agents working with or integrating **`@kanmon-hq/portico-ui`** (`https://github.com/kanmon-hq/portico-ui`).

## 1. System Overview

- **Purpose**: Embeddable, framework-agnostic Web Components admin console (`<portico-console>`) and TypeScript HTTP client (`PorticoApiClient`) for the **Portico** multi-tenant MCP Gateway.
- **Stack**: Vue 3 (`^3.5.47`), TypeScript (`~6.0.3`), Vite (`^8.4.2`), Tailwind CSS v4 (`@tailwindcss/vite` `^4.3.5`), `@lucide/vue` (`^1.91.0`), `@kanmon-hq/kanmon-ui` (`^0.2.0`), `vite-plugin-dts` (`^5.1.2`), `vue-tsc` (`^3.4.1`).
- **Distribution**: ESM (`./dist/portico-ui.js`), UMD (`./dist/portico-ui.umd.cjs`), TypeScript declarations (`./dist/index.d.ts`). Published to both npmjs.com and GitHub Packages (`https://npm.pkg.github.com`) under **MPL-2.0**.
- **Style Isolation**: Shadow DOM via `createKanmonElement(PorticoConsoleSFC, { defaultTagName: 'portico-console', styleAttr: 'data-portico-ui-tw-properties' })`.

## 2. Repository Layout

```text
src/
  index.ts                          # Library entrypoint: exports custom element, registerPorticoUI, SFC, client, types
  config.ts                         # window.__PORTICO_CONFIG__ & VITE_PORTICO_* runtime config resolver
  types/index.ts                    # Domain & API TypeScript interfaces (McpServer, McpTool, RegisterServerInput, UserCredentialStatus, TenantOption)
  api/client.ts                     # PorticoApiClient wrapping Portico servers, tools, user-credentials, and OAuth B-1 endpoints
  styles/main.css                   # @kanmon-hq/kanmon-ui/style.css + Tailwind CSS v4 bundled into Shadow DOM
  components/
    PorticoConsole.ce.vue           # Root custom element SFC (connection state, stats, add-server modal, user-auth modal, tab orchestration)
    ServerListTab.vue               # Searchable/filterable MCP server table, sync trigger, per-user connect/disconnect actions
    ToolCatalogTab.vue              # Searchable aggregated tool catalog cards with source & User Auth badges
    UserAuthModal.vue               # Per-user Pattern B-1 OAuth (authorize/exchange) and PAT / API key credential modal
index.html                          # Local dev host page with tenant/user selectors and Pattern B-1 OAuth callback handler
vite.config.ts                      # createKanmonWebComponentConfig library build & dev proxy (port 5173 -> http://localhost:8001)
```

## 3. Public Exports (`src/index.ts`)

- `registerPorticoUI` *(default export)*: Registers `<portico-console>` custom element.
- `PorticoConsoleElement`: Custom element class.
- `PorticoConsoleSFC`: Vue 3 SFC for direct Vue usage.
- `PorticoApiClient`: Standalone HTTP client class.
- Exported types: `McpServer`, `McpTool`, `TenantOption`, `RegisterServerInput` (`UserCredentialStatus` is defined in `src/types/index.ts`).

## 4. Custom Element Props & Config Resolution

### `<portico-console>` Attributes / Properties

| Attribute | Prop | Type | Default |
| :--- | :--- | :--- | :--- |
| `api-base-url` | `apiBaseUrl` | `string` | `""` |
| `api-prefix` | `apiPrefix` | `string` | `"/v1"` |
| `admin-token` | `adminToken` | `string` | `""` |
| `tenant-id` | `tenantId` | `string` | `""` |
| `user-id` | `userId` | `string` | `""` |
| `tenants-json` | `tenantsJson` | `string \| TenantOption[]` | `[]` |
| `embedded` | `embedded` | `boolean` | `false` |
| `title` | `title` | `string` | `"MCP Gateway 管理コンソール"` |

### Resolution Precedence (Highest → Lowest)

1. `localStorage` overrides saved via the connection modal (`portico_ui_api_base_url`, `portico_ui_api_prefix`, `portico_ui_admin_token`).
2. Component attributes / props (`api-base-url`, `api-prefix`, `admin-token`, `tenant-id`, `user-id`, `tenants-json`).
3. `window.__PORTICO_CONFIG__` or Vite env vars (`VITE_PORTICO_API_BASE_URL`, `VITE_PORTICO_API_PREFIX`, `VITE_PORTICO_ADMIN_TOKEN`, `VITE_PORTICO_TENANT_ID`, `VITE_PORTICO_USER_ID`).
4. Defaults (`""`, `"/v1"`, `""`, `[]`).

- **OAuth Callback Handoff**: `PorticoConsole.ce.vue` writes pending Pattern B-1 OAuth metadata to `localStorage['portico_oauth_pending']` (`{ serverId, serverName, tenantId, userId, state, redirectUri }`). The local dev host `index.html` consumes `?code=...&state=...` and calls `POST /v1/servers/{serverId}/oauth/exchange`.
- **Dev Host Env Vars (`index.html`)**: `VITE_PORTICO_API_BASE_URL`, `VITE_PORTICO_ADMIN_TOKEN`, `VITE_PORTICO_TENANT_ID` (default `tenant_default`), `VITE_PORTICO_USER_ID` (default `dev_user_1`).

## 5. `PorticoApiClient` Endpoints (`src/api/client.ts`)

Constructed with `new PorticoApiClient({ baseUrl?, apiPrefix?, adminToken?, userId? })` (`adminHeaderName: 'X-Admin-Secret'`, default `apiPrefix: '/v1'`, optional `X-User-ID` default header).

- `checkHealth()` → `GET /livez`
- `fetchServers(options?)` / `fetchServersPage(options?)` / `fetchAllServers(tenantIds?)` → `GET {apiPrefix}/admin/servers`
- `fetchTenants()` → `GET {apiPrefix}/admin/tenants`
- `fetchTools(tenantId?, userId?)` / `fetchAllTools(tenantIds?)` → `GET {apiPrefix}/admin/tools`
- `registerServer(tenantId, payload)` → `POST {apiPrefix}/admin/servers`
- `updateServer(tenantId, serverId, payload)` → `PATCH {apiPrefix}/admin/servers/{tenantId}/{serverId}`
- `deleteServer(tenantId, serverId)` → `DELETE {apiPrefix}/admin/servers/{tenantId}/{serverId}`
- `syncTools(tenantId?)` → `POST {apiPrefix}/admin/tools/sync`
- `deleteTenant(tenantId)` → `DELETE {apiPrefix}/admin/tenants/{tenantId}`
- `deleteUserCredentials(tenantId, userId)` → `DELETE {apiPrefix}/admin/tenants/{tenantId}/users/{userId}`
- `getUserCredentialStatus(tenantId, serverId, userId?)` → `GET {apiPrefix}/servers/{serverId}/user-credentials/status`
- `upsertUserCredential(tenantId, serverId, payload, userId?)` → `PUT {apiPrefix}/servers/{serverId}/user-credentials`
- `deleteUserCredential(tenantId, serverId, userId?)` → `DELETE {apiPrefix}/servers/{serverId}/user-credentials`
- `startOAuthAuthorize(tenantId, serverId, redirectUri, scopes?, userId?)` → `POST {apiPrefix}/servers/{serverId}/oauth/authorize`
- `exchangeOAuthCode(tenantId, serverId, code, state, redirectUri?, userId?)` → `POST {apiPrefix}/servers/{serverId}/oauth/exchange`

## 6. Build, Dev Proxy & Invariants

- **Dev server**: `npm run dev` runs Vite on `:5173` and proxies `/v1`, `/livez`, `/readyz` to `http://localhost:8001`.
- **Unit tests**: `npm test` runs `vitest run` (`src/api/client.test.ts`).
- **Build & type-check**: `npm run build` executes `vue-tsc --noEmit && vite build`.
- **Publishing invariant**: Keep package scope `@kanmon-hq/portico-ui`, `repository.url`, and `publishConfig.registry` (`https://npm.pkg.github.com`) intact in `package.json`.
- **Secret handling invariant**: Never hardcode production gateway/admin secrets in source files; use `.env` for local development or server-side BFF header injection in production.
