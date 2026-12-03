---
id: viewer-psychology
name: Viewer Psychology
version: 1.0.0
author: WeatherScope 24 Core
source: verified_project_module:src/pages/IntelligenceViews.tsx
security_risk: low
---

# Viewer Psychology

Separates measured retention facts from hypotheses across hooks, CTR, returning viewers, and geography.

## Compatibility
- AI Studio Compatible: Yes
- Runtime: Node.js 22
- Notes: Requires real YouTube Analytics OAuth data.

## Required Permissions (Least Privilege)
- `read:analytics_reports`

## Explicitly Denied Access
- YouTube OAuth refresh/access tokens
- GitHub OAuth access tokens
- Other agents private internal memory
- Owner account credentials & security settings
- Direct unapproved publishing permissions

## Contracts
- Input Schema: `{ analyticsAvailable: boolean }`
- Output Schema: `{ measuredFacts: string[], hypotheses: string[] }`
- Allowed Tools: `classifyViewerBehavior`
