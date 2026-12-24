export type AppRole = 'admin' | 'steward' | 'analyst' | 'viewer';
export type McpRole = 'finance_manager' | 'analyst' | 'restricted_user';

export const ALL_APP_ROLES: AppRole[] = ['admin', 'steward', 'analyst', 'viewer'];
export const ALL_MCP_ROLES: McpRole[] = ['finance_manager', 'analyst', 'restricted_user'];

export interface AppTabMeta {
  id: string;
  label: string;
  group: 'Core Workbench' | 'Architecture Studios';
}

export const APP_TAB_CATALOG: AppTabMeta[] = [
  { id: 'workspace', label: 'Workspace', group: 'Core Workbench' },
  { id: 'catalog', label: 'Catalog', group: 'Core Workbench' },
  { id: 'benchmarks', label: 'Benchmarks', group: 'Core Workbench' },
  { id: 'admin', label: 'Governance', group: 'Core Workbench' },
  { id: 'mcp_gateway', label: 'MCP Gateway', group: 'Core Workbench' },
  { id: 'system', label: 'AI & System Settings', group: 'Core Workbench' },
  { id: 'hitl_execution', label: 'HITL Execution Console', group: 'Architecture Studios' },
  { id: 'schema_drift', label: 'Schema Drift Studio', group: 'Architecture Studios' },
  { id: 'type_coercion', label: 'Type Coercion Studio', group: 'Architecture Studios' },
  { id: 'entity_resolution', label: 'Entity Resolution', group: 'Architecture Studios' },
  { id: 'transactional_outbox', label: 'Transactional Outbox', group: 'Architecture Studios' },
  { id: 'protocol_translation', label: 'Multi-Protocol Studio', group: 'Architecture Studios' },
];

export const MCP_ROLE_LABELS: Record<McpRole, string> = {
  finance_manager: 'Finance Manager',
  analyst: 'Data Analyst',
  restricted_user: 'Restricted User',
};

export const APP_ROLE_LABELS: Record<AppRole, string> = {
  admin: 'Admin',
  steward: 'Steward',
  analyst: 'Analyst',
  viewer: 'Viewer',
};

export interface RolePolicy {
  role: AppRole;
  label: string;
  description: string;
  allowedTabs: string[];
  allowedMcpRoles: McpRole[];
  defaultMcpRole: McpRole;
  canEdit: boolean;
  canManageUsers: boolean;
}

export interface AuthUserPublic {
  username: string;
  displayName: string;
  role: AppRole;
  source: 'env' | 'setup' | 'runtime';
  allowedMcpRoles?: McpRole[];
  defaultMcpRole?: McpRole;
  createdAt: string;
}

export interface EffectiveAuthProfile {
  username: string;
  displayName: string;
  role: AppRole;
  isPreview: boolean;
  impersonatedBy?: string;
  policy: RolePolicy;
  allowedTabs: string[];
  allowedMcpRoles: McpRole[];
  defaultMcpRole: McpRole;
  canEdit: boolean;
  canManageUsers: boolean;
}

export interface AuthStatusResponse {
  authEnabled: boolean;
  setupRequired: boolean;
  envConfigured: boolean;
  roles: Array<{ role: AppRole; label: string; description: string }>;
  mcpRoles: McpRole[];
  allTabs: string[];
}

// Strictly in-memory token store (never persisted to localStorage or sessionStorage)
let inMemoryAuthToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function setAuthToken(token: string | null) {
  inMemoryAuthToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryAuthToken;
}

export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

function isSameOriginApiPath(input: RequestInfo | URL): string | null {
  try {
    const rawUrl =
      typeof input === 'string'
        ? input
        : input instanceof URL
        ? input.toString()
        : input.url;
    const parsed = new URL(rawUrl, window.location.origin);
    if (parsed.origin !== window.location.origin) return null;
    if (!parsed.pathname.startsWith('/api/')) return null;
    return parsed.pathname;
  } catch {
    return null;
  }
}

export async function authFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const apiPath = isSameOriginApiPath(input);
  const headers = new Headers(
    init?.headers ?? (input instanceof Request ? input.headers : undefined)
  );
  if (apiPath !== null && inMemoryAuthToken && !headers.has('X-Semantra-Auth')) {
    headers.set('X-Semantra-Auth', `Bearer ${inMemoryAuthToken}`);
  }

  const response = await globalThis.fetch(input, { ...init, headers });

  // Clear session only for non-auth protected API routes returning 401
  if (
    response.status === 401 &&
    apiPath !== null &&
    !apiPath.startsWith('/api/auth/') &&
    apiPath !== '/api/health' &&
    inMemoryAuthToken !== null
  ) {
    unauthorizedHandler?.();
  }

  return response;
}

export async function parseAuthJson<T = any>(res: Response, fallbackMsg: string): Promise<T> {
  const text = await res.text();
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(`${fallbackMsg} (HTTP ${res.status})`);
  }
  const data = text ? JSON.parse(text) : {};
  if (!res.ok) {
    throw new Error(data?.error || `${fallbackMsg} (HTTP ${res.status})`);
  }
  return data as T;
}
