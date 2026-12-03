---
id: competitor-intelligence
name: Competitor Intelligence
version: 1.0.0
author: WeatherScope 24 Core
source: verified_project_module:src/pages/IntelligenceViews.tsx
security_risk: low
---

# Competitor Intelligence

Studies global weather channels to surface original topic gaps without copying scripts, footage, or branding.

## Compatibility
- AI Studio Compatible: Yes
- Runtime: Node.js 22
- Notes: Supports optional vidIQ read-only integration.

## Required Permissions (Least Privilege)
- `read:public_competitor_metrics`

## Explicitly Denied Access
- YouTube OAuth refresh/access tokens
- GitHub OAuth access tokens
- Other agents private internal memory
- Owner account credentials & security settings
- Direct unapproved publishing permissions

## Contracts
- Input Schema: `{ region: string, format: "short" | "long_form" }`
- Output Schema: `{ gaps: string[], evidenceBased: boolean }`
- Allowed Tools: `summarizeCompetitorGaps`
