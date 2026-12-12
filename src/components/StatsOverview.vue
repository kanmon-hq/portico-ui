<script setup lang="ts">
import { Server, Cpu, Layers, Globe } from '@lucide/vue'
import { KanmonStatCard } from '@kanmon-hq/kanmon-ui'

defineProps<{
  serversCount: number
  toolsCount: number
  builtinToolsCount: number
}>()
</script>

<template>
  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
    <KanmonStatCard
      label="登録済み MCP サーバー"
      :value="serversCount"
      unit="Servers"
      description="SaaS コネクタ &amp; FastMCP"
      accent="purple"
    >
      <template #icon><Server class="w-4 h-4" /></template>
    </KanmonStatCard>

    <KanmonStatCard
      label="公開ツール数 (カタログ)"
      :value="toolsCount"
      unit="Tools"
      description="Gateway 統合ツールマニフェスト"
      accent="emerald"
    >
      <template #icon><Cpu class="w-4 h-4" /></template>
    </KanmonStatCard>

    <KanmonStatCard
      label="FastMCP 内包ツール"
      :value="builtinToolsCount"
      unit="Tools"
      description="社内標準 SaaS 連携"
      accent="cyan"
    >
      <template #icon><Layers class="w-4 h-4" /></template>
    </KanmonStatCard>

    <KanmonStatCard
      label="Gateway エンドポイント"
      value="/v1/sse"
      description="SSE ストリーミング対応"
      accent="indigo"
    >
      <template #icon><Globe class="w-4 h-4" /></template>
    </KanmonStatCard>
  </div>
</template>
