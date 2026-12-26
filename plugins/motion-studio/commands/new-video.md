---
description: Start a video from a brief, or continue one from an earlier session
argument-hint: <what the video is, where it plays, how long> (empty = continue a project)
---

Load the `motion-studio:video-director` skill.

Request: $ARGUMENTS

**No request given:** run `node scripts/status.ts`, show the projects with their next step, and ask which to continue. For the chosen one run `node scripts/status.ts <project>`, read its `brief.md` and `script.md`, and carry on from the first unfinished stage.

**A new video:** settle the brief (kind, format, length, sound, brand), create the project with `node scripts/create-project.ts <name> --template <t>` when working inside the agent-motions repo, then follow the stage plan it prints. Show the animatic or a reference frame before building, and a test still before the full render. Finish with the QC result and the contact sheet.
