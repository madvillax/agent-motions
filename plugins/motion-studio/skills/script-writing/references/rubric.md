# Script review rubric

Score the draft 1-5 on each line, **quoting the words that earned the score**. Rewrite the lowest-scoring lines first. Ship only when every line is 4 or 5 and `check-script.ts` shows no ✗.

| # | Criterion | 1 (rewrite) | 3 (works) | 5 (ship) |
|---|---|---|---|---|
| 1 | **Hook** | Could open any video; a greeting, a logo, "in this video" | Clear topic in 3 s, but nothing at stake | In 3 s: a specific claim, number, contradiction or visible result that this viewer cares about |
| 2 | **One idea** | Three messages compete | One message, buried mid-script | One message you can say in a sentence, and every beat serves it |
| 3 | **Specific** | Adjectives instead of facts: "powerful", "easy", "amazing" | Some real numbers and names | Real names, numbers, UI words and outcomes; nothing a competitor could also say |
| 4 | **Shown, not told** | VO describes what the picture shows | Picture and VO agree | Picture carries proof; VO adds what the picture can't |
| 5 | **Structure and pace** | Wanders; payoff arrives late or never | Right structure, a slow patch | Each beat earns its seconds; tension rises to the payoff; no line can be cut without loss |
| 6 | **Ear** | Stumbles aloud; long sentences; written-English words | Reads cleanly | Sounds like a person talking; varied rhythm; one breath per sentence |
| 7 | **True** | Uncited numbers, superlatives, invented specifics | Claims are plausible and mostly cited | Every claim cited in research.md or confirmed by the product owner; hedged where sources differ |
| 8 | **Close** | No ask, or three asks | One ask, weakly placed | One clear action (or, for stories and longform, one clear final thought) on the last beat |

## The loop

1. Draft. Write **three hooks** for the same body and keep all three under the table (`## Hook options`).
2. Run `node scripts/check-script.ts <project>`; fix every ✗.
3. Score with this rubric, in writing, quoting the script.
4. Rewrite the lowest two criteria. Cut before adding.
5. Read it aloud, or run `check-script.ts <project> --speak` to hear and time it with the system voice.
6. Repeat until all 4+. Show the user: the script, the score card, and the two hooks you didn't pick.

## Common fixes

| Symptom | Fix |
|---|---|
| Over the word budget | Cut adjectives, then whole sentences; merge beats. Never plan to "read faster". |
| Hook is a question nobody asked | Replace with the answer's most surprising consequence |
| Features listed | Rewrite each as the outcome on screen: "Draft to video in 60 seconds" |
| VO narrates the picture | Delete the line; let the picture play with music |
| Every sentence the same length | Break one long sentence; add a 2-word line after a big moment |
| Ending fades out | End on the strongest image + one ask, then hold 1-2 s of music |
