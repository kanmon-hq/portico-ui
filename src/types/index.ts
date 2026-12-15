import type { KanmonTenantOption } from '@kanmon-hq/kanmon-ui'

export type TenantOption = KanmonTenantOption

export interface McpServer {
  id: string
  name: string
  url: string
  status: string
  tenant_id?: string
  auth_type?: string
  has_auth?: boolean
  credential_scope?: 'tenant' | 'user'
  scopes?: string[]
  tool_scopes?: Record<string, string[]>
  oauth_discovery?: boolean
  user_connected?: boolean | null
  is_builtin?: boolean
  last_synced_at?: string
}

export interface McpTool {
  name: string
  original_name?: string
  tenant_id?: string
  server_id?: string
  server_name?: string
  app?: string
  description?: string
  parameters?: Record<string, any>
  params_schema?: Record<string, any>
  scopes?: string[]
  is_builtin?: boolean
  requires_user_auth?: boolean
  user_connected?: boolean | null
}

export interface RegisterServerInput {
  name: string
  url: string
  auth_type: string
  credential_scope?: 'tenant' | 'user'
  auth_token?: string
  auth_header_name?: string
  custom_headers?: Record<string, any>
  scopes?: string[]
  tool_scopes?: Record<string, string[]>
  oauth_authorize_url?: string
  oauth_token_url?: string
  oauth_client_id?: string
  oauth_client_secret?: string
  oauth_scopes?: string[]
  oauth_discovery?: boolean
}

export interface UserCredentialStatus {
  server_id: string
  tenant_id: string
  user_id: string
  connected: boolean
  auth_type: string
  auth_flow: 'oauth' | 'manual_token' | 'none'
  expires_at?: string | null
  updated_at?: string | null
}

export interface AdminServerListResponse {
  servers: McpServer[]
  next_cursor?: string | null
}

export interface AdminTenantSummary {
  tenant_id: string
  servers_count: number
}
