---
id: weather-fact-verification
name: Weather Fact Verification
version: 1.0.0
author: WeatherScope 24 Core
source: verified_project_module:server/integrations/gemini/client.ts
security_risk: low
---

# Weather Fact Verification

Separates confirmed observations from official forecasts and blocks invented numbers, casualties, or warnings.

## Compatibility
- AI Studio Compatible: Yes
- Runtime: Node.js 22
- Notes: Enforces provenance & timezone accuracy.

## Required Permissions (Least Privilege)
- `verify:weather_claims`

## Explicitly Denied Access
- YouTube OAuth refresh/access tokens
- GitHub OAuth access tokens
- Other agents private internal memory
- Owner account credentials & security settings
- Direct unapproved publishing permissions

## Contracts
- Input Schema: `{ claims: string[], sources: WeatherIntelligenceItem[] }`
- Output Schema: `{ verified: boolean, flaggedClaims: string[], classificationSummary: string }`
- Allowed Tools: `verifyWeatherClaims`
