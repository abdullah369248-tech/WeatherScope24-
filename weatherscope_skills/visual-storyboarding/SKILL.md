---
id: visual-storyboarding
name: Visual Storyboarding
version: 1.0.0
author: WeatherScope 24 Core
source: verified_project_module:src/pages/ProductionViews.tsx
security_risk: low
---

# Visual Storyboarding

Builds scene-by-scene weather maps and diagrams while labeling illustrative graphics vs real observations.

## Compatibility
- AI Studio Compatible: Yes
- Runtime: Node.js 22 + Gemini
- Notes: Never fabricates radar or satellite observations.

## Required Permissions (Least Privilege)
- `read:verified_sources`
- `write:storyboard_plan`

## Explicitly Denied Access
- YouTube OAuth refresh/access tokens
- GitHub OAuth access tokens
- Other agents private internal memory
- Owner account credentials & security settings
- Direct unapproved publishing permissions

## Contracts
- Input Schema: `{ scriptTitle: string, sources: WeatherIntelligenceItem[] }`
- Output Schema: `{ scenes: Array<{ sceneIndex: number, visualType: string, isIllustrative: boolean }> }`
- Allowed Tools: `buildStoryboardPlan`
