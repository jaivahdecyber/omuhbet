/**
 * Dirty Dozen Security Test Specification for PigaPlay Tanzania Firestore Rules
 * Verifies that all 12 adversarial payloads fail with PERMISSION_DENIED.
 */

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Unauthenticated read of /users/userA', path: 'users/userA', op: 'get', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Cross-user PII read of /users/userA as userB', path: 'users/userA', op: 'get', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Blanket list on /users', path: 'users', op: 'list', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'UID spoofing on user profile create', path: 'users/userA', op: 'create', payload: { uid: 'userB' }, expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Shadow field injection (isAdmin: true)', path: 'users/userA', op: 'create', payload: { isAdmin: true }, expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Forged createdAt timestamp', path: 'users/userA', op: 'create', payload: { createdAt: '2020-01-01T00:00:00Z' }, expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Immutable uid mutation on update', path: 'users/userA', op: 'update', payload: { uid: 'userB' }, expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Negative balance injection', path: 'users/userA', op: 'update', payload: { balance: -500 }, expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Invalid document ID characters (bet$1)', path: 'users/userA/bets/bet$1', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Empty selections list on bet create', path: 'users/userA/bets/bet1', op: 'create', payload: { selections: [] }, expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Terminal state bypass (won -> open)', path: 'users/userA/bets/bet1', op: 'update', payload: { status: 'open' }, expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Listing /sharedSlips collection to scrape booking codes', path: 'sharedSlips', op: 'list', expected: 'PERMISSION_DENIED' },
];
