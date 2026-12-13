<script setup lang="ts">
import { computed, ref } from 'vue'
import { Building2, RefreshCw, Server, Trash2 } from '@lucide/vue'
import {
  KanmonBadge,
  KanmonButton,
  KanmonDataTable,
  KanmonFilterBar,
  KanmonInput,
  KanmonSelect
} from '@kanmon-hq/kanmon-ui'
import type { KanmonTableColumn } from '@kanmon-hq/kanmon-ui'
import type { McpServer, TenantOption } from '../types'

const props = defineProps<{
  servers: McpServer[]
  tenants: TenantOption[]
  selectedTenantFilter: string
  tenantId?: string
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

const tenantFilterModel = computed({
  get: () => props.selectedTenantFilter,
  set: (v) => emit('update:selectedTenantFilter', String(v ?? 'all'))
})

const filteredServers = computed(() => {
  const q = searchQuery.value.toLowerCase()
  return props.servers.filter((srv) => {
    const matchText =
      !q ||
      srv.name.toLowerCase().includes(q) ||
      srv.url.toLowerCase().includes(q) ||
      (srv.tenant_id && srv.tenant_id.toLowerCase().includes(q))

    const matchTenant =
      Boolean(props.tenantId) ||
      props.selectedTenantFilter === 'all' ||
      (props.selectedTenantFilter === 'builtin' && srv.is_builtin) ||
      srv.tenant_id === props.selectedTenantFilter

    return matchText && matchTenant
  })
})

const columns: KanmonTableColumn[] = [
  { key: 'name', label: 'サーバー名 / 種別' },
  { key: 'url', label: 'エンドポイント URL', mono: true },
  { key: 'auth', label: '認証タイプ' },
  { key: 'status', label: 'ステータス' },
  { key: 'actions', label: '操作', align: 'right' }
]
</script>

<template>
  <div class="space-y-4">
    <KanmonFilterBar>
      <div class="flex-1 min-w-[200px] max-w-md">
        <KanmonInput
          v-model="searchQuery"
          placeholder="サーバー名, URL, テナント ID で検索..."
        />
      </div>

      <div v-if="!tenantId" class="flex items-center gap-2 text-xs text-slate-400">
        <Building2 class="w-3.5 h-3.5 text-purple-400" />
        <KanmonSelect v-model="tenantFilterModel" size="small" class="w-auto">
          <option value="all">すべてのテナント</option>
          <option value="builtin">Built-in (共通)</option>
          <option v-for="t in tenants" :key="t.id" :value="t.id">{{ t.name }}</option>
        </KanmonSelect>
      </div>

      <template #actions>
        <KanmonButton variant="secondary" size="small" :disabled="isLoading" @click="emit('sync')">
          <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': isLoading }" />
          <span>カタログ手動同期</span>
        </KanmonButton>
      </template>
    </KanmonFilterBar>

    <KanmonDataTable
      title="接続先 MCP サーバー一覧"
      :count="filteredServers.length"
      :columns="columns"
      :rows="filteredServers"
      :row-key="(s) => s.id"
      empty-message="登録されている MCP サーバーがありません。"
    >
      <template #icon><Server class="w-4 h-4 text-purple-400" /></template>

      <template #cell-name="{ row }">
        <div class="font-bold text-white flex items-center gap-2 flex-wrap">
          <span>{{ row.name }}</span>
          <KanmonBadge v-if="row.is_builtin" tone="cyan" mono>Built-in</KanmonBadge>
          <KanmonBadge v-if="row.credential_scope === 'user'" tone="amber" mono>
            User Auth{{ row.user_connected === true ? ' (連携済)' : row.user_connected === false ? ' (未連携)' : '' }}
          </KanmonBadge>
        </div>
        <div class="text-[11px] text-slate-500 font-mono mt-0.5">
          {{ row.tenant_id ? `Tenant: ${row.tenant_id}` : 'Global' }}
        </div>
      </template>

      <template #cell-url="{ row }">
        <span class="text-purple-300/90 text-[11px]">{{ row.url }}</span>
      </template>

      <template #cell-auth="{ row }">
        <KanmonBadge tone="neutral" mono>
          {{ row.auth_type || (row.has_auth ? 'Authenticated' : 'None') }}
        </KanmonBadge>
      </template>

      <template #cell-status>
        <KanmonBadge tone="emerald" variant="pill" dot pulse>Ready</KanmonBadge>
      </template>

      <template #cell-actions="{ row }">
        <div class="inline-flex items-center justify-end gap-1.5">
          <template v-if="!row.is_builtin && row.credential_scope === 'user' && userId">
            <KanmonButton
              v-if="!row.user_connected"
              variant="primary"
              size="small"
              @click="emit('openUserAuth', row)"
            >
              連携する
            </KanmonButton>
            <template v-else>
              <KanmonButton variant="secondary" size="small" @click="emit('openUserAuth', row)">
                再設定
              </KanmonButton>
              <KanmonButton variant="danger" size="small" @click="emit('disconnectUserAuth', row)">
                解除
              </KanmonButton>
            </template>
          </template>
          <KanmonButton
            v-if="!row.is_builtin"
            variant="quiet"
            size="small"
            title="削除"
            @click="emit('delete', row)"
          >
            <Trash2 class="w-3.5 h-3.5 text-rose-400" />
          </KanmonButton>
          <span v-else class="text-[11px] text-slate-600 font-mono">保護</span>
        </div>
      </template>
    </KanmonDataTable>
  </div>
</template>
