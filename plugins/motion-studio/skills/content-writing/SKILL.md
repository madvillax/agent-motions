---
name: content-writing
description: Write the words that go with (or without) a video - X posts and threads, LinkedIn posts, Instagram captions, newsletters, ad copy for Meta, Google and LinkedIn, and YouTube titles, descriptions, chapters and thumbnail text - in each platform's limits, checked by check-script.ts. Use for launch posts, promo copy, video packaging, repurposing a video or article into posts, or any short-form marketing writing.
---

# Content writing

Copy lives in `projects/<p>/copy/<name>.md`, one piece per file, with its format in frontmatter. `node scripts/check-script.ts <project>` checks every file in `copy/` along with the script: platform limits, the opening line, hashtags, chapters, filler, hype, placeholders and claims.

```markdown
---
format: linkedin-post   # x-post, x-thread, linkedin-post, instagram-caption, newsletter, ad-copy, youtube-meta
platform: meta          # ad-copy only: meta, google or linkedin
---
```

File shapes and every limit the checker enforces: `references/formats.md`. A full, passing example of each format: `examples/`.

## How a piece gets made

1. **One reader, one point, one action.** Write them down before the first draft. Selling something: `product-marketing`. Stating numbers or facts: `research` first. Copy is published as written, so cite its claims under a `## Notes` heading (`Sources: [S1], [S3]`), never inline; the checker reads them there and checks them against `research.md` (`research:` in frontmatter or `<name>.research.md`). Link the source in the post itself where it helps the reader.
2. **Open on the point.** The first line is all most people read: platforms cut after it (`see more`, `more`, the inbox preview). Put the claim, result or tension there; never a greeting or "I'm excited to share".
3. **Draft long, then cut** to the platform's real limit and to the line where readers stop.
4. **Check:** `node scripts/check-script.ts <project>` (or the file). Fix every ✗.
5. **Score** against `references/checklist.md`; rewrite the weakest lines; show the piece with two alternative first lines.

## Repurposing one video into a launch kit

From an approved `script.md`, write in this order (each file in `copy/`):

| File | Format | From the script |
|---|---|---|
| `youtube.md` | youtube-meta | Title = the promise; first description line = the hook; chapters from the script's beats |
| `x-thread.md` | x-thread | Post 1 = the hook + the result; one post per beat; last post = the link |
| `linkedin.md` | linkedin-post | The story behind it, first person, one lesson |
| `instagram.md` | instagram-caption | The hook line, the outcome, one CTA, 3-8 hashtags |
| `ads.md` | ad-copy | Three variants testing three angles, not three wordings |
| `newsletter.md` | newsletter | The why and the how, for people who already care |

## Rules

- Write like the brand talks in `brief.md` / the brand kit's `voice`. No hype words; the checker flags them.
- Short paragraphs: one to three lines. White space is part of the design on every feed.
- One link, one ask. Put the link where the platform rewards it (X: last post; LinkedIn: first comment if reach matters, otherwise the end).
- Emojis and hashtags only where the brand already uses them; never as decoration.
- Real numbers only, with a source or the product owner's sign-off.
- Never write fake reviews, testimonials, quotes or follower-style engagement bait ("comment YES").
