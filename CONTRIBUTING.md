# Contributing

Run `bash tools/doctor.sh` first, and these before a pull request:

```bash
node scripts/validate.ts --repo
node --test "tests/*.test.ts"
```

| Adding | Put it in | Notes |
|---|---|---|
| Our own skill | `plugins/<plugin>/skills/<name>/SKILL.md` | Folder name = frontmatter `name`; the description says *when* to use it. Add a link in `.agents/skills/` and a `source: local` row in `skills-lock.json` |
| A third-party skill | `skills-lock.json`, then `python3 -I tools/sync-skills.py --only <plugin>` | Only if its licence allows redistribution and it is small. Otherwise list it in the marketplace as a `github` source pinned to a commit. Then run `python3 -I tools/gen-notice.py` |
| A provider | `providers/<id>.ts` | Copy `providers/template.ts.example`. Set `local: false` if it costs money |
| A template | `templates/<name>/` | `template.json`, `brief.md`, `script.md`, `storyboard.json`; scenes add up to `duration` |
| A style | `styles/<name>.md` and the next number in `styles/catalog.json` | Then `node scripts/style.ts --write`. Numbers never change |
| A brand | `brands/<name>/brand.json` | Made-up brands only in this repo |
| An engine | `engines/<name>/` and `scripts/lib/engines.ts` | README, `starter/`, preview and render commands |

- Keep it small. Add something when a video needed it, not in case one might.
- Don't edit vendored skills; fix them upstream.
- Renders are deterministic: no wall-clock time, no unseeded randomness.
- No keys, renders, or assets without a licence that allows redistribution.
