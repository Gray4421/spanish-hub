# Firestore Security Specification (`security_spec.md`)

## Phase 1: Codebase & Path Inventory
- `/users/{userId}` (`UserLearnerProfile`): Private per-user learner profile storing `uid`, `email`, `displayName`, `learnerStyle`, `preferredQuizMode`, `studyGoal`, `createdAt`, `updatedAt`. No RBAC/admin fields exist.
- `/users/{userId}/subjects/{subjectId}` (`UserSubjectBundle`): Per-user synced Classroom bundle (`spanish`, `math`, `english`, `global`, `bible`, `biology`) storing `ownerId`, `subject`, `courseId`, `courseName`, `syncedAt`, `topics`, `items`, `attachmentsMeta`, optional `studyGuide`, and `updatedAt`.

## Phase 2: Data Invariants
1. **Master Source of Truth**: Access to `/users/{userId}` and `/users/{userId}/subjects/{subjectId}` is strictly restricted to the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`).
2. **Master Gate**: A subject bundle in `/users/{userId}/subjects/{subjectId}` can only be created or updated if the parent `/users/{userId}` document exists and belongs to `request.auth.uid`.
3. **Immutable Fields**: `uid` and `createdAt` on `/users/{userId}`, and `ownerId` and `subject` on `/users/{userId}/subjects/{subjectId}` are immutable on update.
4. **Temporal Integrity**: `createdAt` (on create) and `updatedAt` (on create/update) must equal `request.time`.
5. **Bounded Arrays & Strings**: Every string field has `.size()` bounds and arrays (`topics <= 50`, `items <= 100`, `attachmentsMeta <= 60`) have strict upper limits to stay well under 1MB.
6. **No Blanket List or PII Leaks**: Top-level `/users` list is denied (`allow list: if false`); subcollection `allow list` validates `resource.data.ownerId == request.auth.uid`.

## Phase 3: "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated read/write to `/users/{userId}`.
2. User B (`uid_b`) reading `/users/{uid_a}` (PII leak test).
3. User B listing `/users` collection.
4. Unverified email user creating `/users/{uid_a}`.
5. Shadow field injection (`isAdmin: true`) on `/users/{uid_a}` create (fails `hasOnly`).
6. Self-spoofed `uid` (`uid: "other_user"`) inside `/users/{uid_a}`.
7. Client-forged `createdAt` timestamp on `/users/{uid_a}` create (must be `request.time`).
8. Invalid `learnerStyle: "telepathic"` enum value on `/users/{uid_a}` create/update.
9. Updating immutable `createdAt` or `uid` on `/users/{uid_a}`.
10. Poisoned oversized `studyGoal` (> 200 chars) or oversized `subjectId` (> 128 chars or invalid regex).
11. Creating `/users/{uid_a}/subjects/math` when parent `/users/{uid_a}` does not exist (fails Master Gate).
12. Passing `attachmentsMeta` with > 60 entries or invalid `subject: "invalid_sub"`.
