# ACCA MA (F2) Command Center — Firestore Security Specification

## 1. Data Invariants
1. **Default Deny:** Any path outside `/users/{userId}`, `/users/{userId}/attempts/{attemptId}`, and `/admins/{adminId}` is unconditionally denied.
2. **PII Isolation:** Student profiles at `/users/{userId}` contain `email` and `displayName`. Only the owning user (`request.auth.uid == userId`) or a verified instructor admin (`isAdmin()`) may read a profile. Only `isAdmin()` may list `/users`.
3. **Identity Integrity:** `uid` on `/users/{userId}` and `/users/{userId}/attempts/{attemptId}` must strictly match `request.auth.uid` and the `{userId}` path parameter, and is immutable after creation.
4. **Master Gate (Relational Sync):** An attempt document in `/users/{userId}/attempts/{attemptId}` cannot be created unless the parent `/users/{userId}` profile already exists (`exists(...)`).
5. **Verified Email Requirement:** All client writes require `request.auth.token.email_verified == true`.
6. **Temporal Integrity:** `createdAt` must equal `request.time` on create and remain immutable on update; `updatedAt` must equal `request.time` on every create and update.
7. **Strict Key & Volumetric Bounds:** Every string has an explicit `.size()` bound, every array has a `.size()` bound and element type guard, every document checks `keys().hasAll(...) && keys().hasOnly(...)` on create, and updates enforce `affectedKeys().hasOnly(...)` via explicit action branches.
8. **Immutable Attempt Audit Log:** Once created, `/users/{userId}/attempts/{attemptId}` cannot be modified by students (`allow update: if false`).

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Fail with PERMISSION_DENIED)
1. **Shadow Field Injection on Profile Create:** Adding `isAdmin: true` or `role: "instructor"` to `/users/{uid}`.
2. **Identity Spoofing on Create:** Creating `/users/victimUid` while authenticated as `attackerUid`.
3. **PII Blanket Read:** Non-admin `attackerUid` calling `get` on `/users/victimUid`.
4. **Unauthorized Cohort Scraping:** Non-admin `attackerUid` calling `list` on `/users`.
5. **Unverified Email Spoof:** Auth token with `email: "karan9685747@gmail.com"` but `email_verified: false` attempting `list` on `/users`.
6. **Client Timestamp Tampering:** Creating `/users/{uid}` with a backdated client timestamp instead of `request.time`.
7. **Immutable Field Mutation:** Updating `createdAt` or `uid` on `/users/{uid}`.
8. **Value Poisoning on Allowed Update Field:** Updating `readinessScore` to `999` or `"100%"` (out of range / wrong type).
9. **Resource Exhaustion / ID Poisoning:** Creating `/users/{uid}/attempts/<200-char-invalid-id>` or sending a 5KB `title`.
10. **Orphaned Attempt Write:** Creating `/users/{uid}/attempts/att1` before `/users/{uid}` exists.
11. **Attempt Score Forgery (Update):** Attempting to `update` an already-logged `/users/{uid}/attempts/att1` document to inflate `earned` marks.
12. **Unbounded Array / List Poisoning:** Writing 25 items into `planDone` (max 14) or non-string entries into `drillsDone`.
13. **Area Timestamp Map Poisoning:** Writing shadow keys (e.g., `G: "2026-..."`) or a 500-char string inside `areaLastPracticed`.

