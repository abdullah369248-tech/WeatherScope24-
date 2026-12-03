---
id: audio-engineering
name: Audio Engineering
version: 1.0.0
author: WeatherScope 24 Core
source: verified_project_module:src/pages/ProductionViews.tsx
security_risk: low
---

# Audio Engineering

Controls voice clarity, ducking, normalization, EQ, and licensed music/SFX attribution records.

## Compatibility
- AI Studio Compatible: Yes
- Runtime: WebAudio / FFmpeg (Phase 4)
- Notes: Prevents alarmist/misleading thunder or siren abuse.

## Required Permissions (Least Privilege)
- `read:music_licenses`
- `mix:audio_tracks`

## Explicitly Denied Access
- YouTube OAuth refresh/access tokens
- GitHub OAuth access tokens
- Other agents private internal memory
- Owner account credentials & security settings
- Direct unapproved publishing permissions

## Contracts
- Input Schema: `{ trackTitle: string, licenseType: string }`
- Output Schema: `{ licensed: boolean, attributionRequired: boolean }`
- Allowed Tools: `validateAudioLicense`
