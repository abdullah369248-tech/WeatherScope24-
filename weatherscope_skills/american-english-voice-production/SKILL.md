---
id: american-english-voice-production
name: American English Voice Production
version: 1.0.0
author: WeatherScope 24 Core
source: verified_project_module:src/pages/ProductionViews.tsx
security_risk: low
---

# American English Voice Production

Maintains consistent WeatherScope 24 male broadcast presenter voice direction and pronunciation dictionary.

## Compatibility
- AI Studio Compatible: Yes
- Runtime: Gemini TTS + Firestore
- Notes: Configurable model ID; supports owner voice upload fallback.

## Required Permissions (Least Privilege)
- `read:pronunciation_dictionary`
- `generate:tts_preview`

## Explicitly Denied Access
- YouTube OAuth refresh/access tokens
- GitHub OAuth access tokens
- Other agents private internal memory
- Owner account credentials & security settings
- Direct unapproved publishing permissions

## Contracts
- Input Schema: `{ scriptText: string, voiceId: string }`
- Output Schema: `{ normalizedScript: string, directionPrompt: string }`
- Allowed Tools: `applyPronunciationRules`
