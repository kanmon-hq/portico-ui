<script setup lang="ts">
import { ref, watch } from 'vue'
import { KanmonButton, KanmonFormField, KanmonInput, KanmonModal } from '@kanmon-hq/kanmon-ui'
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
const redirectUri = ref(
  typeof window !== 'undefined' ? `${window.location.origin}/oauth/callback` : 'http://localhost:5173/oauth/callback'
)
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
  <KanmonModal
    v-if="server"
    :open="open"
    size="medium"
    :title="`ユーザー個別連携 — ${server.name}`"
    :subtitle="`User: ${userId ?? ''} / Tenant: ${server.tenant_id || defaultTenantId || 'tenant_default'}`"
    @close="emit('close')"
  >
    <div v-if="server.auth_type === 'oauth2'" class="space-y-4 text-xs">
      <KanmonFormField label="コールバック URI (親サービス側)">
        <KanmonInput v-model="redirectUri" />
      </KanmonFormField>

      <KanmonButton variant="primary" block :disabled="isLoading" @click="emit('startOAuth', redirectUri.trim())">
        1. OAuth 認可 URL を発行 (POST /oauth/authorize)
      </KanmonButton>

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
        <KanmonFormField label="2. コールバックで受け取った認可コード (code)">
          <KanmonInput v-model="callbackCode" placeholder="認可コード (code) を貼り付け" />
        </KanmonFormField>
        <KanmonButton
          variant="primary"
          block
          :disabled="isLoading"
          @click="emit('exchangeOAuth', { code: callbackCode.trim(), state: oauthState, redirectUri: redirectUri.trim() })"
        >
          トークン交換して連携完了 (POST /oauth/exchange)
        </KanmonButton>
      </div>
    </div>

    <div v-else class="space-y-4 text-xs">
      <KanmonFormField v-if="server.auth_type === 'api_key'" label="ヘッダー名" hint="任意・未指定時はサーバー設定を使用">
        <KanmonInput v-model="headerName" placeholder="X-API-Key" />
      </KanmonFormField>

      <KanmonFormField label="個人アクセストークン (PAT) / API キー" required>
        <KanmonInput v-model="token" type="password" placeholder="ghp_xxxxxxxxxxxx / secret-token" />
      </KanmonFormField>
    </div>

    <template #footer>
      <div class="flex items-center justify-end gap-3">
        <KanmonButton variant="secondary" size="small" @click="emit('close')">閉じる</KanmonButton>
        <KanmonButton
          v-if="server.auth_type !== 'oauth2'"
          variant="primary"
          size="small"
          :disabled="isLoading"
          @click="emit('savePat', { token: token.trim(), headerName: headerName.trim() || undefined })"
        >
          資格情報を保存する
        </KanmonButton>
      </div>
    </template>
  </KanmonModal>
</template>
