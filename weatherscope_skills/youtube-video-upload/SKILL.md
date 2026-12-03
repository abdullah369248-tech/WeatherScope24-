---
id: youtube-video-upload
name: YouTube Video Upload
version: 1.0.0
author: WeatherScope 24 Core
source: verified_project_module:server/integrations/youtube/adapter.ts
security_risk: restricted
---

# YouTube Video Upload

Resumable, owner-approved upload pipeline locked to UCKbTLYwThc5mbGC2XlhVePA with AI disclosure binding.

## Compatibility
- AI Studio Compatible: Yes
- Runtime: Node.js 22 OAuth 2.0
- Notes: Requires YouTube OAuth 2.0 credentials and explicit owner approval.

## Required Permissions (Least Privilege)
- `upload:approved_video_only`
- `require:owner_approval`

## Explicitly Denied Access
- YouTube OAuth refresh/access tokens
- GitHub OAuth access tokens
- Other agents private internal memory
- Owner account credentials & security settings
- Direct unapproved publishing permissions

## Contracts
- Input Schema: `{ approvalId: string, projectId: string, versionHash: string }`
- Output Schema: `{ readyForUpload: boolean, approvalVerified: boolean, youtubeVideoId?: string }`
- Allowed Tools: `prepareResumableUpload`, `checkApprovalBinding`
