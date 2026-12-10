<script setup lang="ts">
import { ref, watch } from 'vue'
import { CheckCircle2, AlertCircle, Settings, RotateCcw } from '@lucide/vue'
import { PorticoApiClient } from '../api/client'

const props = defineProps<{
  open: boolean
  apiBaseUrl: string
  apiPrefix: string
  adminToken: string
}>()

const emit = defineEmits<{
  close: []
  save: [payload: { apiBaseUrl: string; apiPrefix: string; adminToken: string }]
  reset: []
}>()

const formBaseUrl = ref('')
const formApiPrefix = ref('/v1')
const formAdminToken = ref('')
const testing = ref(false)
const testResult = ref<{ ok: boolean; message: string } | null>(null)

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      formBaseUrl.value = props.apiBaseUrl
      formApiPrefix.value = props.apiPrefix || '/v1'
      formAdminToken.value = props.adminToken
      testResult.value = null
    }
  }
)

async function handleTestConnection() {
  testing.value = true
  testResult.value = null
  try {
    const probeClient = new PorticoApiClient({
      baseUrl: formBaseUrl.value.trim(),
      apiPrefix: formApiPrefix.value.trim() || '/v1',
      adminToken: formAdminToken.value.trim() || undefined
    })
    const res = await probeClient.checkHealth()
    testResult.value = {
      ok: true,
      message: `接続成功 (/livez: ${res.status || 'ok'})`
    }
  } catch (err: any) {
    testResult.value = {
      ok: false,
      message: `接続失敗: ${err.message}`
    }
  } finally {
    testing.value = false
  }
}

function handleSave() {
  emit('save', {
    apiBaseUrl: formBaseUrl.value.trim(),
    apiPrefix: formApiPrefix.value.trim() || '/v1',
    adminToken: formAdminToken.value.trim()
  })
}
</script>

<template>
  <div v-if="open" class="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
    <div class="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl">
      <div class="flex items-center justify-between border-b border-slate-800 pb-3">
        <div class="flex items-center gap-2">
          <Settings class="w-4 h-4 text-purple-400" />
          <div>
            <h3 class="text-base font-bold text-white">接続先設定 (Portico Gateway)</h3>
            <p class="text-[11px] text-slate-400">API Gateway / リバースプロキシの接続先 URL と認証トークンを変更</p>
          </div>
        </div>
        <button @click="emit('close')" class="text-slate-400 hover:text-white">&times;</button>
      </div>

      <div class="space-y-4 text-xs">
        <div>
          <label class="block font-semibold text-slate-300 mb-1">接続先ベース URL (api-base-url)</label>
          <input
            v-model="formBaseUrl"
            type="text"
            placeholder="空欄 = 同一ホスト / プロキシ (例: http://localhost:8001)"
            class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-slate-100 font-mono focus:outline-none focus:border-purple-500"
          />
        </div>

        <div>
          <label class="block font-semibold text-slate-300 mb-1">API プレフィックス (api-prefix)</label>
          <input
            v-model="formApiPrefix"
            type="text"
            placeholder="/v1"
            class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-slate-100 font-mono focus:outline-none focus:border-purple-500"
          />
        </div>

        <div>
          <label class="block font-semibold text-slate-300 mb-1">ゲートウェイ共有シークレット / 管理者トークン</label>
          <input
            v-model="formAdminToken"
            type="password"
            placeholder="未設定時は認証ヘッダーなし (開発モード)"
            class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-slate-100 font-mono focus:outline-none focus:border-purple-500"
          />
        </div>

        <div class="flex items-center justify-between gap-2 pt-1">
          <button
            @click="handleTestConnection"
            :disabled="testing"
            class="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl font-semibold cursor-pointer transition-colors"
          >
            {{ testing ? '疎通確認中...' : '接続テスト (/livez)' }}
          </button>

          <button
            @click="emit('reset')"
            class="px-3 py-2 text-slate-400 hover:text-slate-200 flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <RotateCcw class="w-3.5 h-3.5" />
            <span>デフォルトに戻す</span>
          </button>
        </div>

        <div
          v-if="testResult"
          class="p-3 rounded-xl border flex items-center gap-2 text-xs"
          :class="testResult.ok ? 'bg-emerald-950/40 border-emerald-800 text-emerald-300' : 'bg-rose-950/40 border-rose-800 text-rose-300'"
        >
          <CheckCircle2 v-if="testResult.ok" class="w-4 h-4 text-emerald-400 shrink-0" />
          <AlertCircle v-else class="w-4 h-4 text-rose-400 shrink-0" />
          <span>{{ testResult.message }}</span>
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
          @click="handleSave"
          class="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold cursor-pointer"
        >
          保存して適用
        </button>
      </div>
    </div>
  </div>
</template>
