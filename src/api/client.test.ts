import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { PorticoApiClient } from './client'

function mockFetchSequence(responses: Array<{ body: unknown; status?: number }>) {
  const fn = vi.fn()
  for (const r of responses) {
    const status = r.status ?? 200
    fn.mockResolvedValueOnce({
      ok: status >= 200 && status < 300,
      status,
      statusText: status === 200 ? 'OK' : 'Error',
      json: async () => r.body
    })
  }
  return fn
}

describe('PorticoApiClient', () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    vi.restoreAllMocks()
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  it('fetchAllServers follows next_cursor pagination and sends Bearer + X-Admin-Secret', async () => {
    const fetchMock = mockFetchSequence([
      {
        body: {
          servers: [{ id: 's1', tenant_id: 't1', name: 'One', url: 'https://one.example.com/mcp', status: 'active' }],
          next_cursor: 'cur-2'
        }
      },
      {
        body: {
          servers: [{ id: 's2', tenant_id: 't2', name: 'Two', url: 'https://two.example.com/mcp', status: 'active' }],
          next_cursor: null
        }
      }
    ])
    globalThis.fetch = fetchMock as any

    const client = new PorticoApiClient({ baseUrl: 'http://localhost:8001', adminToken: 'adm-secret' })
    const all = await client.fetchAllServers()

    expect(all.map((s) => s.id)).toEqual(['s1', 's2'])
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      'http://localhost:8001/v1/admin/servers?limit=500',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer adm-secret',
          'X-Admin-Secret': 'adm-secret'
        })
      })
    )
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'http://localhost:8001/v1/admin/servers?limit=500&cursor=cur-2',
      expect.any(Object)
    )
  })

  it('fetchTenants, registerServer, deleteServer, and syncTools call /v1/admin/* endpoints', async () => {
    const fetchMock = mockFetchSequence([
      { body: { tenants: [{ tenant_id: 't1', servers_count: 2 }] } },
      { body: { id: 'ext-1', tenant_id: 't1', name: 'Notion', url: 'https://mcp.notion.com/mcp', status: 'active' }, status: 201 },
      { body: { status: 'success', id: 'ext-1' } },
      { body: { status: 'success', tenant_id: 't1', tools_count: 5 } }
    ])
    globalThis.fetch = fetchMock as any

    const client = new PorticoApiClient({ baseUrl: 'http://localhost:8001', adminToken: 'adm-secret' })
    const tenants = await client.fetchTenants()
    expect(tenants).toEqual([{ tenant_id: 't1', servers_count: 2 }])

    await client.registerServer('t1', { name: 'Notion', url: 'https://mcp.notion.com/mcp', auth_type: 'none' })
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'http://localhost:8001/v1/admin/servers',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ name: 'Notion', url: 'https://mcp.notion.com/mcp', auth_type: 'none', tenant_id: 't1' })
      })
    )

    await client.deleteServer('t1', 'ext-1')
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      'http://localhost:8001/v1/admin/servers/t1/ext-1',
      expect.objectContaining({ method: 'DELETE' })
    )

    const syncRes = await client.syncTools('t1')
    expect(syncRes.tools_count).toBe(5)
    expect(fetchMock).toHaveBeenNthCalledWith(
      4,
      'http://localhost:8001/v1/admin/tools/sync?tenant_id=t1',
      expect.objectContaining({ method: 'POST' })
    )
  })

  it('user self-service credential and OAuth methods target /v1/servers/* with tenant and user headers', async () => {
    const fetchMock = mockFetchSequence([
      { body: { server_id: 'ext-1', tenant_id: 't1', user_id: 'u1', connected: true, auth_type: 'bearer', auth_flow: 'manual_token' } },
      { body: { authorize_url: 'https://idp.example.com/auth', state: 'st-1', expires_in: 600 } }
    ])
    globalThis.fetch = fetchMock as any

    const client = new PorticoApiClient({ baseUrl: 'http://localhost:8001', adminToken: 'adm-secret', userId: 'u1' })
    await client.upsertUserCredential('t1', 'ext-1', { auth_token: 'pat-123' }, 'u1')
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      'http://localhost:8001/v1/servers/ext-1/user-credentials',
      expect.objectContaining({
        method: 'PUT',
        headers: expect.objectContaining({ 'X-Tenant-ID': 't1', 'X-User-ID': 'u1' })
      })
    )

    const auth = await client.startOAuthAuthorize('t1', 'ext-1', 'http://localhost:5173/', ['read'], 'u1')
    expect(auth.state).toBe('st-1')
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'http://localhost:8001/v1/servers/ext-1/oauth/authorize',
      expect.objectContaining({ method: 'POST' })
    )
  })
})
