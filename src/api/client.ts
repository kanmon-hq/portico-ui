import type { McpServer, McpTool, RegisterServerInput, UserCredentialStatus } from '../types'

export class PorticoApiClient {
  private baseUrl: string
  private apiPrefix: string
  private adminToken?: string
  private userId?: string

  constructor(options?: { baseUrl?: string; apiPrefix?: string; adminToken?: string; userId?: string }) {
    this.baseUrl = (options?.baseUrl || '').replace(/\/$/, '')
    this.apiPrefix = (options?.apiPrefix ?? '/v1').replace(/\/$/, '')
    this.adminToken = options?.adminToken
    this.userId = options?.userId
  }

  public setBaseUrl(url: string) {
    this.baseUrl = (url || '').replace(/\/$/, '')
  }

  public setApiPrefix(prefix: string) {
    this.apiPrefix = (prefix ?? '/v1').replace(/\/$/, '')
  }

  public setAdminToken(token?: string) {
    this.adminToken = token
  }

  public setUserId(userId?: string) {
    this.userId = userId
  }

  async checkHealth(): Promise<{ status: string }> {
    return this.request<{ status: string }>('/livez')
  }

  private async request<T>(path: string, options: RequestInit & { tenantId?: string; userId?: string } = {}): Promise<T> {
    const url = `${this.baseUrl}${path}`
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...((options.headers as Record<string, string>) || {})
    }

    if (this.adminToken) {
      headers['Authorization'] = `Bearer ${this.adminToken}`
      headers['X-Admin-Secret'] = this.adminToken
    }

    if (options.tenantId) {
      headers['X-Tenant-ID'] = options.tenantId
    }

    const effUserId = options.userId || this.userId
    if (effUserId) {
      headers['X-User-ID'] = effUserId
    }

    const res = await fetch(url, {
      ...options,
      headers
    })

    if (!res.ok) {
      let errMsg = `HTTP Error: ${res.status} ${res.statusText}`
      try {
        const errorJson = await res.json()
        errMsg = errorJson.message || errorJson.error || errorJson.detail || errMsg
      } catch {
        // fallback
      }
      throw new Error(errMsg)
    }

    if (res.status === 204) {
      return {} as T
    }

    return (await res.json()) as T
  }

  async fetchServers(tenantId: string): Promise<McpServer[]> {
    const data = await this.request<McpServer[]>(`${this.apiPrefix}/servers`, { tenantId })
    return Array.isArray(data) ? data : []
  }

  async fetchAllServers(tenantIds: string[]): Promise<McpServer[]> {
    const ids = tenantIds && tenantIds.length > 0 ? tenantIds : ['tenant_default']
    const results = await Promise.allSettled(
      ids.map((tId) => this.fetchServers(tId))
    )
    const allServers: McpServer[] = []
    const seen = new Set<string>()
    for (const res of results) {
      if (res.status === 'fulfilled' && Array.isArray(res.value)) {
        for (const s of res.value) {
          if (!seen.has(s.id)) {
            seen.add(s.id)
            allServers.push(s)
          }
        }
      }
    }
    return allServers
  }

  async fetchTools(tenantId: string): Promise<McpTool[]> {
    const data = await this.request<McpTool[]>(`${this.apiPrefix}/tools`, { tenantId })
    return Array.isArray(data) ? data : []
  }

  async fetchAllTools(tenantIds: string[]): Promise<McpTool[]> {
    const ids = tenantIds && tenantIds.length > 0 ? tenantIds : ['tenant_default']
    const results = await Promise.allSettled(
      ids.map((tId) => this.fetchTools(tId))
    )
    const allTools: McpTool[] = []
    const seen = new Set<string>()
    for (const res of results) {
      if (res.status === 'fulfilled' && Array.isArray(res.value)) {
        for (const t of res.value) {
          if (!seen.has(t.name)) {
            seen.add(t.name)
            allTools.push(t)
          }
        }
      }
    }
    return allTools
  }

  async registerServer(tenantId: string, payload: RegisterServerInput): Promise<any> {
    return this.request(`${this.apiPrefix}/servers`, {
      method: 'POST',
      tenantId,
      body: JSON.stringify(payload)
    })
  }

  async updateServer(tenantId: string, serverId: string, payload: Partial<RegisterServerInput>): Promise<McpServer> {
    return this.request<McpServer>(`${this.apiPrefix}/servers/${serverId}`, {
      method: 'PATCH',
      tenantId,
      body: JSON.stringify(payload)
    })
  }

  async deleteServer(tenantId: string, serverId: string): Promise<void> {
    await this.request(`${this.apiPrefix}/servers/${serverId}`, {
      method: 'DELETE',
      tenantId
    })
  }

  async syncTools(tenantId: string): Promise<any> {
    return this.request(`${this.apiPrefix}/tools/sync`, {
      method: 'POST',
      tenantId
    })
  }

  async getUserCredentialStatus(tenantId: string, serverId: string, userId?: string): Promise<UserCredentialStatus> {
    return this.request<UserCredentialStatus>(`${this.apiPrefix}/servers/${serverId}/user-credentials/status`, {
      tenantId,
      userId
    })
  }

  async upsertUserCredential(
    tenantId: string,
    serverId: string,
    payload: { auth_token?: string; auth_header_name?: string; custom_headers?: Record<string, string>; expires_at?: string },
    userId?: string
  ): Promise<UserCredentialStatus> {
    return this.request<UserCredentialStatus>(`${this.apiPrefix}/servers/${serverId}/user-credentials`, {
      method: 'PUT',
      tenantId,
      userId,
      body: JSON.stringify(payload)
    })
  }

  async deleteUserCredential(tenantId: string, serverId: string, userId?: string): Promise<void> {
    await this.request(`${this.apiPrefix}/servers/${serverId}/user-credentials`, {
      method: 'DELETE',
      tenantId,
      userId
    })
  }

  async startOAuthAuthorize(
    tenantId: string,
    serverId: string,
    redirectUri: string,
    scopes: string[] = [],
    userId?: string
  ): Promise<{ authorize_url: string; state: string; expires_in: number }> {
    return this.request(`${this.apiPrefix}/servers/${serverId}/oauth/authorize`, {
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
    return this.request(`${this.apiPrefix}/servers/${serverId}/oauth/exchange`, {
      method: 'POST',
      tenantId,
      userId,
      body: JSON.stringify({ code, state, redirect_uri: redirectUri })
    })
  }
}
