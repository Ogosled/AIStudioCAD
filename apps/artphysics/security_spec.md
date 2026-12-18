# Kinetix Security Specification (Phase 0)

## Data Invariants
1. **Strict User Ownership & PII Isolation**: `/users/{userId}` contains `email` and `displayName`. Only the authenticated verified user with `request.auth.uid == userId` may read, create, or update their document.
2. **Master Gate Relational Integrity**: Subcollections (`/problemAttempts`, `/experiments`, `/simPresets`) require the parent `/users/{userId}` document to exist on create/update/get/delete, and every child document must declare `ownerId == request.auth.uid`.
3. **Strict Schema & No Ghost Fields**: Every write validates exact required and allowed keys via `hasAll` + `hasOnly` and action-scoped `affectedKeys().hasOnly(...)`.
4. **Immutable Ownership & Server Timestamps**: `uid`, `ownerId`, and `createdAt` cannot be modified after creation. `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
5. **Terminal State Locking**: Once a `ProblemAttempt` reaches `solved == true`, it cannot be downgraded back to `solved == false`.
6. **Bounded Arrays & Strings**: `completedTopics.size() <= 30`, `exploredSimulators.size() <= 10`, `points.size() <= 120`, `params.keys().size() <= 8`, and every string enforces explicit `.size() <= MAX`.

## The Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Cross-user PII read**: User B attempts `get /users/userA`.
2. **Identity spoofing on create**: User A creates `/users/userA/experiments/exp1` with `ownerId: "userB"`.
3. **Ghost/shadow field injection**: User A creates `/users/userA` with extra key `isAdmin: true`.
4. **Unverified email write**: Unverified token (`email_verified: false`) writes to `/users/userA`.
5. **Client timestamp forgery**: User A creates `/users/userA` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
6. **Immutable field tampering**: User A updates `/users/userA/experiments/exp1` modifying `createdAt` or `ownerId`.
7. **Oversized document ID poisoning**: User A creates `/users/userA/simPresets/<200-char-invalid-id!@#>`.
8. **Array exhaustion DoW**: User A writes 121 items to `ExperimentRecord.points` or 31 items to `completedTopics`.
9. **Value poisoning on update**: User A updates `themePreference` on `/users/userA` to `"neon_hacker"` (invalid enum).
10. **Terminal state regression**: User A updates a `ProblemAttempt` where `existing().solved == true` to `solved: false`.
11. **Orphaned subcollection write**: User A creates `/users/userA/simPresets/p1` before `/users/userA` exists.
12. **Unscoped collection list**: User B attempts `list /users/userA/experiments` without ownership match.
