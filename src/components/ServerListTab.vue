<script setup lang="ts">
import { computed, ref } from 'vue'
import { Building2, RefreshCw, Search, Server, Trash2 } from '@lucide/vue'
import type { McpServer, TenantOption } from '../types'

const props = defineProps<{
  servers: McpServer[]
  tenants: TenantOption[]
  selectedTenantFilter: string
  userId?: string
  isLoading: boolean
}>()

const emit = defineEmits<{
  'update:selectedTenantFilter': [value: string]
  sync: []
  delete: [server: McpServer]
  openUserAuth: [server: McpServer]
  disconnectUserAuth: [server: McpServer]
}>()

const searchQuery = ref('')

const filteredServers = computed(() => {
  const q = searchQuery.value.toLowerCase()
  return props.servers.filter((srv) => {
    const matchText =
      !q ||
      srv.name.toLowerCase().includes(q) ||
      srv.url.toLowerCase().includes(q) ||
      (srv.tenant_id && srv.tenant_id.toLowerCase().includes(q))

    const matchTenant =
      props.selectedTenantFilter === 'all' ||
      (props.selectedTenantFilter === 'builtin' && srv.is_builtin) ||
      srv.tenant_id === props.selectedTenantFilter

    return matchText && matchTenant
  })
})
</script>

<template>
  <div class="space-y-6">
    <!-- 検索 & フィルタバー -->
    <div class="flex flex-col sm:flex-row items-center justify-between gap-4">
      <div class="flex items-center gap-3 w-full sm:w-auto flex-1">
        <div class="relative flex-1 max-w-md">
          <Search class="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            v-model="searchQuery"
            type="text"
            placeholder="サーバー名, URL, テナント ID で検索..."
            class="w-full bg-slate-900 border border-slate-700 rounded-xl pl-10 pr-4 py-2 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-500"
          />
        </div>

        <div class="flex items-center gap-2 bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5">
          <Building2 class="w-3.5 h-3.5 text-purple-400" />
          <span class="text-xs text-slate-400 font-medium">テナント:</span>
          <select
            :value="selectedTenantFilter"
            @change="emit('update:selectedTenantFilter', ($event.target as HTMLSelectElement).value)"
            class="bg-transparent border-0 text-purple-300 text-xs font-bold focus:outline-none cursor-pointer pr-2 py-0.5 max-w-[160px] truncate"
          >
            <option value="all" class="bg-slate-900 text-slate-200">すべてのテナント</option>
            <option value="builtin" class="bg-slate-900 text-cyan-300">Built-in (共通)</option>
            <option v-for="t in tenants" :key="t.id" :value="t.id" class="bg-slate-900 text-slate-200 font-normal">
              {{ t.name }}
            </option>
          </select>
        </div>
      </div>

      <button
        @click="emit('sync')"
        :disabled="isLoading"
        class="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-purple-300 border border-purple-800 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors shrink-0"
      >
        <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': isLoading }" />
        <span>カタログ手動同期</span>
      </button>
    </div>

    <!-- テーブル -->
    <div class="bg-slate-900/60 rounded-2xl border border-slate-800 shadow-xl overflow-hidden">
      <div class="p-4 border-b border-slate-800 flex items-center justify-between">
        <div class="flex items-center gap-2">
          <Server class="w-4 h-4 text-purple-400" />
          <h2 class="text-sm font-bold text-white">接続先 MCP サーバー一覧</h2>
        </div>
        <span class="text-xs text-slate-500 font-medium">該当: {{ filteredServers.length }} 件</span>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-xs">
          <thead>
            <tr class="border-b border-slate-800 bg-slate-950/40 text-slate-400 font-semibold text-[11px] uppercase tracking-wider">
              <th class="py-3 px-4">サーバー名 / 種別</th>
              <th class="py-3 px-4">エンドポイント URL</th>
              <th class="py-3 px-4">認証タイプ</th>
              <th class="py-3 px-4">ステータス</th>
              <th class="py-3 px-4 text-right">操作</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/60 text-slate-200">
            <tr v-for="s in filteredServers" :key="s.id" class="hover:bg-slate-800/30 transition-colors">
              <td class="py-3 px-4">
                <div class="font-bold text-white flex items-center gap-2">
                  <span>{{ s.name }}</span>
                  <span v-if="s.is_builtin" class="text-[10px] px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800 font-mono">
                    Built-in
                  </span>
                  <span v-if="s.credential_scope === 'user'" class="text-[10px] px-1.5 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800 font-mono">
                    User Auth{{ s.user_connected === true ? ' (連携済)' : s.user_connected === false ? ' (未連携)' : '' }}
                  </span>
                </div>
                <div class="text-[11px] text-slate-500 font-mono mt-0.5">{{ s.tenant_id ? `Tenant: ${s.tenant_id}` : 'Global' }}</div>
              </td>

              <td class="py-3 px-4 font-mono text-purple-300/90 text-[11px]">
                {{ s.url }}
              </td>

              <td class="py-3 px-4">
                <span class="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-300 border border-slate-700 capitalize">
                  {{ s.auth_type || (s.has_auth ? 'Authenticated' : 'None') }}
                </span>
              </td>

              <td class="py-3 px-4">
                <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-950/60 text-emerald-300 border border-emerald-800/80">
                  <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span>Ready</span>
                </span>
              </td>

              <td class="py-3 px-4 text-right">
                <div class="inline-flex items-center justify-end gap-1.5">
                  <template v-if="!s.is_builtin && s.credential_scope === 'user' && userId">
                    <button
                      v-if="!s.user_connected"
                      @click="emit('openUserAuth', s)"
                      class="px-2.5 py-1 bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-600/40 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors"
                    >
                      連携する
                    </button>
                    <template v-else>
                      <button
                        @click="emit('openUserAuth', s)"
                        class="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg text-[11px] font-medium cursor-pointer transition-colors"
                      >
                        再設定
                      </button>
                      <button
                        @click="emit('disconnectUserAuth', s)"
                        class="px-2 py-1 bg-rose-950/50 hover:bg-rose-900/60 text-rose-300 border border-rose-800/50 rounded-lg text-[11px] font-medium cursor-pointer transition-colors"
                      >
                        解除
                      </button>
                    </template>
                  </template>
                  <button
                    v-if="!s.is_builtin"
                    @click="emit('delete', s)"
                    class="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                    title="削除"
                  >
                    <Trash2 class="w-3.5 h-3.5" />
                  </button>
                  <span v-else class="text-[11px] text-slate-600 font-mono">保護</span>
                </div>
              </td>
            </tr>

            <tr v-if="filteredServers.length === 0">
              <td colspan="5" class="py-8 text-center text-slate-500">
                登録されている MCP サーバーがありません。
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
