---
id: github-version-control
name: GitHub Version Control
version: 1.0.0
author: WeatherScope 24 Core
source: verified_project_module:server/integrations/github/adapter.ts
security_risk: moderate
---

# GitHub Version Control

Manages private GitHub OAuth connection, secret-clean backups, branch status, CI checks, and rollback runbooks.

## Compatibility
- AI Studio Compatible: Yes
- Runtime: Node.js 22 + GitHub OAuth
- Notes: Requires owner approval for write scopes, merges, or deploys.

## Required Permissions (Least Privilege)
- `read:repo_status`
- `scan:secrets_before_backup`

## Explicitly Denied Access
- YouTube OAuth refresh/access tokens
- GitHub OAuth access tokens
- Other agents private internal memory
- Owner account credentials & security settings
- Direct unapproved publishing permissions

## Contracts
- Input Schema: `{ branch: string }`
- Output Schema: `{ secretClean: boolean, backupStatus: string }`
- Allowed Tools: `getGitHubStatus`, `scanWorkspaceForSecrets`
