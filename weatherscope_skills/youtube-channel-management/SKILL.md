---
id: youtube-channel-management
name: YouTube Channel Management
version: 1.0.0
author: WeatherScope 24 Core
source: verified_project_module:shared/constants/channel.ts
security_risk: low
---

# YouTube Channel Management

Enforces One-Channel Lock (UCKbTLYwThc5mbGC2XlhVePA) and channel identity verification for WeatherScope 24.

## Compatibility
- AI Studio Compatible: Yes
- Runtime: Node.js 22 + React
- Notes: Fully compatible with WeatherScope 24 backend.

## Required Permissions (Least Privilege)
- `read:channel_identity`
- `verify:channel_lock`

## Explicitly Denied Access
- YouTube OAuth refresh/access tokens
- GitHub OAuth access tokens
- Other agents private internal memory
- Owner account credentials & security settings
- Direct unapproved publishing permissions

## Contracts
- Input Schema: `{ channelId: string }`
- Output Schema: `{ allowed: boolean, channelHandle: "@weatherscope24" }`
- Allowed Tools: `verifyChannelLock`
