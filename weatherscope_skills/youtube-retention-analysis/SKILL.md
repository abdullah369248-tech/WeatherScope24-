---
id: youtube-retention-analysis
name: YouTube Retention Analysis
version: 1.0.0
author: WeatherScope 24 + Jake Schincariol (MIT Adapter)
source: adapter:Jakeschincariol/youtube-agent-skill/skills/yt-retention
security_risk: low
---

# YouTube Retention Analysis

Detects 3s/30s hook leaks, retention cliffs, and steady slides using safe adapter rules from youtube-agent-skill.

## Compatibility
- AI Studio Compatible: Yes
- Runtime: TypeScript Pure Adapter
- Notes: Ported from Python retention.py rules into sandboxed TypeScript.

## Required Permissions (Least Privilege)
- `read:retention_export`

## Explicitly Denied Access
- YouTube OAuth refresh/access tokens
- GitHub OAuth access tokens
- Other agents private internal memory
- Owner account credentials & security settings
- Direct unapproved publishing permissions

## Contracts
- Input Schema: `{ points: Array<{ second: number, retentionPct: number }> }`
- Output Schema: `{ hookLeakPct: number, cliffs: number[], observations: string[] }`
- Allowed Tools: `analyzeRetentionDrops`
