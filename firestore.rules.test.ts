/**
 * Security rules verification harness matching security_spec.md ("Dirty Dozen").
 * Designed for execution against the Firebase Emulator Suite with @firebase/rules-unit-testing.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Shadow Field Injection (isAdmin: true)',
    operation: 'create',
    path: '/users/student_1',
    auth: { uid: 'student_1', email: 's1@example.com', email_verified: true },
    payload: { uid: 'student_1', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Identity Spoofing on Profile Create',
    operation: 'create',
    path: '/users/victim_1',
    auth: { uid: 'attacker_1', email: 'a@example.com', email_verified: true },
    payload: { uid: 'victim_1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'PII Blanket Read by Non-Owner',
    operation: 'get',
    path: '/users/victim_1',
    auth: { uid: 'attacker_1', email: 'a@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Unauthorized Users List Scraping',
    operation: 'list',
    path: '/users',
    auth: { uid: 'attacker_1', email: 'a@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Unverified Admin Email Spoof',
    operation: 'list',
    path: '/users',
    auth: { uid: 'spoof_1', email: 'karan9685747@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Backdated Client Timestamp on Create',
    operation: 'create',
    path: '/users/student_1',
    auth: { uid: 'student_1', email: 's1@example.com', email_verified: true },
    payload: { uid: 'student_1', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Immutable createdAt / uid Mutation',
    operation: 'update',
    path: '/users/student_1',
    auth: { uid: 'student_1', email: 's1@example.com', email_verified: true },
    payload: { uid: 'other_uid', createdAt: '2021-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Value Poisoning on readinessScore',
    operation: 'update',
    path: '/users/student_1',
    auth: { uid: 'student_1', email: 's1@example.com', email_verified: true },
    payload: { readinessScore: 999 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Path ID Poisoning on Attempt',
    operation: 'create',
    path: `/users/student_1/attempts/${'a'.repeat(180)}`,
    auth: { uid: 'student_1', email: 's1@example.com', email_verified: true },
    payload: { uid: 'student_1', kind: 'quiz' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Orphaned Attempt Without Parent User Profile',
    operation: 'create',
    path: '/users/ghost_user/attempts/att_1',
    auth: { uid: 'ghost_user', email: 'g@example.com', email_verified: true },
    payload: { uid: 'ghost_user', kind: 'quiz' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Attempt Score Tampering via Update',
    operation: 'update',
    path: '/users/student_1/attempts/att_1',
    auth: { uid: 'student_1', email: 's1@example.com', email_verified: true },
    payload: { earned: 50, pct: 100 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Array Overflow on planDone (> 14 entries)',
    operation: 'update',
    path: '/users/student_1',
    auth: { uid: 'student_1', email: 's1@example.com', email_verified: true },
    payload: { planDone: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 13,
    name: 'Shadow Key / Oversized String inside areaLastPracticed',
    operation: 'update',
    path: '/users/student_1',
    auth: { uid: 'student_1', email: 's1@example.com', email_verified: true },
    payload: {
      areaLastPracticed: {
        A: 'x'.repeat(120),
        B: '',
        C: '',
        D: '',
        E: '',
        F: '',
        G: 'shadow',
      },
    },
    expected: 'PERMISSION_DENIED',
  },
];
