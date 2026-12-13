<script setup lang="ts">
import { computed, ref } from 'vue'
import { KanmonBadge, KanmonEmptyState, KanmonInput, KanmonPanel } from '@kanmon-hq/kanmon-ui'
import type { McpTool } from '../types'

const props = defineProps<{
  tools: McpTool[]
}>()

const searchQuery = ref('')

const filteredTools = computed(() => {
  const q = searchQuery.value.toLowerCase()
  return props.tools.filter((tool) => {
    return (
      !q ||
      tool.name.toLowerCase().includes(q) ||
      (tool.description && tool.description.toLowerCase().includes(q)) ||
      (tool.server_name && tool.server_name.toLowerCase().includes(q)) ||
      (tool.app && tool.app.toLowerCase().includes(q))
    )
  })
})
</script>

<template>
  <div class="space-y-5">
    <div class="max-w-md">
      <KanmonInput
        v-model="searchQuery"
        placeholder="ツール名, 説明, サーバー名で検索..."
      />
    </div>

    <div v-if="filteredTools.length > 0" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <KanmonPanel
        v-for="tool in filteredTools"
        :key="tool.name"
        padding="medium"
        class="flex flex-col justify-between gap-3"
      >
        <div class="space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <span class="font-mono text-xs font-bold text-purple-300 truncate">{{ tool.name }}</span>
            <KanmonBadge v-if="tool.app" tone="neutral" mono>{{ tool.app }}</KanmonBadge>
          </div>
          <p class="text-xs text-slate-400 leading-relaxed line-clamp-3">
            {{ tool.description || '説明はありません。' }}
          </p>
        </div>

        <div class="pt-2 border-t border-slate-800/60 flex items-center justify-between text-[11px] text-slate-500">
          <span class="font-mono truncate">{{ tool.server_name || 'Portico Hub' }}</span>
          <KanmonBadge v-if="tool.is_builtin" tone="cyan" mono>Built-in</KanmonBadge>
          <KanmonBadge v-else-if="tool.requires_user_auth" tone="amber">
            User Auth{{ tool.user_connected === true ? ' (連携済)' : tool.user_connected === false ? ' (未連携)' : '' }}
          </KanmonBadge>
        </div>
      </KanmonPanel>
    </div>

    <KanmonEmptyState v-else message="該当するツールは見つかりませんでした。" />
  </div>
</template>
