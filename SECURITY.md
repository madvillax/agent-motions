# Security policy

## Reporting a vulnerability

Please do **not** open a public issue. Report privately through GitHub: [open a security advisory](https://github.com/madvillax/agent-motions/security/advisories/new). Include what is affected, how to reproduce it, and the impact you see. You'll get a reply within a few days.

## What to watch for

agent-motions runs code on your machine (render scripts, provider adapters, MCP servers) and may hold API keys in `.env`. Relevant issues include:

- A script or skill that could leak `.env` values (logs, URLs, committed files).
- Shell or path injection through project files (`project.json`, `storyboard.json`) or file names.
- A vendored skill or MCP server doing something its description does not say.
- A provider adapter sending data to a host other than its documented API.

## Good practice for users

- Keep keys in `.env` (git-ignored); never in project files.
- Read third-party skills before enabling them; `skills-lock.json` pins every vendored skill to a commit.
- Run `tools/sync-skills.py` deliberately and review the diff before committing.
