import { createApiClient, fetchAcrossTenants } from '@kanmon-hq/kanmon-ui'
import type { McpServer, McpTool, RegisterServerInput, UserCredentialStatus } from '../types'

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

  async fetchServers(tenantId: string): Promise<McpServer[]> {
    const data = await this.api.request<McpServer[]>('/servers', { tenantId })
    return Array.isArray(data) ? data : []
  }

  async fetchAllServers(tenantIds: string[]): Promise<McpServer[]> {
    return fetchAcrossTenants(tenantIds, (id) => this.fetchServers(id), (s) => s.id, ['tenant_default'])
  }

  async fetchTools(tenantId: string): Promise<McpTool[]> {
    const data = await this.api.request<McpTool[]>('/tools', { tenantId })
    return Array.isArray(data) ? data : []
  }

  async fetchAllTools(tenantIds: string[]): Promise<McpTool[]> {
    return fetchAcrossTenants(tenantIds, (id) => this.fetchTools(id), (t) => t.name, ['tenant_default'])
  }

  async registerServer(tenantId: string, payload: RegisterServerInput): Promise<any> {
    return this.api.request('/servers', { method: 'POST', tenantId, body: JSON.stringify(payload) })
  }

  async updateServer(tenantId: string, serverId: string, payload: Partial<RegisterServerInput>): Promise<McpServer> {
    return this.api.request<McpServer>(`/servers/${serverId}`, { method: 'PATCH', tenantId, body: JSON.stringify(payload) })
  }

  async deleteServer(tenantId: string, serverId: string): Promise<void> {
    await this.api.request(`/servers/${serverId}`, { method: 'DELETE', tenantId })
  }

  async syncTools(tenantId: string): Promise<any> {
    return this.api.request('/tools/sync', { method: 'POST', tenantId })
  }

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
