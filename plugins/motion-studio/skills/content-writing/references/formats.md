# Copy formats and limits

What `check-script.ts` reads and enforces for each `format:`. ✗ = error (the platform will cut or reject it), · = warning (it will work but read worse). Everything under a `## Notes` heading is ignored.

| Format | File shape | Checks |
|---|---|---|
| `x-post` | The post as the body | ✗ over 280 characters; ✗ throwaway opener |
| `x-thread` | Posts separated by lines of `---` | ✗ fewer than 2 posts; ✗ any post over 280; · post 1 only announces a thread; · more than 15 posts |
| `linkedin-post` | The post as the body | ✗ over 3,000 characters; · first two lines over ~210 characters (cut by "see more"); · more than 5 hashtags |
| `instagram-caption` | The caption as the body | ✗ over 2,200 characters; ✗ over 30 hashtags; · first line over 125 characters (cut by "more"); · more than 8 hashtags |
| `newsletter` | `## Subject`, `## Preview`, `## Body` | ✗ missing a section; · subject over 50 characters; · preview over 90 or repeating the subject; · no next step in the body |
| `ad-copy` | `## Variant A` … each with `Primary:`, `Headline:`, `Description:`, `CTA:` lines; `platform:` in frontmatter | Meta: · primary over 125 (shown before "more"), ✗ headline over 40, · description over 30. Google (RSA): ✗ headline over 30, ✗ description over 90. LinkedIn: · intro over 150, ✗ headline over 70, · description over 100 |
| `youtube-meta` | `## Title`, `## Description`, `## Thumbnail text`, `## Chapters` | ✗ title over 100, · over ~60 (cut in search); · first description line over ~150; · thumbnail text over 5 words or equal to the title; chapters: ✗ not starting at 0:00, ✗ fewer than 3, ✗ under 10 s apart |

All formats also get the shared writing checks: ✗ placeholders (`[TBD]`, `{{x}}`, `TODO`), · filler, · hype words, · sentences over 25 words, · claims (numbers, "first", "best", "proven") with no `[S1]` citation under `## Notes`; ✗ a cited source missing from research.md.

Platform limits change. If a platform publishes a new limit, update `scripts/lib/script-check.ts` and this table together.
