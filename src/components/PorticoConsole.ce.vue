<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { AlertCircle, CheckCircle2, Cpu, Network, Plus, RefreshCw, Server, Settings, Sliders } from '@lucide/vue'
import { PorticoApiClient } from '../api/client'
import type { McpServer, McpTool, RegisterServerInput, TenantOption } from '../types'
import AddServerModal from './AddServerModal.vue'
import ConnectionSettingsModal from './ConnectionSettingsModal.vue'
import ServerListTab from './ServerListTab.vue'
import StatsOverview from './StatsOverview.vue'
import SystemOverviewTab from './SystemOverviewTab.vue'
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

const STORAGE_KEY_BASE_URL = 'portico_ui_api_base_url'
const STORAGE_KEY_API_PREFIX = 'portico_ui_api_prefix'
const STORAGE_KEY_ADMIN_TOKEN = 'portico_ui_admin_token'

function readStorage(key: string): string | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage.getItem(key) : null
  } catch {
    return null
  }
}

const currentApiBaseUrl = ref<string>(readStorage(STORAGE_KEY_BASE_URL) ?? props.apiBaseUrl ?? '')
const currentApiPrefix = ref<string>(readStorage(STORAGE_KEY_API_PREFIX) ?? props.apiPrefix ?? '/v1')
const currentAdminToken = ref<string>(readStorage(STORAGE_KEY_ADMIN_TOKEN) ?? props.adminToken ?? '')

const client = new PorticoApiClient({
  baseUrl: currentApiBaseUrl.value,
  apiPrefix: currentApiPrefix.value,
  adminToken: currentAdminToken.value || undefined,
  userId: props.userId
})

watch(() => props.apiBaseUrl, (url) => {
  if (readStorage(STORAGE_KEY_BASE_URL) === null) {
    currentApiBaseUrl.value = url || ''
    client.setBaseUrl(currentApiBaseUrl.value)
  }
})
watch(() => props.apiPrefix, (prefix) => {
  if (readStorage(STORAGE_KEY_API_PREFIX) === null) {
    currentApiPrefix.value = prefix ?? '/v1'
    client.setApiPrefix(currentApiPrefix.value)
  }
})
watch(() => props.adminToken, (tok) => {
  if (readStorage(STORAGE_KEY_ADMIN_TOKEN) === null) {
    currentAdminToken.value = tok || ''
    client.setAdminToken(currentAdminToken.value || undefined)
  }
})
watch(() => props.userId, (uid) => {
  client.setUserId(uid || '')
  refreshData()
})

const parsedTenants = computed<TenantOption[]>(() => {
  if (Array.isArray(props.tenantsJson)) return props.tenantsJson
  if (typeof props.tenantsJson === 'string' && props.tenantsJson.trim()) {
    try {
      return JSON.parse(props.tenantsJson)
    } catch {
      return []
    }
  }
  return []
})

// 状態
const servers = ref<McpServer[]>([])
const tools = ref<McpTool[]>([])
const isLoading = ref(false)
const statusMessage = ref<string | null>(null)
const statusType = ref<'success' | 'error'>('success')
const activeTab = ref<'servers' | 'tools' | 'system'>('servers')
const selectedTenantFilter = ref<string>('all')

// モーダル状態
const showAddModal = ref(false)
const showSettingsModal = ref(false)
const showUserAuthModal = ref(false)
const userAuthTargetServer = ref<McpServer | null>(null)
const oauthAuthorizeUrl = ref('')
const oauthState = ref('')

const builtinToolsCount = computed(() => tools.value.filter((t) => t.is_builtin).length)

function showAlert(msg: string, type: 'success' | 'error' = 'success') {
  statusMessage.value = msg
  statusType.value = type
  if (type === 'success') {
    setTimeout(() => {
      if (statusMessage.value === msg) statusMessage.value = null
    }, 5000)
  }
}

async function refreshData() {
  isLoading.value = true
  statusMessage.value = null
  try {
    const tenantIds = parsedTenants.value.map((t) => t.id)
    const [fetchedServers, fetchedTools] = await Promise.all([
      client.fetchAllServers(tenantIds),
      client.fetchAllTools(tenantIds)
    ])
    servers.value = fetchedServers
    tools.value = fetchedTools
  } catch (err: any) {
    console.error('Failed to load MCP Gateway data:', err)
    showAlert(`データ取得に失敗しました: ${err.message}`, 'error')
  } finally {
    isLoading.value = false
  }
}

async function handleAddServer({ tenantId, data }: { tenantId: string; data: RegisterServerInput }) {
  try {
    isLoading.value = true
    await client.registerServer(tenantId, data)
    showAlert(`MCP サーバー「${data.name}」を登録しました。`, 'success')
    showAddModal.value = false
    await refreshData()
  } catch (err: any) {
    showAlert(`サーバー登録に失敗しました: ${err.message}`, 'error')
  } finally {
    isLoading.value = false
  }
}

async function handleDeleteServer(server: McpServer) {
  if (!confirm(`MCP サーバー「${server.name}」を削除しますか？`)) return
  try {
    isLoading.value = true
    await client.deleteServer(server.tenant_id || props.tenantId || 'tenant_default', server.id)
    showAlert(`MCP サーバー「${server.name}」を削除しました。`, 'success')
    await refreshData()
  } catch (err: any) {
    showAlert(`削除に失敗しました: ${err.message}`, 'error')
  } finally {
    isLoading.value = false
  }
}

async function handleSyncTools() {
  try {
    isLoading.value = true
    const tenantIds =
      selectedTenantFilter.value && selectedTenantFilter.value !== 'all' && selectedTenantFilter.value !== 'builtin'
        ? [selectedTenantFilter.value]
        : props.tenantId
          ? [props.tenantId]
          : parsedTenants.value.length > 0
            ? parsedTenants.value.map((t) => t.id)
            : ['tenant_default']

    await Promise.all(tenantIds.map((tId) => client.syncTools(tId)))
    showAlert('ツールカタログの同期を完了しました。', 'success')
    await refreshData()
  } catch (err: any) {
    showAlert(`同期に失敗しました: ${err.message}`, 'error')
  } finally {
    isLoading.value = false
  }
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
    showAlert('トークン / API キーを入力してください。', 'error')
    return
  }
  try {
    isLoading.value = true
    const targetTenantId = srv.tenant_id || props.tenantId || 'tenant_default'
    await client.upsertUserCredential(targetTenantId, srv.id, { auth_token: token, auth_header_name: headerName }, props.userId)
    showAlert(`ユーザー「${props.userId}」の資格情報を「${srv.name}」へ連携しました。`, 'success')
    showUserAuthModal.value = false
    await refreshData()
  } catch (err: any) {
    showAlert(`ユーザー連携に失敗しました: ${err.message}`, 'error')
  } finally {
    isLoading.value = false
  }
}

async function handleStartOAuth(redirectUri: string) {
  const srv = userAuthTargetServer.value
  if (!srv || !props.userId) return
  try {
    isLoading.value = true
    const targetTenantId = srv.tenant_id || props.tenantId || 'tenant_default'
    const res = await client.startOAuthAuthorize(targetTenantId, srv.id, redirectUri, [], props.userId)
    oauthAuthorizeUrl.value = res.authorize_url
    oauthState.value = res.state
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(
        'portico_oauth_pending',
        JSON.stringify({ serverId: srv.id, serverName: srv.name, tenantId: targetTenantId, userId: props.userId, state: res.state, redirectUri })
      )
    }
    showAlert('OAuth 認可 URL を発行しました。リンクを開いて許可すると自動で連携完了します。', 'success')
  } catch (err: any) {
    showAlert(`OAuth 開始に失敗しました: ${err.message}`, 'error')
  } finally {
    isLoading.value = false
  }
}

async function handleExchangeOAuth({ code, state, redirectUri }: { code: string; state: string; redirectUri: string }) {
  const srv = userAuthTargetServer.value
  if (!srv || !props.userId) return
  if (!code || !state) {
    showAlert('認可コード (code) と state が必要です。', 'error')
    return
  }
  try {
    isLoading.value = true
    const targetTenantId = srv.tenant_id || props.tenantId || 'tenant_default'
    await client.exchangeOAuthCode(targetTenantId, srv.id, code, state, redirectUri, props.userId)
    showAlert(`ユーザー「${props.userId}」の OAuth 連携が完了しました。`, 'success')
    showUserAuthModal.value = false
    await refreshData()
  } catch (err: any) {
    showAlert(`OAuth トークン交換に失敗しました: ${err.message}`, 'error')
  } finally {
    isLoading.value = false
  }
}

async function handleDisconnectUserAuth(server: McpServer) {
  if (!props.userId) return
  if (!confirm(`ユーザー「${props.userId}」の「${server.name}」連携を解除しますか？`)) return
  try {
    isLoading.value = true
    await client.deleteUserCredential(server.tenant_id || props.tenantId || 'tenant_default', server.id, props.userId)
    showAlert(`「${server.name}」のユーザー連携を解除しました。`, 'success')
    await refreshData()
  } catch (err: any) {
    showAlert(`連携解除に失敗しました: ${err.message}`, 'error')
  } finally {
    isLoading.value = false
  }
}

function handleSaveConnectionSettings({
  apiBaseUrl,
  apiPrefix,
  adminToken
}: {
  apiBaseUrl: string
  apiPrefix: string
  adminToken: string
}) {
  currentApiBaseUrl.value = apiBaseUrl
  currentApiPrefix.value = apiPrefix || '/v1'
  currentAdminToken.value = adminToken
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY_BASE_URL, currentApiBaseUrl.value)
      window.localStorage.setItem(STORAGE_KEY_API_PREFIX, currentApiPrefix.value)
      if (currentAdminToken.value) {
        window.localStorage.setItem(STORAGE_KEY_ADMIN_TOKEN, currentAdminToken.value)
      } else {
        window.localStorage.removeItem(STORAGE_KEY_ADMIN_TOKEN)
      }
    }
  } catch {
    // ignore storage quota errors
  }
  client.setBaseUrl(currentApiBaseUrl.value)
  client.setApiPrefix(currentApiPrefix.value)
  client.setAdminToken(currentAdminToken.value || undefined)
  showSettingsModal.value = false
  showAlert(`接続先を更新しました (${currentApiBaseUrl.value || '同一ホスト'}${currentApiPrefix.value})`, 'success')
  refreshData()
}

function handleResetConnectionSettings() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(STORAGE_KEY_BASE_URL)
      window.localStorage.removeItem(STORAGE_KEY_API_PREFIX)
      window.localStorage.removeItem(STORAGE_KEY_ADMIN_TOKEN)
    }
  } catch {
    // ignore
  }
  currentApiBaseUrl.value = props.apiBaseUrl || ''
  currentApiPrefix.value = props.apiPrefix || '/v1'
  currentAdminToken.value = props.adminToken || ''
  client.setBaseUrl(currentApiBaseUrl.value)
  client.setApiPrefix(currentApiPrefix.value)
  client.setAdminToken(currentAdminToken.value || undefined)
  showSettingsModal.value = false
  showAlert('接続先設定をデフォルトに戻しました。', 'success')
  refreshData()
}

onMounted(refreshData)
</script>

<template>
  <div class="portico-root min-h-[600px] w-full bg-slate-950 text-slate-100 p-4 sm:p-6 lg:p-8 font-sans antialiased space-y-8 rounded-2xl border border-slate-800/80 shadow-2xl">
    <!-- ページヘッダー -->
    <div v-if="!embedded" class="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
      <div class="flex items-center gap-3">
        <div class="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 shadow-inner">
          <Network class="w-6 h-6" />
        </div>
        <div>
          <div class="flex items-center gap-2">
            <h1 class="text-xl sm:text-2xl font-black tracking-tight text-white">{{ title }}</h1>
            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-950 text-purple-400 border border-purple-800/60">
              Fast MCP Hub
            </span>
          </div>
          <p class="text-xs sm:text-sm text-slate-400 mt-1">
            社内 SaaS / 外部 FastMCP サーバー連携・ツールカタログの統合管理
          </p>
        </div>
      </div>

      <div class="flex items-center gap-3">
        <button
          @click="showSettingsModal = true"
          class="px-3 py-2.5 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white rounded-xl border border-slate-700 text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer"
          title="接続先設定"
        >
          <Settings class="w-4 h-4 text-purple-400" />
          <span class="hidden sm:inline font-mono text-[11px] max-w-[180px] truncate">{{ currentApiBaseUrl || '(同一ホスト)' }}</span>
        </button>

        <button
          @click="showAddModal = true"
          class="px-4 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 shadow-lg shadow-purple-600/30 transition-all active:scale-95 cursor-pointer"
        >
          <Plus class="w-4 h-4" />
          <span>MCP サーバー追加</span>
        </button>

        <button
          @click="refreshData"
          :disabled="isLoading"
          class="p-2.5 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl border border-slate-700 transition-colors cursor-pointer"
          title="更新"
        >
          <RefreshCw class="w-4 h-4" :class="{ 'animate-spin': isLoading }" />
        </button>
      </div>
    </div>

    <!-- アラート表示 -->
    <div
      v-if="statusMessage"
      class="p-4 rounded-2xl flex items-center justify-between text-xs sm:text-sm border"
      :class="statusType === 'success' ? 'bg-emerald-950/40 border-emerald-800 text-emerald-300' : 'bg-rose-950/40 border-rose-800 text-rose-300'"
    >
      <div class="flex items-center gap-2">
        <CheckCircle2 v-if="statusType === 'success'" class="w-5 h-5 text-emerald-400 shrink-0" />
        <AlertCircle v-else class="w-5 h-5 text-rose-400 shrink-0" />
        <span>{{ statusMessage }}</span>
      </div>
      <button @click="statusMessage = null" class="text-slate-400 hover:text-white">&times;</button>
    </div>

    <!-- KPI サマリー -->
    <StatsOverview :servers-count="servers.length" :tools-count="tools.length" :builtin-tools-count="builtinToolsCount" />

    <!-- タブ切り替え -->
    <div class="flex items-center gap-2 border-b border-slate-800">
      <button
        @click="activeTab = 'servers'"
        class="pb-3 px-4 text-xs sm:text-sm font-bold border-b-2 flex items-center gap-2 transition-colors cursor-pointer"
        :class="activeTab === 'servers' ? 'border-purple-500 text-purple-400' : 'border-transparent text-slate-400 hover:text-slate-200'"
      >
        <Server class="w-4 h-4" />
        <span>MCP サーバー一覧</span>
        <span class="px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-slate-300 font-medium">{{ servers.length }}</span>
      </button>

      <button
        @click="activeTab = 'tools'"
        class="pb-3 px-4 text-xs sm:text-sm font-bold border-b-2 flex items-center gap-2 transition-colors cursor-pointer"
        :class="activeTab === 'tools' ? 'border-purple-500 text-purple-400' : 'border-transparent text-slate-400 hover:text-slate-200'"
      >
        <Cpu class="w-4 h-4" />
        <span>ツールカタログ</span>
        <span class="px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-slate-300 font-medium">{{ tools.length }}</span>
      </button>

      <button
        @click="activeTab = 'system'"
        class="pb-3 px-4 text-xs sm:text-sm font-bold border-b-2 flex items-center gap-2 transition-colors cursor-pointer"
        :class="activeTab === 'system' ? 'border-purple-500 text-purple-400' : 'border-transparent text-slate-400 hover:text-slate-200'"
      >
        <Sliders class="w-4 h-4" />
        <span>システム構成</span>
      </button>
    </div>

    <!-- 各タブ -->
    <ServerListTab
      v-if="activeTab === 'servers'"
      v-model:selected-tenant-filter="selectedTenantFilter"
      :servers="servers"
      :tenants="parsedTenants"
      :user-id="userId"
      :is-loading="isLoading"
      @sync="handleSyncTools"
      @delete="handleDeleteServer"
      @open-user-auth="openUserAuthModal"
      @disconnect-user-auth="handleDisconnectUserAuth"
    />
    <ToolCatalogTab v-if="activeTab === 'tools'" :tools="tools" />
    <SystemOverviewTab v-if="activeTab === 'system'" />

    <!-- モーダル -->
    <AddServerModal
      :open="showAddModal"
      :tenants="parsedTenants"
      :default-tenant-id="tenantId"
      :is-loading="isLoading"
      @close="showAddModal = false"
      @submit="handleAddServer"
    />
    <ConnectionSettingsModal
      :open="showSettingsModal"
      :api-base-url="currentApiBaseUrl"
      :api-prefix="currentApiPrefix"
      :admin-token="currentAdminToken"
      @close="showSettingsModal = false"
      @save="handleSaveConnectionSettings"
      @reset="handleResetConnectionSettings"
    />
    <UserAuthModal
      :open="showUserAuthModal"
      :server="userAuthTargetServer"
      :user-id="userId"
      :default-tenant-id="tenantId"
      :is-loading="isLoading"
      :oauth-authorize-url="oauthAuthorizeUrl"
      :oauth-state="oauthState"
      @close="showUserAuthModal = false"
      @save-pat="handleSavePat"
      @start-o-auth="handleStartOAuth"
      @exchange-o-auth="handleExchangeOAuth"
    />
  </div>
</template>

<style>
@import '../styles/main.css';
</style>
