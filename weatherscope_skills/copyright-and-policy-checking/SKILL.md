---
id: copyright-and-policy-checking
name: Copyright & Policy Checking
version: 1.0.0
author: WeatherScope 24 Core
source: verified_project_module:server/orchestrator/masterOrchestrator.ts
security_risk: low
---

# Copyright & Policy Checking

Audits licensing, altered/synthetic AI disclosure requirements, and Community Guidelines risks before publishing.

## Compatibility
- AI Studio Compatible: Yes
- Runtime: Node.js 22 Deterministic Gate
- Notes: Never claims Content ID clearance without an authorized API.

## Required Permissions (Least Privilege)
- `audit:media_licenses`
- `require:ai_disclosure_check`

## Explicitly Denied Access
- YouTube OAuth refresh/access tokens
- GitHub OAuth access tokens
- Other agents private internal memory
- Owner account credentials & security settings
- Direct unapproved publishing permissions

## Contracts
- Input Schema: `{ title: string, aiGeneratedVisuals: boolean, licenseVerified: boolean }`
- Output Schema: `{ passed: string[], warnings: string[], failed: string[], aiDisclosureRequired: boolean }`
- Allowed Tools: `runPrePublicationSafetyReport`
