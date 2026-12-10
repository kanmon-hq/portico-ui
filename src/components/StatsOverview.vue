<script setup lang="ts">
import { Server, Cpu, Layers, Globe } from '@lucide/vue'

defineProps<{
  serversCount: number
  toolsCount: number
  builtinToolsCount: number
}>()
</script>

<template>
  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
    <div class="bg-slate-900/80 p-5 rounded-2xl border border-slate-800 shadow-lg">
      <div class="flex items-center justify-between">
        <span class="text-xs font-bold uppercase tracking-wider text-slate-400">登録済み MCP サーバー</span>
        <div class="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
          <Server class="w-4 h-4" />
        </div>
      </div>
      <div class="mt-3 flex items-baseline gap-2">
        <span class="text-2xl sm:text-3xl font-black text-white">{{ serversCount }}</span>
        <span class="text-xs text-slate-500 font-medium">Servers</span>
      </div>
      <p class="mt-1 text-[11px] text-slate-400">SaaS コネクタ &amp; FastMCP</p>
    </div>

    <div class="bg-slate-900/80 p-5 rounded-2xl border border-slate-800 shadow-lg">
      <div class="flex items-center justify-between">
        <span class="text-xs font-bold uppercase tracking-wider text-slate-400">公開ツール数 (カタログ)</span>
        <div class="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
          <Cpu class="w-4 h-4" />
        </div>
      </div>
      <div class="mt-3 flex items-baseline gap-2">
        <span class="text-2xl sm:text-3xl font-black text-emerald-400">{{ toolsCount }}</span>
        <span class="text-xs text-slate-500 font-medium">Tools</span>
      </div>
      <p class="mt-1 text-[11px] text-slate-400">Gateway 統合ツールマニフェスト</p>
    </div>

    <div class="bg-slate-900/80 p-5 rounded-2xl border border-slate-800 shadow-lg">
      <div class="flex items-center justify-between">
        <span class="text-xs font-bold uppercase tracking-wider text-slate-400">FastMCP 内包ツール</span>
        <div class="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
          <Layers class="w-4 h-4" />
        </div>
      </div>
      <div class="mt-3 flex items-baseline gap-2">
        <span class="text-2xl sm:text-3xl font-black text-cyan-400">{{ builtinToolsCount }}</span>
        <span class="text-xs text-slate-500 font-medium">Tools</span>
      </div>
      <p class="mt-1 text-[11px] text-slate-400">社内標準 SaaS 連携</p>
    </div>

    <div class="bg-slate-900/80 p-5 rounded-2xl border border-slate-800 shadow-lg">
      <div class="flex items-center justify-between">
        <span class="text-xs font-bold uppercase tracking-wider text-slate-400">Gateway エンドポイント</span>
        <div class="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
          <Globe class="w-4 h-4" />
        </div>
      </div>
      <div class="mt-3 flex items-baseline gap-2">
        <span class="text-xl sm:text-2xl font-black font-mono text-indigo-300 truncate">/v1/sse</span>
      </div>
      <p class="mt-1 text-[11px] text-slate-400">SSE ストリーミング対応</p>
    </div>
  </div>
</template>
