---
name: script-writing
description: Write the script for a video - hooks, structure, voice-over and on-screen copy - for shorts, longform explainers, product launches, ads and animated stories. Use after the brief and before storyboarding, or when a script needs tightening, a stronger hook, or timing to a target length.
---

# Script writing

A video script has two tracks: **what is heard** (voice-over, dialogue) and **what is read** (on-screen text). Write both, side by side, with timings. Save as `projects/<p>/script.md`.

## Length first

Speaking rate is about **2.5 words per second** (150 wpm) for energetic VO, 2.2 for calm narration.

| Target | Spoken words |
|---|---|
| 15 s short | 30-38 |
| 30 s launch | 60-75 |
| 60 s explainer | 130-150 |
| 3 min longform | 400-450 |
| 10 min longform | 1,300-1,500 |

Leave 10-15% silence for music moments and reveals. Cut words before you speed up the read.

## Structures

**Short (hook → value → payoff)**
1. Hook (0-3 s): a claim, question, or visual surprise. On screen from frame 1.
2. Setup (3-8 s): the problem in the viewer's words.
3. Turn (8-20 s): the answer, shown not told.
4. Payoff + CTA (last 3-5 s): one action.

**Product launch (problem → reveal → proof → CTA)**
1. Tension: the old way, in one image.
2. Reveal: product name + one-line promise, on the music drop.
3. Proof: 3 features max, each as a visible outcome ("Draft to video in 60 seconds"), not a feature label.
4. Close: logo, tagline, URL or date.

**Explainer (question → model → example → so what)** for longform: open on the question, build a mental model in 3-5 steps, ground each with an example, end on the implication. Chapter every 60-120 s.

**Animated story (want → obstacle → turn → change)**: one character, one want, escalating obstacles, a turn the audience did not see, a visible change at the end.

## Hooks that work

- Specific number: "I made 30 launch videos in a day."
- Contradiction: "The fastest editors don't edit."
- Direct address to a niche: "If you ship SaaS, watch this."
- Open loop: show the end result first, then "here's how."
- Visual pattern break in the first frame (motion, scale, colour), with or without words.

Avoid: "Hey guys", "In this video", logo intros, any line that could open any video.

## Writing rules

- One idea per sentence. Short words. Present tense, active voice.
- Write for the ear: read it aloud; if you stumble, rewrite.
- On-screen text is **not** the VO transcript: 3-7 words that reinforce it.
- Real product names, real numbers, real UI words. No placeholders in a final script.
- Every line earns its time: if cutting it loses nothing, cut it.

## Script format

```markdown
| Time | Visual | VO | On screen | Sound |
|---|---|---|---|---|
| 0:00-0:03 | Close-up: cursor drags brief into app | "Your launch video. Done in one prompt." | ONE PROMPT → LAUNCH VIDEO | hit on frame 1 |
```

Hand off to `storyboarding` next. For VO generation and timing to voice, see `providers/voice-generation` and the `captions` skill (`--script` keeps spellings exact).
