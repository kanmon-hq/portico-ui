import { defineCustomElement } from 'vue'
import PorticoConsoleSFC from './components/PorticoConsole.ce.vue'
import { PorticoApiClient } from './api/client'
import type {
  McpServer,
  McpTool,
  TenantOption,
  RegisterServerInput
} from './types'

// Custom Element の定義
export const PorticoConsoleElement = defineCustomElement(PorticoConsoleSFC)

function injectTailwindProperties() {
  if (typeof document === 'undefined') return
  const attr = 'data-portico-ui-tw-properties'
  if (document.head.querySelector(`style[${attr}]`)) return

  const styles = (PorticoConsoleSFC as { styles?: string[] }).styles
  if (!Array.isArray(styles)) return

  const propertyRules: string[] = []
  const regex = /@property\s+--[^{]+\{[^}]*\}/g
  for (const css of styles) {
    const matches = css.match(regex)
    if (matches) {
      propertyRules.push(...matches)
    }
  }

  if (propertyRules.length > 0) {
    const styleEl = document.createElement('style')
    styleEl.setAttribute(attr, '')
    styleEl.textContent = propertyRules.join('\n')
    document.head.appendChild(styleEl)
  }
}

/**
 * Web Components を登録する関数
 * @param tagName カスタムタグ名 (デフォルト: 'portico-console')
 */
export function registerPorticoUI(tagName = 'portico-console') {
  if (typeof window !== 'undefined') {
    injectTailwindProperties()
    if (!customElements.get(tagName)) {
      customElements.define(tagName, PorticoConsoleElement)
    }
  }
}

// 自動登録
if (typeof window !== 'undefined') {
  registerPorticoUI()
}

export {
  PorticoConsoleSFC,
  PorticoApiClient
}

export type {
  McpServer,
  McpTool,
  TenantOption,
  RegisterServerInput
}

export default registerPorticoUI
