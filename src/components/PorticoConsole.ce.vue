<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { Cpu, Globe, Layers, Network, Plus, Server, ShieldCheck, Sliders } from '@lucide/vue'
import {
  KanmonButton,
  KanmonConsoleShell,
  KanmonFeatureGrid,
  KanmonFormModal,
  parseTenantsJson,
  useKanmonAction,
  useKanmonAlert,
  useKanmonConnection,
  writeKanmonStorage
} from '@kanmon-hq/kanmon-ui'
import type {
  KanmonConnectionField,
  KanmonFeatureItem,
  KanmonFormFieldSchema,
  KanmonStatItem
} from '@kanmon-hq/kanmon-ui'
import { PorticoApiClient } from '../api/client'
import { getDefaultAdminToken, getDefaultApiBaseUrl, getDefaultApiPrefix } from '../config'
import type { AdminTenantSummary, McpServer, McpTool, RegisterServerInput, TenantOption } from '../types'
import ServerListTab from './ServerListTab.vue'
import ToolCatalogTab from './ToolCatalogTab.vue'
import UserAuthModal from './UserAuthModal.vue'

const props = withDefaults(
  defineProps<{
    apiBaseUrl?: string
    apiPrefix?: string
    adminToken?: string
    tenantId?: string
    userId?: string
    tenantsJson?: string | TenantOption[]
    embedded?: boolean
    title?: string
  }>(),
  {
    apiBaseUrl: '',
    apiPrefix: '/v1',
    adminToken: '',
    tenantId: '',
    userId: '',
    tenantsJson: () => [],
    embedded: false,
    title: 'MCP Gateway 管理コンソール'
  }
)

const alert = useKanmonAlert()
const action = useKanmonAction(alert)
const client = new PorticoApiClient({ userId: props.userId })

const connection = useKanmonConnection({
  storagePrefix: 'portico_ui_',
  fields: {
    apiBaseUrl: { storageKey: 'api_base_url', prop: () => props.apiBaseUrl, defaultValue: getDefaultApiBaseUrl() },
    apiPrefix: { storageKey: 'api_prefix', prop: () => props.apiPrefix, defaultValue: getDefaultApiPrefix() },
    adminToken: { storageKey: 'admin_token', prop: () => props.adminToken, defaultValue: getDefaultAdminToken() }
  },
  async onApply(vals) {
    client.setBaseUrl(vals.apiBaseUrl)
    client.setApiPrefix(vals.apiPrefix || '/v1')
    client.setAdminToken(vals.adminToken || undefined)
    await refreshData()
  },
  async onTest(vals) {
    const temp = new PorticoApiClient({
      baseUrl: vals.apiBaseUrl,
      apiPrefix: vals.apiPrefix || '/v1',
      adminToken: vals.adminToken || undefined
    })
    const health = await temp.checkHealth()
    return { ok: true, message: `接続成功 (Status: ${health.status})` }
  }
})

client.setBaseUrl(connection.values.apiBaseUrl)
client.setApiPrefix(connection.values.apiPrefix || '/v1')
client.setAdminToken(connection.values.adminToken || undefined)

watch(() => props.userId, (uid) => {
  client.setUserId(uid || '')
  refreshData()
})

watch(() => props.tenantId, () => {
  selectedTenantFilter.value = 'all'
  refreshData()
})

const connectionFields: KanmonConnectionField[] = [
  {
    key: 'apiBaseUrl',
    label: 'API Base URL',
    placeholder: '例: http://localhost:8001 (空で同一オリジン)',
    description: '空文字の場合は同一オリジン / リバースプロキシ経由で接続します。'
  },
  {
    key: 'apiPrefix',
    label: 'API Prefix',
    placeholder: '/v1'
  },
  {
    key: 'adminToken',
    label: '管理者 API キー (ADMIN_API_KEY)',
    type: 'password',
    placeholder: 'Bearer / X-Admin-Secret トークン'
  }
]

const parsedTenants = computed<TenantOption[]>(() => parseTenantsJson(props.tenantsJson))
const discoveredTenants = ref<AdminTenantSummary[]>([])
const availableTenants = computed<TenantOption[]>(() => {
  const byId = new Map<string, TenantOption>()
  for (const t of parsedTenants.value) {
    byId.set(t.id, t)
  }
  for (const dt of discoveredTenants.value) {
    if (!byId.has(dt.tenant_id)) {
      byId.set(dt.tenant_id, { id: dt.tenant_id, name: dt.tenant_id })
    }
  }
  return Array.from(byId.values())
})

const servers = ref<McpServer[]>([])
const tools = ref<McpTool[]>([])
const activeTab = ref('servers')
const selectedTenantFilter = ref('all')

const showAddModal = ref(false)
const addServerError = ref<string | null>(null)
const addServerForm = ref<Record<string, any>>({})

function openAddModal() {
  addServerError.value = null
  addServerForm.value = {
    name: '',
    url: '',
    tenantId: props.tenantId || parsedTenants.value[0]?.id || 'tenant_default',
    auth_type: 'none',
    credential_scope: 'tenant',
    auth_token: '',
    auth_header_name: '',
    oauth_authorize_url: '',
    oauth_token_url: '',
    oauth_client_id: '',
    oauth_client_secret: '',
    oauth_discovery: false
  }
  showAddModal.value = true
}

const addServerFields = computed<KanmonFormFieldSchema[]>(() => [
  { key: 'name', label: 'サーバー名', required: true, placeholder: '例: Notion MCP' },
  { key: 'url', label: 'エンドポイント URL', required: true, placeholder: 'https://mcp.notion.com/mcp' },
  {
    key: 'tenantId',
    label: '所属テナント',
    type: 'select',
    half: true,
    options: [
      { value: 'tenant_default', label: 'デフォルト (tenant_default)' },
      ...availableTenants.value.filter((t) => t.id !== 'tenant_default').map((t) => ({ value: t.id, label: t.name }))
    ]
  },
  {
    key: 'auth_type',
    label: '認証タイプ',
    type: 'select',
    half: true,
    options: [
      { value: 'none', label: '認証なし (None)' },
      { value: 'bearer', label: 'Bearer トークン / PAT' },
      { value: 'api_key', label: 'API キー (カスタムヘッダー)' },
      { value: 'oauth2', label: 'OAuth 2.0 / MCP OAuth 2.1' }
    ]
  },
  {
    key: 'credential_scope',
    label: '資格情報スコープ',
    type: 'select',
    options: [
      { value: 'tenant', label: 'テナント共有 (全ユーザー共通トークン)' },
      { value: 'user', label: 'ユーザー個別連携 (個人データ連携 / OAuth・PAT)' }
    ]
  },
  {
    key: 'oauth_discovery',
    label: 'MCP OAuth 2.1 自動検出 (.well-known / DCR) を使用',
    type: 'checkbox',
    checkboxCard: true,
    visible: (v) => v.auth_type === 'oauth2'
  },
  {
    key: 'oauth_authorize_url',
    label: 'Authorize URL',
    placeholder: '例: https://accounts.google.com/o/oauth2/v2/auth',
    visible: (v) => v.auth_type === 'oauth2' && !v.oauth_discovery
  },
  {
    key: 'oauth_token_url',
    label: 'Token URL',
    placeholder: '例: https://oauth2.googleapis.com/token',
    visible: (v) => v.auth_type === 'oauth2' && !v.oauth_discovery
  },
  {
    key: 'oauth_client_id',
    label: 'Client ID',
    half: true,
    placeholder: 'Client ID',
    visible: (v) => v.auth_type === 'oauth2'
  },
  {
    key: 'oauth_client_secret',
    label: 'Client Secret',
    type: 'password',
    half: true,
    placeholder: 'Client Secret',
    visible: (v) => v.auth_type === 'oauth2'
  },
  {
    key: 'auth_header_name',
    label: '認証ヘッダー名',
    placeholder: 'X-API-Key',
    visible: (v) => v.auth_type === 'api_key' && v.credential_scope !== 'user'
  },
  {
    key: 'auth_token',
    label: '認証トークン / シークレット',
    type: 'password',
    placeholder: 'secret-token-value',
    visible: (v) => v.auth_type !== 'none' && v.auth_type !== 'oauth2' && v.credential_scope !== 'user'
  }
])

const consoleStats = computed<KanmonStatItem[]>(() => [
  { label: '登録済み MCP サーバー', value: servers.value.length, unit: 'Servers', description: 'SaaS コネクタ & FastMCP', accent: 'purple', icon: Server },
  { label: '公開ツール数 (カタログ)', value: tools.value.length, unit: 'Tools', description: 'Gateway 統合ツールマニフェスト', accent: 'emerald', icon: Cpu },
  { label: 'FastMCP 内包ツール', value: builtinToolsCount.value, unit: 'Tools', description: '社内標準 SaaS 連携', accent: 'cyan', icon: Layers },
  { label: 'Gateway エンドポイント', value: '/v1/sse', description: 'SSE ストリーミング対応', accent: 'indigo', icon: Globe }
])

const showUserAuthModal = ref(false)
const userAuthTargetServer = ref<McpServer | null>(null)
const oauthAuthorizeUrl = ref('')
const oauthState = ref('')

const builtinToolsCount = computed(() => tools.value.filter((t) => t.is_builtin).length)
const consoleTabs = computed(() => [
  { id: 'servers', label: 'MCP サーバー一覧', icon: Server, badge: servers.value.length },
  { id: 'tools', label: 'ツールカタログ', icon: Cpu, badge: tools.value.length },
  { id: 'system', label: 'システム構成', icon: Sliders }
])

const systemFeatures: KanmonFeatureItem[] = [
  {
    title: 'FastMCP Gateway Hub',
    description: '社内SaaS・外部FastMCPツールへのルーティング、動的マニフェスト集約、リバースプロキシ連携を一元化します。',
    icon: Network,
    accent: 'purple'
  },
  {
    title: 'セキュア認証 & 個人データ分離',
    description: 'テナント共有トークンとユーザー個別資格情報 (OAuth 2.1 Discovery / PAT) を封筒暗号化で厳密分離し、最小権限でツール実行を制御します。',
    icon: ShieldCheck,
    accent: 'indigo'
  },
  {
    title: 'Streamable HTTP / SSE',
    description: 'Streamable HTTP および Server-Sent Events を介した双方向 MCP プロトコル通信に対応し、二段キャッシュで高速に応答します。',
    icon: Layers,
    accent: 'cyan'
  }
]

async function refreshData() {
  alert.clear()
  await action.run(
    async () => {
      if (props.tenantId) {
        const [fetchedServers, fetchedTools] = await Promise.all([
          client.fetchServers(props.tenantId),
          client.fetchTools(props.tenantId)
        ])
        servers.value = fetchedServers
        tools.value = fetchedTools
      } else {
        const [fetchedServers, fetchedTools, fetchedTenants] = await Promise.all([
          client.fetchAllServers(),
          client.fetchAllTools(),
          client.fetchTenants().catch(() => [] as AdminTenantSummary[])
        ])
        servers.value = fetchedServers
        tools.value = fetchedTools
        discoveredTenants.value = fetchedTenants
      }
    },
    { errorPrefix: 'データ取得に失敗しました', retryable: true }
  )
}

async function handleAddServer() {
  const f = addServerForm.value
  if (!String(f.name || '').trim() || !String(f.url || '').trim()) {
    addServerError.value = 'サーバー名と URL は必須です。'
    return
  }
  addServerError.value = null
  const { tenantId, ...rest } = f
  const data: RegisterServerInput = { ...(rest as RegisterServerInput), custom_headers: {}, scopes: ['crm:read', 'crm:write'] }
  await action.run(() => client.registerServer(tenantId || 'tenant_default', data), {
    successMessage: `MCP サーバー「${data.name}」を登録しました。`,
    errorPrefix: 'サーバー登録に失敗しました',
    onSuccess: async () => {
      showAddModal.value = false
      await refreshData()
    }
  })
}

async function handleDeleteServer(server: McpServer) {
  await action.run(
    () => client.deleteServer(server.tenant_id || props.tenantId || 'tenant_default', server.id),
    {
      confirmMessage: `MCP サーバー「${server.name}」を削除しますか？`,
      successMessage: `MCP サーバー「${server.name}」を削除しました。`,
      errorPrefix: '削除に失敗しました',
      onSuccess: () => refreshData()
    }
  )
}

async function handleSyncTools() {
  const targetTenantId =
    selectedTenantFilter.value && selectedTenantFilter.value !== 'all' && selectedTenantFilter.value !== 'builtin'
      ? selectedTenantFilter.value
      : props.tenantId || undefined

  await action.run(() => client.syncTools(targetTenantId), {
    successMessage: 'ツールカタログの同期を完了しました。',
    errorPrefix: '同期に失敗しました',
    onSuccess: () => refreshData()
  })
}

function openUserAuthModal(server: McpServer) {
  userAuthTargetServer.value = server
  oauthAuthorizeUrl.value = ''
  oauthState.value = ''
  showUserAuthModal.value = true
}

async function handleSavePat({ token, headerName }: { token: string; headerName?: string }) {
  const srv = userAuthTargetServer.value
  if (!srv || !props.userId) return
  if (!token) {
    alert.error('トークン / API キーを入力してください。')
    return
  }
  const targetTenantId = srv.tenant_id || props.tenantId || 'tenant_default'
  await action.run(
    () => client.upsertUserCredential(targetTenantId, srv.id, { auth_token: token, auth_header_name: headerName }, props.userId),
    {
      successMessage: `ユーザー「${props.userId}」の資格情報を「${srv.name}」へ連携しました。`,
      errorPrefix: 'ユーザー連携に失敗しました',
      onSuccess: async () => {
        showUserAuthModal.value = false
        await refreshData()
      }
    }
  )
}

async function handleStartOAuth(redirectUri: string) {
  const srv = userAuthTargetServer.value
  if (!srv || !props.userId) return
  const targetTenantId = srv.tenant_id || props.tenantId || 'tenant_default'
  await action.run(
    async () => {
      const res = await client.startOAuthAuthorize(targetTenantId, srv.id, redirectUri, [], props.userId)
      oauthAuthorizeUrl.value = res.authorize_url
      oauthState.value = res.state
      writeKanmonStorage(
        'portico_oauth_pending',
        JSON.stringify({ serverId: srv.id, serverName: srv.name, tenantId: targetTenantId, userId: props.userId, state: res.state, redirectUri })
      )
    },
    {
      successMessage: 'OAuth 認可 URL を発行しました。リンクを開いて許可すると自動で連携完了します。',
      errorPrefix: 'OAuth 開始に失敗しました'
    }
  )
}

async function handleExchangeOAuth({ code, state, redirectUri }: { code: string; state: string; redirectUri: string }) {
  const srv = userAuthTargetServer.value
  if (!srv || !props.userId) return
  if (!code || !state) {
    alert.error('認可コード (code) と state が必要です。')
    return
  }
  const targetTenantId = srv.tenant_id || props.tenantId || 'tenant_default'
  await action.run(
    () => client.exchangeOAuthCode(targetTenantId, srv.id, code, state, redirectUri, props.userId),
    {
      successMessage: `ユーザー「${props.userId}」の OAuth 連携が完了しました。`,
      errorPrefix: 'OAuth トークン交換に失敗しました',
      onSuccess: async () => {
        showUserAuthModal.value = false
        await refreshData()
      }
    }
  )
}

async function handleDisconnectUserAuth(server: McpServer) {
  if (!props.userId) return
  await action.run(
    () => client.deleteUserCredential(server.tenant_id || props.tenantId || 'tenant_default', server.id, props.userId),
    {
      confirmMessage: `ユーザー「${props.userId}」の「${server.name}」連携を解除しますか？`,
      successMessage: `「${server.name}」のユーザー連携を解除しました。`,
      errorPrefix: '連携解除に失敗しました',
      onSuccess: () => refreshData()
    }
  )
}

onMounted(refreshData)
</script>

<template>
  <KanmonConsoleShell
    v-model:active-tab="activeTab"
    :title="title"
    subtitle="社内 SaaS / 外部 FastMCP サーバー連携・ツールカタログの統合管理"
    badge="Fast MCP Hub"
    accent="purple"
    :embedded="embedded"
    :loading="action.isLoading.value"
    :tabs="consoleTabs"
    :stats="consoleStats"
    :alert="alert.alert.value"
    :connection="connection"
    :connection-fields="connectionFields"
    connection-title="Portico 接続先設定"
    connection-subtitle="API Base URL・Prefix・管理者トークンを設定します"
    @refresh="refreshData"
    @dismiss-alert="alert.clear"
    @retry-alert="refreshData"
    @connection-saved="alert.success('接続先設定を更新しました。')"
    @connection-reset="alert.success('接続先設定をデフォルトに戻しました。')"
  >
    <template #icon><Network class="w-6 h-6" /></template>

    <template #header-actions>
      <KanmonButton variant="primary" @click="openAddModal">
        <Plus class="w-4 h-4" />
        <span>MCP サーバー追加</span>
      </KanmonButton>
    </template>

    <ServerListTab
      v-if="activeTab === 'servers'"
      v-model:selected-tenant-filter="selectedTenantFilter"
      :servers="servers"
      :tenants="availableTenants"
      :tenant-id="tenantId"
      :user-id="userId"
      :is-loading="action.isLoading.value"
      @sync="handleSyncTools"
      @delete="handleDeleteServer"
      @open-user-auth="openUserAuthModal"
      @disconnect-user-auth="handleDisconnectUserAuth"
    />
    <ToolCatalogTab v-if="activeTab === 'tools'" :tools="tools" />
    <KanmonFeatureGrid v-if="activeTab === 'system'" :items="systemFeatures" :columns="3" />

    <KanmonFormModal
      v-model:values="addServerForm"
      :open="showAddModal"
      title="新規 MCP サーバー登録"
      :fields="addServerFields"
      :error="addServerError"
      :loading="action.isLoading.value"
      submit-label="登録する"
      @close="showAddModal = false"
      @submit="handleAddServer"
    />
    <UserAuthModal
      :open="showUserAuthModal"
      :server="userAuthTargetServer"
      :user-id="userId"
      :default-tenant-id="tenantId"
      :is-loading="action.isLoading.value"
      :oauth-authorize-url="oauthAuthorizeUrl"
      :oauth-state="oauthState"
      @close="showUserAuthModal = false"
      @save-pat="handleSavePat"
      @start-o-auth="handleStartOAuth"
      @exchange-o-auth="handleExchangeOAuth"
    />
  </KanmonConsoleShell>
</template>

<style>
@import '../styles/main.css';
</style>
