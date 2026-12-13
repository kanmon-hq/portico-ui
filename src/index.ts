import { createKanmonElement } from '@kanmon-hq/kanmon-ui'
import PorticoConsoleSFC from './components/PorticoConsole.ce.vue'
import { PorticoApiClient } from './api/client'
import type {
  McpServer,
  McpTool,
  TenantOption,
  RegisterServerInput
} from './types'

const { Element: PorticoConsoleElement, register: registerPorticoUI } = createKanmonElement(PorticoConsoleSFC, {
  defaultTagName: 'portico-console',
  styleAttr: 'data-portico-ui-tw-properties'
})

export {
  PorticoConsoleElement,
  registerPorticoUI,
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
