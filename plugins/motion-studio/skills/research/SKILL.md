---
name: research
description: Research and fact-check before writing - find primary sources, log every claim with its sources and status, and cite them in the script as [S1]. Use for documentaries, explainers, educational and longform videos, and any script, post or ad that states a number, a date, a quote, a "first/only/best", or anything about a real person, company or event.
---

# Research and fact-checking

A script is only as good as what it says is true. Research comes **before** the script, and every claim the script makes is traced to a source in `projects/<p>/research.md`. `node scripts/check-script.ts <project>` fails a documentary, explainer or longform script whose claims are uncited, and fails any citation that is not in `research.md`.

## When

| Piece | Research |
|---|---|
| Documentary, explainer, educational, longform | Always: full `research.md` |
| Launch, ad, demo, short | Every number, comparison and "first / only / best" the copy makes; the product's own facts from the brief or the product owner |
| Story, pure brand mood | Only for real places, history or science it leans on |

## The loop

1. **Questions.** Write the 3-8 questions the piece has to answer, in the viewer's words.
2. **Sources.** Search, then read the source itself, not a summary of it. Prefer, in order: primary documents (papers, filings, datasets, official statistics, court records, product docs), reporting by outlets that name their sources, expert reference works. Treat Wikipedia, AI answers and listicles as maps to sources, never as the source.
3. **Claims.** Write each claim **as it will be said**, one per row, with the sources that support it.
4. **Verify.** A claim is `verified` when its sources say what the claim says:
   - Numbers, dates, records and rankings: two independent sources, or one primary source.
   - Quotes: the exact words, from a recording or the original text, with where it was said.
   - Anything that changed recently: note "as of" with the date.
   - Sources disagree: say so in the Note, use the range or the more careful figure, or cut it.
5. **Status.** `verified`, `unverified` (not yet checked: stays out of the script), `disputed` (sources conflict: hedge or cut), `cut` (wrong or not worth it; keep the row so nobody re-adds it).
6. **Cite.** In `script.md`, put `[S1]` or `[S1, S3]` in the row that says it. Citations are not read aloud: the checker and TTS jobs strip them.
7. **Final pass.** After the script is final, re-read every claim row against the line as written. Rewording changes meaning.

## Rules

- **Never invent a source, URL, quote, statistic or study.** If it can't be found, it doesn't go in. Say what is missing rather than filling the gap.
- Open every URL you cite and check it says what you claim. Record the date you accessed it.
- Round consistently and honestly ("about 1 in 5", not "20.3%" when the source says "nearly a fifth").
- Attribute opinions ("according to the WHO", "critics argue"); don't state them as fact.
- Real people: only what is on the record. No implied wrongdoing beyond what sources state.
- Footage, images and quotes you show also need rights: log them in `assets/LICENSES.md`, not here.
- Put a sources slate or description link in longform deliverables: the `## Sources` table, formatted for viewers.

## research.md

Copy `references/research-template.md` into the project. The checker reads the `## Sources` and `## Claims` tables by their column names, so keep the headers.

```markdown
## Sources
| ID | Source | Publisher / author | Date | URL | Accessed | Type |
|---|---|---|---|---|---|---|
| S1 | Why Is the Sky Blue? | NASA Space Place | 2022-08-29 | https://spaceplace.nasa.gov/blue-sky/en/ | 2026-12-11 | reference |

## Claims
| ID | Claim (as it will be said) | Sources | Status | Note |
|---|---|---|---|---|
| C1 | Blue light is scattered more than red because it travels as shorter waves | S1, S2 | verified | |
```

Then hand off to `script-writing`. For marketing claims (prices, "2x faster", customer counts) also see `product-marketing`: the product owner signs off on product facts.
