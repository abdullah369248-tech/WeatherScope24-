---
id: video-rendering-ffmpeg
name: Video Rendering (FFmpeg)
version: 1.0.0
author: WeatherScope 24 Core
source: verified_project_module:shared/constants/channel.ts
security_risk: moderate
---

# Video Rendering (FFmpeg)

Manages browser-first FFmpeg.wasm render presets (1080x1920 Shorts, 1920x1080 Long-form) and Android memory limits.

## Compatibility
- AI Studio Compatible: Yes
- Runtime: Browser FFmpeg.wasm (Phase 3)
- Notes: Falls back to preview resolution on low-RAM Android devices.

## Required Permissions (Least Privilege)
- `render:local_preview`
- `read:working_copy`

## Explicitly Denied Access
- YouTube OAuth refresh/access tokens
- GitHub OAuth access tokens
- Other agents private internal memory
- Owner account credentials & security settings
- Direct unapproved publishing permissions

## Contracts
- Input Schema: `{ preset: string, sizeBytes: number }`
- Output Schema: `{ supported: boolean, fallbackPreset?: string }`
- Allowed Tools: `validateRenderPreset`
