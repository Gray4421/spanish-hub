/**
 * Payload-First Security TDD specification for Dirty Dozen attack payloads.
 * Expected result for every payload below: PERMISSION_DENIED.
 */
export const DIRTY_DOZEN_PAYLOADS = [
  { name: '1. Unauthenticated read on /users/userA', path: '/users/userA', auth: null, op: 'get' },
  { name: '2. Cross-user PII read by userB on /users/userA', path: '/users/userA', auth: { uid: 'userB', email_verified: true }, op: 'get' },
  { name: '3. Blanket list on /users', path: '/users', auth: { uid: 'userA', email_verified: true }, op: 'list' },
  {
    name: '4. Unverified email profile creation',
    path: '/users/userA',
    auth: { uid: 'userA', email_verified: false },
    op: 'create',
    data: { uid: 'userA', email: 'a@example.com', displayName: 'A', learnerStyle: 'visual', preferredQuizMode: 'mixed' },
  },
  {
    name: '5. Shadow field injection (isAdmin: true)',
    path: '/users/userA',
    auth: { uid: 'userA', email_verified: true },
    op: 'create',
    data: { uid: 'userA', email: 'a@example.com', displayName: 'A', learnerStyle: 'visual', preferredQuizMode: 'mixed', isAdmin: true },
  },
  {
    name: '6. Self-spoofed UID in profile',
    path: '/users/userA',
    auth: { uid: 'userA', email_verified: true },
    op: 'create',
    data: { uid: 'userB', email: 'a@example.com', displayName: 'A', learnerStyle: 'visual', preferredQuizMode: 'mixed' },
  },
  {
    name: '7. Client-forged timestamp on profile create',
    path: '/users/userA',
    auth: { uid: 'userA', email_verified: true },
    op: 'create',
    data: { uid: 'userA', email: 'a@example.com', displayName: 'A', learnerStyle: 'visual', preferredQuizMode: 'mixed', createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    name: '8. Invalid learnerStyle enum',
    path: '/users/userA',
    auth: { uid: 'userA', email_verified: true },
    op: 'create',
    data: { uid: 'userA', email: 'a@example.com', displayName: 'A', learnerStyle: 'telepathic', preferredQuizMode: 'mixed' },
  },
  {
    name: '9. Updating immutable createdAt on profile',
    path: '/users/userA',
    auth: { uid: 'userA', email_verified: true },
    op: 'update',
    data: { createdAt: 'request.time', updatedAt: 'request.time' },
  },
  {
    name: '10. Oversized studyGoal (>200 chars)',
    path: '/users/userA',
    auth: { uid: 'userA', email_verified: true },
    op: 'update',
    data: { studyGoal: 'x'.repeat(250) },
  },
  {
    name: '11. Orphaned subject write without parent profile',
    path: '/users/userA/subjects/math',
    auth: { uid: 'userA', email_verified: true },
    op: 'create',
    data: { ownerId: 'userA', subject: 'math', courseId: 'c1', courseName: 'Algebra 1', syncedAt: '12:00 PM', topics: [], items: [], attachmentsMeta: [] },
  },
  {
    name: '12. Invalid subject key in subcollection',
    path: '/users/userA/subjects/hacking',
    auth: { uid: 'userA', email_verified: true },
    op: 'create',
    data: { ownerId: 'userA', subject: 'hacking', courseId: 'c1', courseName: 'Hacking', syncedAt: '12:00 PM', topics: [], items: [], attachmentsMeta: [] },
  },
];
