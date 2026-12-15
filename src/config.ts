import { resolveKanmonWindowConfig } from '@kanmon-hq/kanmon-ui'

declare global {
  interface Window {
    __PORTICO_CONFIG__?: {
      apiBaseUrl?: string
      apiPrefix?: string
      adminToken?: string
      tenantId?: string
      userId?: string
      tenantsJson?: string
    }
  }
}

function getConfig() {
  return resolveKanmonWindowConfig('__PORTICO_CONFIG__', {
    apiBaseUrl: typeof import.meta !== 'undefined' ? import.meta.env?.VITE_PORTICO_API_BASE_URL : undefined,
    apiPrefix: typeof import.meta !== 'undefined' ? import.meta.env?.VITE_PORTICO_API_PREFIX : undefined,
    adminToken: typeof import.meta !== 'undefined' ? import.meta.env?.VITE_PORTICO_ADMIN_TOKEN : undefined,
    tenantId: typeof import.meta !== 'undefined' ? import.meta.env?.VITE_PORTICO_TENANT_ID : undefined,
    userId: typeof import.meta !== 'undefined' ? import.meta.env?.VITE_PORTICO_USER_ID : undefined,
    tenantsJson: undefined
  })
}

export const getDefaultApiBaseUrl = () => getConfig().apiBaseUrl
export const getDefaultApiPrefix = () => getConfig().apiPrefix || '/v1'
export const getDefaultAdminToken = () => getConfig().adminToken
export const getDefaultTenantId = () => getConfig().tenantId
export const getDefaultUserId = () => getConfig().userId
export const getDefaultTenantsJson = () => getConfig().tenantsJson
