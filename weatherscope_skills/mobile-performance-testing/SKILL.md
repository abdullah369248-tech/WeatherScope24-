---
id: mobile-performance-testing
name: Mobile Performance Testing
version: 1.0.0
author: WeatherScope 24 Core
source: verified_project_module:src/components/LayoutShell.tsx
security_risk: low
---

# Mobile Performance Testing

Audits Android browser memory limits, 44px touch hitboxes, and <=15% sticky surface viewport caps.

## Compatibility
- AI Studio Compatible: Yes
- Runtime: Browser Telemetry
- Notes: Optimizes low-memory Android workflows.

## Required Permissions (Least Privilege)
- `read:device_memory_hint`

## Explicitly Denied Access
- YouTube OAuth refresh/access tokens
- GitHub OAuth access tokens
- Other agents private internal memory
- Owner account credentials & security settings
- Direct unapproved publishing permissions

## Contracts
- Input Schema: `{ viewportWidth: number, deviceMemoryGb?: number }`
- Output Schema: `{ mobileReady: boolean, warnings: string[] }`
- Allowed Tools: `evaluateMobileReadiness`
