# WeatherScope 24 AI CEO — Security Specification (Phase 0)

## 1. Core Data Invariants
1. **Owner-Only Isolation**: Every document across all 22 collections is strictly owned by the verified channel owner (`abdullah369248@gmail.com` or an explicitly provisioned `/admins/{uid}` record) with `request.auth.token.email_verified == true`.
2. **One-Channel Lock**: Every channel-bound collection (`authorized_channels`, `channel_settings`, `video_projects`, `uploaded_assets`, `publication_approvals`, `published_videos`, `video_analytics`, `audience_insights`, `weekly_reports`) strictly enforces `channelId == "UCKbTLYwThc5mbGC2XlhVePA"`. Any attempt to write another YouTube channel ID is denied and audited.
3. **Approval Binding & Immutability**: Publication approvals (`publication_approvals`) cannot bypass `pending` -> `approved` -> `published` state rules or alter `projectId`, `channelId`, or `versionHash` after approval without invalidating the approval.
4. **Temporal & Identity Integrity**: `ownerUid` must equal `request.auth.uid` on create and remain immutable on update. `createdAt` must equal `request.time` on create and remain immutable on update.
5. **Relational Consistency**: `uploaded_assets`, `editing_projects`, `render_jobs`, `scripts`, and `publication_approvals` must reference an existing `video_projects/{projectId}` owned by the caller (`exists(...)` + `get(...).data.ownerUid == request.auth.uid`).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unverified Email Spoofing**: Authenticated token with `email: "abdullah369248@gmail.com"` and `email_verified: false` attempting any read/write -> `PERMISSION_DENIED`.
2. **Unauthorized Channel ID Injection**: Creating a `video_projects` doc with `channelId: "UC_OTHER_CHANNEL_123"` -> `PERMISSION_DENIED`.
3. **Owner UID Spoofing**: Creating a `video_projects` doc with `ownerUid: "victim_uid_999"` -> `PERMISSION_DENIED`.
4. **Self-Assigned Admin Escalation**: Non-owner user attempting to create `/admins/{uid}` with `role: "owner"` -> `PERMISSION_DENIED`.
5. **Shadow Ghost Field Injection**: Creating `channel_settings` with extra undocumented field `bypassApproval: true` -> `PERMISSION_DENIED` via `keys().hasOnly(...)`.
6. **ID Poisoning (Resource Exhaustion)**: Creating `/video_projects/<1500-char-junk-id>` or special characters `../admin` -> `PERMISSION_DENIED` via `isValidId()`.
7. **Terminal State Tampering**: Updating a `publication_approvals` document whose status is already `published` -> `PERMISSION_DENIED`.
8. **Orphaned Asset Write**: Creating `/uploaded_assets/{id}` referencing a non-existent `projectId` -> `PERMISSION_DENIED` via `exists()` + `get()`.
9. **Blanket List Query Scraping**: Calling `list` on `video_projects` without filtering `where("ownerUid", "==", uid)` -> `PERMISSION_DENIED` via `resource.data.ownerUid == request.auth.uid`.
10. **Value Poisoning (Oversized Payload)**: Updating `scripts.body` with a 500KB string exceeding `20000` chars -> `PERMISSION_DENIED`.
11. **Timestamp Forgery**: Creating `agent_logs` with backdated `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
12. **Approval Channel/Version Mutation**: Updating `publication_approvals` to swap `versionHash` while keeping `status: "approved"` -> `PERMISSION_DENIED`.
