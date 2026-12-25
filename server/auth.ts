import crypto from "crypto";
import type { McpRole } from "./mcpGateway.js";

export type AppRole = "admin" | "steward" | "analyst" | "viewer";

export const ALL_APP_ROLES: AppRole[] = ["admin", "steward", "analyst", "viewer"];

export const ALL_MCP_ROLES: McpRole[] = [
  "finance_manager",
  "analyst",
  "restricted_user",
];

export const ALL_APP_TABS = [
  "workspace",
  "catalog",
  "benchmarks",
  "admin",
  "mcp_gateway",
  "system",
  "hitl_execution",
  "schema_drift",
  "type_coercion",
  "entity_resolution",
  "transactional_outbox",
  "protocol_translation",
] as const;

export type AppTabId = (typeof ALL_APP_TABS)[number];

export interface RolePolicy {
  role: AppRole;
  label: string;
  description: string;
  allowedTabs: AppTabId[];
  allowedMcpRoles: McpRole[];
  defaultMcpRole: McpRole;
  canEdit: boolean;
  canManageUsers: boolean;
}

export interface AuthUserPublic {
  username: string;
  displayName: string;
  role: AppRole;
  source: "env" | "setup" | "runtime";
  allowedMcpRoles?: McpRole[];
  defaultMcpRole?: McpRole;
  createdAt: string;
}

interface StoredAuthUser extends AuthUserPublic {
  passwordHash: string;
}

export interface AuthSessionPayload {
  sessionId: string;
  username: string;
  displayName: string;
  role: AppRole;
  isPreview: boolean;
  impersonatedBy?: string;
  issuedAt: number;
  expiresAt: number;
}

export interface EffectiveAuthProfile {
  username: string;
  displayName: string;
  role: AppRole;
  isPreview: boolean;
  impersonatedBy?: string;
  policy: RolePolicy;
  allowedTabs: AppTabId[];
  allowedMcpRoles: McpRole[];
  defaultMcpRole: McpRole;
  canEdit: boolean;
  canManageUsers: boolean;
}

const DEFAULT_ROLE_POLICIES: Record<AppRole, RolePolicy> = {
  admin: {
    role: "admin",
    label: "Administrator",
    description: "Full access to all workbench tabs, Governance, Users & Roles, AI settings, and all MCP personas.",
    allowedTabs: [...ALL_APP_TABS],
    allowedMcpRoles: ["finance_manager", "analyst", "restricted_user"],
    defaultMcpRole: "finance_manager",
    canEdit: true,
    canManageUsers: true,
  },
  steward: {
    role: "steward",
    label: "Data Steward",
    description: "Canonical glossary, overlays, catalog, benchmarks, HITL review, and all MCP personas (no user management or AI settings).",
    allowedTabs: ["workspace", "catalog", "benchmarks", "admin", "mcp_gateway", "hitl_execution"],
    allowedMcpRoles: ["finance_manager", "analyst", "restricted_user"],
    defaultMcpRole: "finance_manager",
    canEdit: true,
    canManageUsers: false,
  },
  analyst: {
    role: "analyst",
    label: "Data Analyst",
    description: "Workspace mapping, catalog reuse, benchmarks, HITL review, and analyst/restricted MCP access only.",
    allowedTabs: ["workspace", "catalog", "benchmarks", "mcp_gateway", "hitl_execution"],
    allowedMcpRoles: ["analyst", "restricted_user"],
    defaultMcpRole: "analyst",
    canEdit: true,
    canManageUsers: false,
  },
  viewer: {
    role: "viewer",
    label: "Viewer (Read-Only)",
    description: "Read-only access to workspace overview, approved catalog, and restricted MCP persona only.",
    allowedTabs: ["workspace", "catalog", "mcp_gateway"],
    allowedMcpRoles: ["restricted_user"],
    defaultMcpRole: "restricted_user",
    canEdit: false,
    canManageUsers: false,
  },
};

const USERNAME_PATTERN = /^[a-z0-9._-]{2,40}$/;
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
const PREVIEW_TOKEN_TTL_MS = 2 * 60 * 60 * 1000;

let runtimeSigningSecret: string | null = null;
function getSigningSecret(): string {
  const fromEnv = process.env.SEMANTRA_AUTH_SIGNING_SECRET?.trim();
  if (fromEnv && fromEnv.length >= 16) return fromEnv;
  if (!runtimeSigningSecret) {
    runtimeSigningSecret = crypto.randomBytes(32).toString("hex");
  }
  return runtimeSigningSecret;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(keyHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function normalizeUsername(raw: unknown): string {
  return typeof raw === "string" ? raw.trim().toLowerCase() : "";
}

function isValidAppRole(raw: unknown): raw is AppRole {
  return typeof raw === "string" && ALL_APP_ROLES.includes(raw as AppRole);
}

function sanitizeMcpRoles(raw: unknown): McpRole[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const filtered = Array.from(
    new Set(raw.filter((r): r is McpRole => typeof r === "string" && ALL_MCP_ROLES.includes(r as McpRole)))
  );
  return filtered.length > 0 ? filtered : undefined;
}

function sanitizeTabs(raw: unknown): AppTabId[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const validSet = new Set<string>(ALL_APP_TABS);
  const filtered = Array.from(
    new Set(raw.filter((t): t is AppTabId => typeof t === "string" && validSet.has(t)))
  );
  return filtered.length > 0 ? filtered : undefined;
}

// Mutable in-memory stores (reset on server restart / Vercel cold start unless set via env vars)
const usersStore = new Map<string, StoredAuthUser>();
const rolePolicies: Record<AppRole, RolePolicy> = {
  admin: { ...DEFAULT_ROLE_POLICIES.admin, allowedTabs: [...DEFAULT_ROLE_POLICIES.admin.allowedTabs], allowedMcpRoles: [...DEFAULT_ROLE_POLICIES.admin.allowedMcpRoles] },
  steward: { ...DEFAULT_ROLE_POLICIES.steward, allowedTabs: [...DEFAULT_ROLE_POLICIES.steward.allowedTabs], allowedMcpRoles: [...DEFAULT_ROLE_POLICIES.steward.allowedMcpRoles] },
  analyst: { ...DEFAULT_ROLE_POLICIES.analyst, allowedTabs: [...DEFAULT_ROLE_POLICIES.analyst.allowedTabs], allowedMcpRoles: [...DEFAULT_ROLE_POLICIES.analyst.allowedMcpRoles] },
  viewer: { ...DEFAULT_ROLE_POLICIES.viewer, allowedTabs: [...DEFAULT_ROLE_POLICIES.viewer.allowedTabs], allowedMcpRoles: [...DEFAULT_ROLE_POLICIES.viewer.allowedMcpRoles] },
};

let envLoadedSignature = "";
let lastDemoUsersWarning: string | null = null;
let lastDemoUsersLoadedCount = 0;

function parseDemoUsersEnv(raw: string): { items: unknown[] | null; warning: string | null } {
  const cleaned = raw
    .replace(/^\uFEFF/, "")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2018\u2019]/g, "'")
    .trim();

  if (!cleaned) {
    return { items: [], warning: null };
  }

  const normalizeParsed = (value: unknown): unknown[] | null => {
    if (Array.isArray(value)) return value;
    if (value && typeof value === "object") return [value];
    return null;
  };

  const tryParse = (candidate: string): { ok: true; value: unknown } | { ok: false } => {
    try {
      return { ok: true, value: JSON.parse(candidate) };
    } catch {
      return { ok: false };
    }
  };

  // Candidate 1: direct JSON
  let candidates: string[] = [cleaned];

  // Candidate 2: unwrap matching outer single/double quotes (common in env/secret UIs)
  if (
    cleaned.length >= 2 &&
    ((cleaned.startsWith("'") && cleaned.endsWith("'")) ||
      (cleaned.startsWith('"') && cleaned.endsWith('"')))
  ) {
    candidates.push(cleaned.slice(1, -1).trim());
  }

  // Candidate 3: unescape \" or \' from double-escaped pastes
  const unescaped = cleaned
    .replace(/\\"/g, '"')
    .replace(/\\'/g, "'")
    .replace(/\\n/g, " ")
    .replace(/\\r/g, " ")
    .trim();
  if (unescaped !== cleaned) {
    candidates.push(unescaped);
    if (
      unescaped.length >= 2 &&
      ((unescaped.startsWith("'") && unescaped.endsWith("'")) ||
        (unescaped.startsWith('"') && unescaped.endsWith('"')))
    ) {
      candidates.push(unescaped.slice(1, -1).trim());
    }
  }

  // Candidate 4: strip trailing commas before } or ]
  const expanded: string[] = [];
  for (const c of candidates) {
    expanded.push(c);
    const noTrailingComma = c.replace(/,\s*([}\]])/g, "$1");
    if (noTrailingComma !== c) expanded.push(noTrailingComma);
  }

  for (const candidate of expanded) {
    const attempt = tryParse(candidate);
    if (!attempt.ok) continue;

    // Handle double-encoded JSON string (e.g. "\"[{...}]\"")
    const unwrapped =
      typeof attempt.value === "string" ? tryParse(attempt.value.trim()) : attempt;
    if (!unwrapped.ok) continue;

    const normalized = normalizeParsed(unwrapped.value);
    if (normalized) {
      return { items: normalized, warning: null };
    }
  }

  // Strictly secret-free structural hint (never logs secret value or fragments)
  const firstChar = cleaned[0];
  const shapeHint =
    firstChar === "["
      ? "starts with '[' but contains malformed JSON"
      : firstChar === "{"
      ? "starts with '{' but contains malformed JSON"
      : firstChar === "'" || firstChar === '"'
      ? "appears wrapped in quotes around invalid JSON"
      : "does not start with '[' or '{' (expected a JSON array of user objects)";

  return {
    items: null,
    warning: `SEMANTRA_DEMO_USERS could not be parsed (${shapeHint}). Expected format: [{"username":"...","password":"<8+ chars>","role":"steward|analyst|viewer"}].`,
  };
}

function loadEnvUsersIfChanged() {
  const adminUserEnv = normalizeUsername(process.env.SEMANTRA_ADMIN_USERNAME) || "admin";
  const adminPassEnv = process.env.SEMANTRA_ADMIN_PASSWORD || "";
  const demoUsersEnv = process.env.SEMANTRA_DEMO_USERS || "";
  const signature = `${adminUserEnv}::${adminPassEnv.length > 0 ? crypto.createHash("sha256").update(adminPassEnv).digest("hex") : ""}::${demoUsersEnv.length > 0 ? crypto.createHash("sha256").update(demoUsersEnv).digest("hex") : ""}`;

  if (signature === envLoadedSignature) return;
  envLoadedSignature = signature;
  lastDemoUsersWarning = null;
  lastDemoUsersLoadedCount = 0;

  // Remove previously loaded env users so updated env takes effect cleanly
  for (const [key, user] of usersStore.entries()) {
    if (user.source === "env") {
      usersStore.delete(key);
    }
  }

  if (demoUsersEnv.trim()) {
    const parsedResult = parseDemoUsersEnv(demoUsersEnv);
    if (!parsedResult.items) {
      lastDemoUsersWarning = parsedResult.warning;
      console.warn(`[auth] ${parsedResult.warning}`);
    } else {
      let skippedCount = 0;
      for (const rawItem of parsedResult.items) {
        const item = rawItem as Record<string, unknown> | null;
        const username = normalizeUsername(item?.username);
        const password = typeof item?.password === "string" ? item.password : "";
        const role = isValidAppRole(item?.role) ? item.role : null;
        if (!USERNAME_PATTERN.test(username) || password.length < 8 || !role) {
          skippedCount++;
          continue;
        }
        const allowedMcpRoles = sanitizeMcpRoles(item?.allowedMcpRoles);
        const rawDefaultMcp = item?.defaultMcpRole as McpRole | undefined;
        const defaultMcpRole =
          allowedMcpRoles && rawDefaultMcp && allowedMcpRoles.includes(rawDefaultMcp)
            ? rawDefaultMcp
            : allowedMcpRoles?.[0];

        usersStore.set(username, {
          username,
          displayName:
            typeof item?.displayName === "string" && item.displayName.trim()
              ? item.displayName.trim()
              : username,
          role,
          source: "env",
          ...(allowedMcpRoles ? { allowedMcpRoles } : {}),
          ...(defaultMcpRole ? { defaultMcpRole } : {}),
          createdAt: new Date().toISOString(),
          passwordHash: hashPassword(password),
        });
        lastDemoUsersLoadedCount++;
      }
      if (skippedCount > 0) {
        lastDemoUsersWarning = `Skipped ${skippedCount} invalid entr${skippedCount === 1 ? "y" : "ies"} in SEMANTRA_DEMO_USERS (username must match 2-40 chars, password min 8 chars, role in admin|steward|analyst|viewer).`;
        console.warn(`[auth] ${lastDemoUsersWarning}`);
      }
    }
  }

  if (adminPassEnv.length >= 8 && USERNAME_PATTERN.test(adminUserEnv)) {
    usersStore.set(adminUserEnv, {
      username: adminUserEnv,
      displayName: "Administrator",
      role: "admin",
      source: "env",
      createdAt: new Date().toISOString(),
      passwordHash: hashPassword(adminPassEnv),
    });
  }
}

export function isEnvAuthConfigured(): boolean {
  loadEnvUsersIfChanged();
  for (const user of usersStore.values()) {
    if (user.source === "env") return true;
  }
  return false;
}

export function isSetupRequired(): boolean {
  loadEnvUsersIfChanged();
  for (const user of usersStore.values()) {
    if (user.role === "admin") return false;
  }
  return true;
}

export function getAuthStatus() {
  const setupRequired = isSetupRequired();
  const envConfigured = isEnvAuthConfigured();
  return {
    authEnabled: true,
    setupRequired,
    envConfigured,
    roles: ALL_APP_ROLES.map((r) => ({
      role: r,
      label: rolePolicies[r].label,
      description: rolePolicies[r].description,
    })),
    mcpRoles: [...ALL_MCP_ROLES],
    allTabs: [...ALL_APP_TABS],
  };
}

function toPublicUser(user: StoredAuthUser): AuthUserPublic {
  return {
    username: user.username,
    displayName: user.displayName,
    role: user.role,
    source: user.source,
    ...(user.allowedMcpRoles ? { allowedMcpRoles: [...user.allowedMcpRoles] } : {}),
    ...(user.defaultMcpRole ? { defaultMcpRole: user.defaultMcpRole } : {}),
    createdAt: user.createdAt,
  };
}

export function claimInitialAdmin(params: {
  username: unknown;
  password: unknown;
  displayName?: unknown;
}): { ok: true; user: AuthUserPublic } | { ok: false; status: number; error: string } {
  loadEnvUsersIfChanged();
  if (!isSetupRequired()) {
    return {
      ok: false,
      status: 409,
      error: "Initial administrator is already configured. Please sign in.",
    };
  }

  const username = normalizeUsername(params.username);
  const password = typeof params.password === "string" ? params.password : "";
  const displayName =
    typeof params.displayName === "string" && params.displayName.trim()
      ? params.displayName.trim().slice(0, 60)
      : "Administrator";

  if (!USERNAME_PATTERN.test(username)) {
    return {
      ok: false,
      status: 400,
      error: "Username must be 2–40 characters using letters, numbers, dot, dash, or underscore.",
    };
  }
  if (password.length < 8) {
    return {
      ok: false,
      status: 400,
      error: "Password must be at least 8 characters long.",
    };
  }

  const created: StoredAuthUser = {
    username,
    displayName,
    role: "admin",
    source: "setup",
    createdAt: new Date().toISOString(),
    passwordHash: hashPassword(password),
  };
  usersStore.set(username, created);
  return { ok: true, user: toPublicUser(created) };
}

export function authenticateUser(
  rawUsername: unknown,
  rawPassword: unknown
): { ok: true; user: AuthUserPublic } | { ok: false; status: number; error: string } {
  loadEnvUsersIfChanged();
  if (isSetupRequired()) {
    return {
      ok: false,
      status: 409,
      error: "Administrator setup has not been completed yet.",
    };
  }

  const username = normalizeUsername(rawUsername);
  const password = typeof rawPassword === "string" ? rawPassword : "";
  if (!username || !password) {
    return { ok: false, status: 400, error: "Username and password are required." };
  }

  const record = usersStore.get(username);
  if (!record || !verifyPassword(password, record.passwordHash)) {
    return { ok: false, status: 401, error: "Invalid username or password." };
  }

  return { ok: true, user: toPublicUser(record) };
}

function signTokenPayload(payload: AuthSessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");
  return `sauth.${encoded}.${sig}`;
}

export function issueAuthToken(
  user: Pick<AuthUserPublic, "username" | "displayName" | "role">,
  options?: { isPreview?: boolean; impersonatedBy?: string }
): { token: string; session: AuthSessionPayload } {
  const now = Date.now();
  const isPreview = Boolean(options?.isPreview);
  const session: AuthSessionPayload = {
    sessionId: `auth_${crypto.randomUUID().slice(0, 12)}`,
    username: user.username,
    displayName: user.displayName,
    role: user.role,
    isPreview,
    ...(isPreview && options?.impersonatedBy ? { impersonatedBy: options.impersonatedBy } : {}),
    issuedAt: now,
    expiresAt: now + (isPreview ? PREVIEW_TOKEN_TTL_MS : TOKEN_TTL_MS),
  };
  return { token: signTokenPayload(session), session };
}

export function verifyAuthHeader(headerValue: string | string[] | undefined): AuthSessionPayload | null {
  const raw = Array.isArray(headerValue) ? headerValue[0] : headerValue;
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed.toLowerCase().startsWith("bearer ")) return null;
  const token = trimmed.slice(7).trim();
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "sauth") return null;

  const [, encoded, providedSig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");

  try {
    const a = Buffer.from(providedSig, "utf8");
    const b = Buffer.from(expectedSig, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as AuthSessionPayload;
    if (!payload || !isValidAppRole(payload.role) || typeof payload.expiresAt !== "number") return null;
    if (Date.now() > payload.expiresAt) return null;
    return payload;
  } catch {
    return null;
  }
}

export function getRolePolicies(): Record<AppRole, RolePolicy> {
  return {
    admin: { ...rolePolicies.admin, allowedTabs: [...rolePolicies.admin.allowedTabs], allowedMcpRoles: [...rolePolicies.admin.allowedMcpRoles] },
    steward: { ...rolePolicies.steward, allowedTabs: [...rolePolicies.steward.allowedTabs], allowedMcpRoles: [...rolePolicies.steward.allowedMcpRoles] },
    analyst: { ...rolePolicies.analyst, allowedTabs: [...rolePolicies.analyst.allowedTabs], allowedMcpRoles: [...rolePolicies.analyst.allowedMcpRoles] },
    viewer: { ...rolePolicies.viewer, allowedTabs: [...rolePolicies.viewer.allowedTabs], allowedMcpRoles: [...rolePolicies.viewer.allowedMcpRoles] },
  };
}

export function getEffectiveAuthProfile(session: AuthSessionPayload): EffectiveAuthProfile {
  loadEnvUsersIfChanged();
  const basePolicy = rolePolicies[session.role];
  const storedUser = !session.isPreview ? usersStore.get(session.username) : undefined;

  const allowedMcpRoles =
    storedUser?.allowedMcpRoles && storedUser.allowedMcpRoles.length > 0
      ? [...storedUser.allowedMcpRoles]
      : [...basePolicy.allowedMcpRoles];

  const candidateDefault = storedUser?.defaultMcpRole || basePolicy.defaultMcpRole;
  const defaultMcpRole = allowedMcpRoles.includes(candidateDefault)
    ? candidateDefault
    : allowedMcpRoles[0] || "restricted_user";

  return {
    username: session.username,
    displayName: session.displayName,
    role: session.role,
    isPreview: session.isPreview,
    ...(session.impersonatedBy ? { impersonatedBy: session.impersonatedBy } : {}),
    policy: {
      ...basePolicy,
      allowedTabs: [...basePolicy.allowedTabs],
      allowedMcpRoles: [...allowedMcpRoles],
      defaultMcpRole,
    },
    allowedTabs: [...basePolicy.allowedTabs],
    allowedMcpRoles,
    defaultMcpRole,
    canEdit: basePolicy.canEdit,
    canManageUsers: basePolicy.canManageUsers && !session.isPreview,
  };
}

export function updateRolePolicy(
  rawPolicies: Record<string, unknown>
): { ok: true; policies: Record<AppRole, RolePolicy> } | { ok: false; status: number; error: string } {
  if (!rawPolicies || typeof rawPolicies !== "object") {
    return { ok: false, status: 400, error: "Invalid policies payload." };
  }

  for (const role of ALL_APP_ROLES) {
    const incoming = rawPolicies[role] as Record<string, unknown> | undefined;
    if (!incoming || typeof incoming !== "object") continue;

    const current = rolePolicies[role];
    const nextTabs = sanitizeTabs(incoming.allowedTabs) ?? current.allowedTabs;
    const nextMcpRoles = sanitizeMcpRoles(incoming.allowedMcpRoles) ?? current.allowedMcpRoles;
    const requestedDefaultMcp = incoming.defaultMcpRole as McpRole | undefined;
    const nextDefaultMcp =
      requestedDefaultMcp && nextMcpRoles.includes(requestedDefaultMcp)
        ? requestedDefaultMcp
        : nextMcpRoles[0];

    // Guardrail: never let admin lock themselves out of Governance ('admin') tab or user management
    const safeTabs =
      role === "admin" && !nextTabs.includes("admin")
        ? ([...nextTabs, "admin"] as AppTabId[])
        : nextTabs;

    rolePolicies[role] = {
      ...current,
      allowedTabs: safeTabs,
      allowedMcpRoles: nextMcpRoles,
      defaultMcpRole: nextDefaultMcp,
      canEdit: role === "admin" ? true : typeof incoming.canEdit === "boolean" ? incoming.canEdit : current.canEdit,
      canManageUsers: role === "admin" ? true : false,
    };
  }

  return { ok: true, policies: getRolePolicies() };
}

export function listUsersPublic(): AuthUserPublic[] {
  loadEnvUsersIfChanged();
  return Array.from(usersStore.values())
    .map(toPublicUser)
    .sort((a, b) => a.username.localeCompare(b.username));
}

export function upsertRuntimeUser(params: {
  username: unknown;
  password?: unknown;
  displayName?: unknown;
  role: unknown;
  allowedMcpRoles?: unknown;
  defaultMcpRole?: unknown;
}): { ok: true; user: AuthUserPublic } | { ok: false; status: number; error: string } {
  loadEnvUsersIfChanged();
  const username = normalizeUsername(params.username);
  if (!USERNAME_PATTERN.test(username)) {
    return {
      ok: false,
      status: 400,
      error: "Username must be 2–40 characters using letters, numbers, dot, dash, or underscore.",
    };
  }
  if (!isValidAppRole(params.role)) {
    return { ok: false, status: 400, error: "Invalid role. Expected admin, steward, analyst, or viewer." };
  }

  const existing = usersStore.get(username);
  if (existing?.source === "env") {
    return {
      ok: false,
      status: 409,
      error: "Environment-managed users cannot be modified in the UI. Update SEMANTRA_DEMO_USERS / SEMANTRA_ADMIN_PASSWORD instead.",
    };
  }

  const password = typeof params.password === "string" ? params.password : "";
  if (!existing && password.length < 8) {
    return { ok: false, status: 400, error: "Password must be at least 8 characters long for a new user." };
  }
  if (existing && password.length > 0 && password.length < 8) {
    return { ok: false, status: 400, error: "New password must be at least 8 characters long." };
  }

  const allowedMcpRoles = sanitizeMcpRoles(params.allowedMcpRoles);
  const rawDefaultMcp = params.defaultMcpRole as McpRole | undefined;
  const defaultMcpRole =
    allowedMcpRoles && rawDefaultMcp && allowedMcpRoles.includes(rawDefaultMcp)
      ? rawDefaultMcp
      : allowedMcpRoles?.[0];

  const displayName =
    typeof params.displayName === "string" && params.displayName.trim()
      ? params.displayName.trim().slice(0, 60)
      : existing?.displayName || username;

  const updated: StoredAuthUser = {
    username,
    displayName,
    role: params.role,
    source: existing?.source || "runtime",
    ...(allowedMcpRoles ? { allowedMcpRoles } : {}),
    ...(defaultMcpRole ? { defaultMcpRole } : {}),
    createdAt: existing?.createdAt || new Date().toISOString(),
    passwordHash: password.length >= 8 ? hashPassword(password) : existing!.passwordHash,
  };

  usersStore.set(username, updated);
  return { ok: true, user: toPublicUser(updated) };
}

export function deleteRuntimeUser(
  rawUsername: string,
  actingUsername: string
): { ok: true } | { ok: false; status: number; error: string } {
  loadEnvUsersIfChanged();
  const username = normalizeUsername(rawUsername);
  const existing = usersStore.get(username);
  if (!existing) {
    return { ok: false, status: 404, error: "User not found." };
  }
  if (existing.source === "env") {
    return {
      ok: false,
      status: 409,
      error: "Environment-managed users cannot be deleted from the UI.",
    };
  }
  if (username === actingUsername) {
    return { ok: false, status: 400, error: "You cannot delete your own active session account." };
  }
  if (existing.role === "admin") {
    const remainingAdmins = Array.from(usersStore.values()).filter(
      (u) => u.role === "admin" && u.username !== username
    );
    if (remainingAdmins.length === 0) {
      return { ok: false, status: 400, error: "Cannot delete the last remaining administrator account." };
    }
  }

  usersStore.delete(username);
  return { ok: true };
}
