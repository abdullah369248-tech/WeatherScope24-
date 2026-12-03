---
id: global-weather-research
name: Global Weather Research
version: 1.0.0
author: WeatherScope 24 Core
source: verified_project_module:server/integrations/weather/adapter.ts
security_risk: low
---

# Global Weather Research

Retrieves live official NOAA/NWS and global meteorological agency bulletins with timestamps and limitations.

## Compatibility
- AI Studio Compatible: Yes
- Runtime: Node.js 22
- Notes: Live NWS endpoint operational.

## Required Permissions (Least Privilege)
- `fetch:official_weather_feeds`

## Explicitly Denied Access
- YouTube OAuth refresh/access tokens
- GitHub OAuth access tokens
- Other agents private internal memory
- Owner account credentials & security settings
- Direct unapproved publishing permissions

## Contracts
- Input Schema: `{ region: string, limit: number }`
- Output Schema: `{ items: WeatherIntelligenceItem[], sourceStatus: "live" | "unavailable" }`
- Allowed Tools: `fetchLiveOfficialWeatherAlerts`, `synthesizeWeatherBriefing`
