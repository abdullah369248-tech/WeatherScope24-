---
id: youtube-analytics
name: YouTube Analytics
version: 1.0.0
author: WeatherScope 24 Core
source: verified_project_module:server/integrations/youtube/adapter.ts
security_risk: low
---

# YouTube Analytics

Retrieves private channel metrics by Shorts vs Long-form and explicit date ranges without fabricating zeros.

## Compatibility
- AI Studio Compatible: Yes
- Runtime: Node.js 22
- Notes: Requires YouTube Analytics OAuth 2.0 scope.

## Required Permissions (Least Privilege)
- `read:analytics_reports`

## Explicitly Denied Access
- YouTube OAuth refresh/access tokens
- GitHub OAuth access tokens
- Other agents private internal memory
- Owner account credentials & security settings
- Direct unapproved publishing permissions

## Contracts
- Input Schema: `{ dateRangeStart: string, dateRangeEnd: string, format: "short" | "long_form" }`
- Output Schema: `{ available: boolean, metrics?: Record<string, number | null> }`
- Allowed Tools: `fetchAnalyticsWindow`
