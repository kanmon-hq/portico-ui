<script setup lang="ts">
import { computed, ref } from 'vue'
import { Search } from '@lucide/vue'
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
  <div class="space-y-6">
    <div class="relative max-w-md">
      <Search class="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        v-model="searchQuery"
        type="text"
        placeholder="ツール名, 説明, サーバー名で検索..."
        class="w-full bg-slate-900 border border-slate-700 rounded-xl pl-10 pr-4 py-2 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-500"
      />
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <div
        v-for="tool in filteredTools"
        :key="tool.name"
        class="bg-slate-900/60 rounded-2xl border border-slate-800 p-4 shadow-lg hover:border-purple-500/40 transition-all flex flex-col justify-between space-y-3"
      >
        <div class="space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <span class="font-mono text-xs font-bold text-purple-300 truncate">{{ tool.name }}</span>
            <span v-if="tool.app" class="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300 font-mono shrink-0">
              {{ tool.app }}
            </span>
          </div>
          <p class="text-xs text-slate-400 leading-relaxed line-clamp-3">
            {{ tool.description || '説明はありません。' }}
          </p>
        </div>

        <div class="pt-2 border-t border-slate-800/60 flex items-center justify-between text-[11px] text-slate-500">
          <span class="font-mono truncate">{{ tool.server_name || 'Portico Hub' }}</span>
          <span v-if="tool.is_builtin" class="text-cyan-400 font-bold">Built-in</span>
          <span v-else-if="tool.requires_user_auth" class="text-amber-400 font-semibold shrink-0">
            User Auth{{ tool.user_connected === true ? ' (連携済)' : tool.user_connected === false ? ' (未連携)' : '' }}
          </span>
        </div>
      </div>
    </div>

    <div v-if="filteredTools.length === 0" class="py-12 text-center text-slate-500">
      該当するツールは見つかりませんでした。
    </div>
  </div>
</template>
