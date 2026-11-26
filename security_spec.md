# Security Specification — Prompt Vault Usage Analytics

## 1. Data Invariants
1. **Default-Deny Perimeter**: Any path not explicitly matched under `/app_users/{userId}`, `/usage_sessions/{sessionId}`, or `/admins/{adminId}` is unconditionally denied for read and write.
2. **PII Isolation**: `/app_users/{userId}` contains user `email` and profile data. Only the verified document owner (`request.auth.uid == userId`) or a verified admin (`email_verified == true` and `email == 'hsamalshadhly882@gmail.com'` or an existing `/admins/{uid}` record) may `get` a user profile. Only a verified admin may `list` `/app_users`.
3. **Immutable Ownership & Timestamps**:
   - `app_users/{userId}`: `uid` must equal `userId` and `request.auth.uid` on create and cannot change on update. `createdAt` must equal `request.time` on create and cannot change on update. `lastSeenAt` must equal `request.time` on create and update. `visitCount` starts at `1` on create and may increase by at most `1` per update (monotonic).
   - `usage_sessions/{sessionId}`: append-only (`update` and `delete` denied). `uid` must equal `request.auth.uid`, `createdAt` must equal `request.time`, and the parent `/app_users/{uid}` document must already exist.
4. **Strict Schema & Bounds**: Unknown fields are rejected via `hasOnly()`. String lengths, numeric ranges, and enums (`language`, `platform`, `dateKey` regex) are strictly validated in sync with `firebase-blueprint.json`.
5. **Privilege Escalation Prevention**: `/admins/{adminId}` is strictly read-only for the admin self-check and never writable from any client.

## 2. Adversarial Test Matrix ("Dirty Dozen" Payloads)
1. **Unauthenticated read of `/app_users/{uid}`** -> MUST FAIL.
2. **Cross-user PII peek**: User A attempts `get` on `/app_users/userB` -> MUST FAIL.
3. **Non-admin user list**: Regular verified user attempts `list` on `/app_users` -> MUST FAIL.
4. **Admin spoofing**: Unverified email token (`email_verified: false`) with owner email attempts `list` on `/app_users` -> MUST FAIL.
5. **Client admin write**: Any user attempts `create` on `/admins/{uid}` -> MUST FAIL.
6. **Impersonated user create**: User A attempts `create` on `/app_users/userA` with `uid: "userB"` -> MUST FAIL.
7. **Timestamp backdating**: User attempts `create` on `/app_users/{uid}` with `createdAt` != `request.time` -> MUST FAIL.
8. **Immutable field tampering**: User attempts `update` on `/app_users/{uid}` modifying `createdAt` or `uid` -> MUST FAIL.
9. **Visit count inflation**: User attempts `update` jumping `visitCount` from `1` to `9999` -> MUST FAIL.
10. **Extra field injection**: User attempts `create` on `/app_users/{uid}` with extra field `role: "admin"` -> MUST FAIL.
11. **Oversized string DoS**: User submits `displayName` > 120 chars or invalid `dateKey` format on `/usage_sessions` -> MUST FAIL.
12. **Orphan / spoofed session log & mutation**: User attempts `create` on `/usage_sessions/{id}` before creating `/app_users/{uid}`, or attempts `update`/`delete` on an existing `/usage_sessions/{id}` -> MUST FAIL.
