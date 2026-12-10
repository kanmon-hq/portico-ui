<script setup lang="ts">
import { ref, watch } from 'vue'
import type { RegisterServerInput, TenantOption } from '../types'

const props = defineProps<{
  open: boolean
  tenants: TenantOption[]
  defaultTenantId?: string
  isLoading: boolean
}>()

const emit = defineEmits<{
  close: []
  submit: [payload: { tenantId: string; data: RegisterServerInput }]
}>()

function createInitialForm(): RegisterServerInput {
  return {
    name: '',
    url: '',
    auth_type: 'none',
    credential_scope: 'tenant',
    auth_token: '',
    auth_header_name: '',
    custom_headers: {},
    scopes: [],
    oauth_authorize_url: '',
    oauth_token_url: '',
    oauth_client_id: '',
    oauth_client_secret: '',
    oauth_discovery: false
  }
}

const form = ref<RegisterServerInput>(createInitialForm())
const selectedTenantId = ref(props.defaultTenantId || props.tenants[0]?.id || 'tenant_default')
const scopesInput = ref('crm:read, crm:write')
const errorMsg = ref<string | null>(null)

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      form.value = createInitialForm()
      selectedTenantId.value = props.defaultTenantId || props.tenants[0]?.id || 'tenant_default'
      errorMsg.value = null
    }
  }
)

function handleSubmit() {
  if (!form.value.name.trim() || !form.value.url.trim()) {
    errorMsg.value = 'サーバー名と URL は必須です。'
    return
  }
  errorMsg.value = null
  const payload: RegisterServerInput = {
    ...form.value,
    scopes: scopesInput.value
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  }
  emit('submit', { tenantId: selectedTenantId.value || 'tenant_default', data: payload })
}
</script>

<template>
  <div v-if="open" class="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
    <div class="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl">
      <div class="flex items-center justify-between border-b border-slate-800 pb-3">
        <h3 class="text-base font-bold text-white">新規 MCP サーバー登録</h3>
        <button @click="emit('close')" class="text-slate-400 hover:text-white">&times;</button>
      </div>

      <div v-if="errorMsg" class="p-3 rounded-xl bg-rose-950/50 border border-rose-800 text-rose-300 text-xs">
        {{ errorMsg }}
      </div>

      <div class="space-y-4 text-xs">
        <div>
          <label class="block font-semibold text-slate-300 mb-1">サーバー名 *</label>
          <input
            v-model="form.name"
            type="text"
            placeholder="例: Notion MCP"
            class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-slate-100 focus:outline-none focus:border-purple-500"
          />
        </div>

        <div>
          <label class="block font-semibold text-slate-300 mb-1">エンドポイント URL *</label>
          <input
            v-model="form.url"
            type="text"
            placeholder="https://mcp.notion.com/mcp"
            class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-slate-100 font-mono focus:outline-none focus:border-purple-500"
          />
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block font-semibold text-slate-300 mb-1">所属テナント</label>
            <select
              v-model="selectedTenantId"
              class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-slate-100 focus:outline-none focus:border-purple-500"
            >
              <option value="tenant_default">デフォルト (tenant_default)</option>
              <option v-for="t in tenants" :key="t.id" :value="t.id">
                {{ t.name }}
              </option>
            </select>
          </div>

          <div>
            <label class="block font-semibold text-slate-300 mb-1">認証タイプ</label>
            <select
              v-model="form.auth_type"
              class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-slate-100 focus:outline-none focus:border-purple-500"
            >
              <option value="none">認証なし (None)</option>
              <option value="bearer">Bearer トークン / PAT</option>
              <option value="api_key">API キー (カスタムヘッダー)</option>
              <option value="oauth2">OAuth 2.0 / MCP OAuth 2.1</option>
            </select>
          </div>
        </div>

        <div>
          <label class="block font-semibold text-slate-300 mb-1">資格情報スコープ</label>
          <select
            v-model="form.credential_scope"
            class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-slate-100 focus:outline-none focus:border-purple-500"
          >
            <option value="tenant">テナント共有 (全ユーザー共通トークン)</option>
            <option value="user">ユーザー個別連携 (個人データ連携 / OAuth・PAT)</option>
          </select>
        </div>

        <div v-if="form.auth_type === 'oauth2'" class="space-y-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
          <label class="flex items-center gap-2 text-slate-300 font-semibold cursor-pointer">
            <input v-model="form.oauth_discovery" type="checkbox" class="rounded border-slate-700" />
            <span>MCP OAuth 2.1 自動検出 (.well-known / DCR) を使用</span>
          </label>
          <div v-if="!form.oauth_discovery" class="space-y-2.5">
            <input
              v-model="form.oauth_authorize_url"
              type="text"
              placeholder="Authorize URL (例: https://accounts.google.com/o/oauth2/v2/auth)"
              class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-slate-100 font-mono"
            />
            <input
              v-model="form.oauth_token_url"
              type="text"
              placeholder="Token URL (例: https://oauth2.googleapis.com/token)"
              class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-slate-100 font-mono"
            />
          </div>
          <div class="grid grid-cols-2 gap-2">
            <input
              v-model="form.oauth_client_id"
              type="text"
              :placeholder="form.oauth_discovery ? 'Client ID (DCR非対応時は必須)' : 'Client ID'"
              class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-slate-100 font-mono"
            />
            <input
              v-model="form.oauth_client_secret"
              type="password"
              :placeholder="form.oauth_discovery ? 'Client Secret (任意)' : 'Client Secret'"
              class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-slate-100 font-mono"
            />
          </div>
        </div>

        <div v-if="form.auth_type !== 'none' && form.auth_type !== 'oauth2' && form.credential_scope !== 'user'" class="space-y-3">
          <div v-if="form.auth_type === 'api_key'">
            <label class="block font-semibold text-slate-300 mb-1">認証ヘッダー名</label>
            <input
              v-model="form.auth_header_name"
              type="text"
              placeholder="X-API-Key"
              class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-slate-100 font-mono focus:outline-none focus:border-purple-500"
            />
          </div>
          <div>
            <label class="block font-semibold text-slate-300 mb-1">認証トークン / シークレット</label>
            <input
              v-model="form.auth_token"
              type="password"
              placeholder="secret-token-value"
              class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-slate-100 font-mono focus:outline-none focus:border-purple-500"
            />
          </div>
        </div>
      </div>

      <div class="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
        <button
          @click="emit('close')"
          class="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold cursor-pointer"
        >
          キャンセル
        </button>
        <button
          @click="handleSubmit"
          :disabled="isLoading"
          class="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold cursor-pointer"
        >
          登録する
        </button>
      </div>
    </div>
  </div>
</template>
