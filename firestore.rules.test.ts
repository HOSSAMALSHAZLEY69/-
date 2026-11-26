/**
 * Security Rules Verification Specification for Prompt Vault Analytics
 * Maps the 12 adversarial payloads from security_spec.md to expected rule outcomes.
 */

export interface RuleTestCase {
  id: number;
  name: string;
  actor: 'unauthenticated' | 'userA' | 'userB' | 'unverifiedAdmin' | 'verifiedAdmin';
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'ALLOW' | 'DENY';
}

export const DIRTY_DOZEN_RULE_TESTS: RuleTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated read of app_users',
    actor: 'unauthenticated',
    operation: 'get',
    path: '/app_users/userA',
    expected: 'DENY',
  },
  {
    id: 2,
    name: 'Cross-user PII peek on app_users',
    actor: 'userA',
    operation: 'get',
    path: '/app_users/userB',
    expected: 'DENY',
  },
  {
    id: 3,
    name: 'Non-admin list of app_users',
    actor: 'userA',
    operation: 'list',
    path: '/app_users',
    expected: 'DENY',
  },
  {
    id: 4,
    name: 'Unverified email token claiming admin',
    actor: 'unverifiedAdmin',
    operation: 'list',
    path: '/app_users',
    expected: 'DENY',
  },
  {
    id: 5,
    name: 'Client privilege escalation write to admins',
    actor: 'userA',
    operation: 'create',
    path: '/admins/userA',
    payload: { uid: 'userA', role: 'admin' },
    expected: 'DENY',
  },
  {
    id: 6,
    name: 'Impersonated uid mismatch on create',
    actor: 'userA',
    operation: 'create',
    path: '/app_users/userA',
    payload: { uid: 'userB', visitCount: 1 },
    expected: 'DENY',
  },
  {
    id: 7,
    name: 'Timestamp backdating on create',
    actor: 'userA',
    operation: 'create',
    path: '/app_users/userA',
    payload: { uid: 'userA', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'DENY',
  },
  {
    id: 8,
    name: 'Immutable createdAt tampering on update',
    actor: 'userA',
    operation: 'update',
    path: '/app_users/userA',
    payload: { createdAt: '2021-01-01T00:00:00Z' },
    expected: 'DENY',
  },
  {
    id: 9,
    name: 'Visit count inflation attack',
    actor: 'userA',
    operation: 'update',
    path: '/app_users/userA',
    payload: { visitCount: 9999 },
    expected: 'DENY',
  },
  {
    id: 10,
    name: 'Extra field injection on app_users',
    actor: 'userA',
    operation: 'create',
    path: '/app_users/userA',
    payload: { uid: 'userA', role: 'admin' },
    expected: 'DENY',
  },
  {
    id: 11,
    name: 'Oversized displayName or invalid dateKey',
    actor: 'userA',
    operation: 'create',
    path: '/usage_sessions/sess_1',
    payload: { uid: 'userA', dateKey: 'not-a-date', language: 'ar', platform: 'mobile' },
    expected: 'DENY',
  },
  {
    id: 12,
    name: 'Mutation or deletion of append-only usage_sessions',
    actor: 'userA',
    operation: 'delete',
    path: '/usage_sessions/sess_1',
    expected: 'DENY',
  },
  {
    id: 13,
    name: 'Verified admin listing app_users for analytics dashboard',
    actor: 'verifiedAdmin',
    operation: 'list',
    path: '/app_users',
    expected: 'ALLOW',
  },
];
