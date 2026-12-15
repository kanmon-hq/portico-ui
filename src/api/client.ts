import { createApiClient } from '@kanmon-hq/kanmon-ui'
import type {
  AdminServerListResponse,
  AdminTenantSummary,
  McpServer,
  McpTool,
  RegisterServerInput,
  UserCredentialStatus
} from '../types'

export class PorticoApiClient {
  private api: ReturnType<typeof createApiClient>

  constructor(options?: { baseUrl?: string; apiPrefix?: string; adminToken?: string; userId?: string }) {
    this.api = createApiClient({
      baseUrl: options?.baseUrl,
      apiPrefix: options?.apiPrefix ?? '/v1',
      adminToken: options?.adminToken,
      adminHeaderName: 'X-Admin-Secret',
      defaultHeaders: options?.userId ? { 'X-User-ID': options.userId } : undefined
    })
  }

  public setBaseUrl(url: string) {
    this.api.setBaseUrl(url)
  }

  public setApiPrefix(prefix: string) {
    this.api.setApiPrefix(prefix || '/v1')
  }

  public setAdminToken(token?: string) {
    this.api.setAdminToken(token)
  }

  public setUserId(userId?: string) {
    this.api.setDefaultHeader('X-User-ID', userId || undefined)
  }

  async checkHealth(): Promise<{ status: string }> {
    return this.api.checkHealth<{ status: string }>(['/livez'])
  }

  // ─── Admin API (/v1/admin/* — Tollgate / Kura 統一) ────────────────────

  async fetchServersPage(options?: {
    tenantId?: string
    userId?: string
    limit?: number
    cursor?: string
  }): Promise<{ servers: McpServer[]; nextCursor?: string | null }> {
    const params = new URLSearchParams()
    if (options?.tenantId) params.set('tenant_id', options.tenantId)
    if (options?.userId) params.set('user_id', options.userId)
    if (options?.limit) params.set('limit', String(options.limit))
    if (options?.cursor) params.set('cursor', options.cursor)
    const query = params.toString() ? `?${params.toString()}` : ''

    const data = await this.api.request<AdminServerListResponse | McpServer[]>(`/admin/servers${query}`, {
      userId: options?.userId
    })
    if (Array.isArray(data)) {
      return { servers: data, nextCursor: null }
    }
    return {
      servers: Array.isArray(data?.servers) ? data.servers : [],
      nextCursor: data?.next_cursor ?? null
    }
  }

  async fetchServers(
    options?: string | { tenantId?: string; userId?: string; limit?: number; cursor?: string }
  ): Promise<McpServer[]> {
    const opts = typeof options === 'string' ? { tenantId: options } : (options ?? {})
    const res = await this.fetchServersPage({ limit: 500, ...opts })
    return res.servers
  }

  async fetchAllServers(tenantIds?: string[]): Promise<McpServer[]> {
    if (tenantIds && tenantIds.length === 1) {
      return this.fetchServers(tenantIds[0])
    }
    const collected: McpServer[] = []
    let cursor: string | undefined
    for (let page = 0; page < 50; page++) {
      const res = await this.fetchServersPage({ limit: 500, cursor })
      collected.push(...res.servers)
      if (!res.nextCursor) break
      cursor = res.nextCursor
    }
    if (tenantIds && tenantIds.length > 1) {
      const allowed = new Set(tenantIds)
      return collected.filter((s) => !s.tenant_id || allowed.has(s.tenant_id))
    }
    return collected
  }

  async fetchTenants(): Promise<AdminTenantSummary[]> {
    const data = await this.api.request<{ tenants?: AdminTenantSummary[] } | AdminTenantSummary[]>('/admin/tenants')
    if (Array.isArray(data)) return data
    return Array.isArray(data?.tenants) ? data.tenants : []
  }

  async fetchTools(tenantId?: string, userId?: string): Promise<McpTool[]> {
    const params = new URLSearchParams()
    if (tenantId) params.set('tenant_id', tenantId)
    if (userId) params.set('user_id', userId)
    const query = params.toString() ? `?${params.toString()}` : ''
    const data = await this.api.request<McpTool[]>(`/admin/tools${query}`, { userId })
    return Array.isArray(data) ? data : []
  }

  async fetchAllTools(tenantIds?: string[]): Promise<McpTool[]> {
    if (tenantIds && tenantIds.length === 1) {
      return this.fetchTools(tenantIds[0])
    }
    const all = await this.fetchTools()
    if (tenantIds && tenantIds.length > 1) {
      const allowed = new Set(tenantIds)
      return all.filter((t) => !t.tenant_id || allowed.has(t.tenant_id))
    }
    return all
  }

  async registerServer(tenantId: string, payload: RegisterServerInput): Promise<McpServer> {
    return this.api.request<McpServer>('/admin/servers', {
      method: 'POST',
      body: JSON.stringify({ ...payload, tenant_id: tenantId })
    })
  }

  async updateServer(tenantId: string, serverId: string, payload: Partial<RegisterServerInput>): Promise<McpServer> {
    return this.api.request<McpServer>(
      `/admin/servers/${encodeURIComponent(tenantId)}/${encodeURIComponent(serverId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload)
      }
    )
  }

  async deleteServer(tenantId: string, serverId: string): Promise<void> {
    await this.api.request(`/admin/servers/${encodeURIComponent(tenantId)}/${encodeURIComponent(serverId)}`, {
      method: 'DELETE'
    })
  }

  async syncTools(tenantId?: string): Promise<{ status: string; tenant_id?: string | null; tools_count: number }> {
    const query = tenantId ? `?tenant_id=${encodeURIComponent(tenantId)}` : ''
    return this.api.request(`/admin/tools/sync${query}`, { method: 'POST' })
  }

  async deleteTenant(tenantId: string): Promise<{ status: string; tenant_id: string; deleted_count: number }> {
    return this.api.request(`/admin/tenants/${encodeURIComponent(tenantId)}`, { method: 'DELETE' })
  }

  async deleteUserCredentials(
    tenantId: string,
    userId: string
  ): Promise<{ status: string; tenant_id: string; user_id: string; deleted_count: number }> {
    return this.api.request(
      `/admin/tenants/${encodeURIComponent(tenantId)}/users/${encodeURIComponent(userId)}`,
      { method: 'DELETE' }
    )
  }

  // ─── User Self-Service API (/v1/servers/{id}/user-credentials & /oauth) ─

  async getUserCredentialStatus(tenantId: string, serverId: string, userId?: string): Promise<UserCredentialStatus> {
    return this.api.request<UserCredentialStatus>(`/servers/${serverId}/user-credentials/status`, { tenantId, userId })
  }

  async upsertUserCredential(
    tenantId: string,
    serverId: string,
    payload: { auth_token?: string; auth_header_name?: string; custom_headers?: Record<string, string>; expires_at?: string },
    userId?: string
  ): Promise<UserCredentialStatus> {
    return this.api.request<UserCredentialStatus>(`/servers/${serverId}/user-credentials`, {
      method: 'PUT',
      tenantId,
      userId,
      body: JSON.stringify(payload)
    })
  }

  async deleteUserCredential(tenantId: string, serverId: string, userId?: string): Promise<void> {
    await this.api.request(`/servers/${serverId}/user-credentials`, { method: 'DELETE', tenantId, userId })
  }

  async startOAuthAuthorize(
    tenantId: string,
    serverId: string,
    redirectUri: string,
    scopes: string[] = [],
    userId?: string
  ): Promise<{ authorize_url: string; state: string; expires_in: number }> {
    return this.api.request(`/servers/${serverId}/oauth/authorize`, {
      method: 'POST',
      tenantId,
      userId,
      body: JSON.stringify({ redirect_uri: redirectUri, scopes })
    })
  }

  async exchangeOAuthCode(
    tenantId: string,
    serverId: string,
    code: string,
    state: string,
    redirectUri?: string,
    userId?: string
  ): Promise<{ status: string; server_id: string; user_id: string; expires_at?: string | null }> {
    return this.api.request(`/servers/${serverId}/oauth/exchange`, {
      method: 'POST',
      tenantId,
      userId,
      body: JSON.stringify({ code, state, redirect_uri: redirectUri })
    })
  }
}
