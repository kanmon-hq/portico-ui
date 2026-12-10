<script setup lang="ts">
import { Layers, Network, ShieldCheck } from '@lucide/vue'
</script>

<template>
  <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
    <div class="bg-slate-900/60 rounded-2xl border border-slate-800 p-5 space-y-3">
      <div class="flex items-center gap-2 text-purple-400">
        <Network class="w-5 h-5" />
        <h3 class="font-bold text-white text-sm">FastMCP Gateway Hub</h3>
      </div>
      <p class="text-xs text-slate-400 leading-relaxed">
        社内SaaS・外部FastMCPツールへのルーティング、動的マニフェスト集約、リバースプロキシ連携を一元化します。
      </p>
    </div>

    <div class="bg-slate-900/60 rounded-2xl border border-slate-800 p-5 space-y-3">
      <div class="flex items-center gap-2 text-indigo-400">
        <ShieldCheck class="w-5 h-5" />
        <h3 class="font-bold text-white text-sm">セキュア認証 &amp; 個人データ分離</h3>
      </div>
      <p class="text-xs text-slate-400 leading-relaxed">
        テナント共有トークンとユーザー個別資格情報 (OAuth 2.1 Discovery / PAT) を封筒暗号化で厳密分離し、最小権限でツール実行を制御します。
      </p>
    </div>

    <div class="bg-slate-900/60 rounded-2xl border border-slate-800 p-5 space-y-3">
      <div class="flex items-center gap-2 text-cyan-400">
        <Layers class="w-5 h-5" />
        <h3 class="font-bold text-white text-sm">Streamable HTTP / SSE</h3>
      </div>
      <p class="text-xs text-slate-400 leading-relaxed">
        Streamable HTTP および Server-Sent Events を介した双方向 MCP プロトコル通信に対応し、二段キャッシュで高速に応答します。
      </p>
    </div>
  </div>
</template>
