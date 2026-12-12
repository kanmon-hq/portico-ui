<script setup lang="ts">
import { ref, watch } from 'vue'
import { KanmonButton, KanmonModal } from '@kanmon-hq/kanmon-ui'
import type { McpServer } from '../types'

const props = defineProps<{
  open: boolean
  server: McpServer | null
  userId?: string
  defaultTenantId?: string
  isLoading: boolean
  oauthAuthorizeUrl: string
  oauthState: string
}>()

const emit = defineEmits<{
  close: []
  savePat: [payload: { token: string; headerName?: string }]
  startOAuth: [redirectUri: string]
  exchangeOAuth: [payload: { code: string; state: string; redirectUri: string }]
}>()

const token = ref('')
const headerName = ref('')
const redirectUri = ref(typeof window !== 'undefined' ? `${window.location.origin}/oauth/callback` : 'http://localhost:5173/oauth/callback')
const callbackCode = ref('')

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      token.value = ''
      headerName.value = ''
      callbackCode.value = ''
    }
  }
)
</script>

<template>
  <KanmonModal v-if="server" :open="open" size="medium">
    <template #header>
      <div class="flex items-center justify-between border-b border-slate-800 pb-3">
        <div>
          <h3 class="text-base font-bold text-white">ユーザー個別連携 — {{ server.name }}</h3>
          <p class="text-[11px] text-slate-400 font-mono mt-0.5">
            User: {{ userId }} / Tenant: {{ server.tenant_id || defaultTenantId || 'tenant_default' }}
          </p>
        </div>
        <button @click="emit('close')" class="text-slate-400 hover:text-white">&times;</button>
      </div>
    </template>

      <!-- OAuth B-1 フロー -->
      <div v-if="server.auth_type === 'oauth2'" class="space-y-4 text-xs">
        <div>
          <label class="block font-semibold text-slate-300 mb-1">コールバック URI (親サービス側)</label>
          <input
            v-model="redirectUri"
            type="text"
            class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-slate-100 font-mono"
          />
        </div>

        <button
          @click="emit('startOAuth', redirectUri.trim())"
          :disabled="isLoading"
          class="w-full px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl font-bold cursor-pointer transition-colors"
        >
          1. OAuth 認可 URL を発行 (POST /oauth/authorize)
        </button>

        <div v-if="oauthAuthorizeUrl" class="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
          <div class="text-slate-400 font-semibold">認可 URL:</div>
          <a
            :href="oauthAuthorizeUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="block text-purple-400 hover:underline break-all font-mono text-[11px]"
          >
            {{ oauthAuthorizeUrl }}
          </a>
          <div class="text-[11px] text-slate-500 font-mono">state: {{ oauthState }}</div>
        </div>

        <div v-if="oauthAuthorizeUrl" class="space-y-2.5 pt-2 border-t border-slate-800">
          <label class="block font-semibold text-slate-300">2. コールバックで受け取った認可コード (code)</label>
          <input
            v-model="callbackCode"
            type="text"
            placeholder="認可コード (code) を貼り付け"
            class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-slate-100 font-mono"
          />
          <button
            @click="emit('exchangeOAuth', { code: callbackCode.trim(), state: oauthState, redirectUri: redirectUri.trim() })"
            :disabled="isLoading"
            class="w-full px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold cursor-pointer transition-colors"
          >
            トークン交換して連携完了 (POST /oauth/exchange)
          </button>
        </div>
      </div>

      <!-- PAT / API キー登録 -->
      <div v-else class="space-y-4 text-xs">
        <div v-if="server.auth_type === 'api_key'">
          <label class="block font-semibold text-slate-300 mb-1">ヘッダー名 (任意・未指定時はサーバー設定を使用)</label>
          <input
            v-model="headerName"
            type="text"
            placeholder="X-API-Key"
            class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-slate-100 font-mono"
          />
        </div>

        <div>
          <label class="block font-semibold text-slate-300 mb-1">個人アクセストークン (PAT) / API キー *</label>
          <input
            v-model="token"
            type="password"
            placeholder="ghp_xxxxxxxxxxxx / secret-token"
            class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-slate-100 font-mono"
          />
        </div>
      </div>

    <template #footer>
      <div class="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
        <KanmonButton
          @click="emit('close')"
          variant="secondary"
          size="small"
        >
          閉じる
        </KanmonButton>
        <KanmonButton
          v-if="server.auth_type !== 'oauth2'"
          @click="emit('savePat', { token: token.trim(), headerName: headerName.trim() || undefined })"
          :disabled="isLoading"
          variant="primary"
          size="small"
        >
          資格情報を保存する
        </KanmonButton>
      </div>
    </template>
  </KanmonModal>
</template>
