// Script and copy checks: pure functions over markdown text, shared by scripts/check-script.ts.
// Video/audio scripts are the timed table from the script-writing skill; copy (posts, threads,
// newsletters, ads, YouTube metadata) is the file shape from the content-writing skill.

export type Severity = "error" | "warn";
export interface Finding { severity: Severity; where: string; message: string }

export type ScriptKind = "short" | "launch" | "ad" | "demo" | "explainer" | "longform" | "documentary" | "story" | "podcast";
export type CopyFormat = "x-post" | "x-thread" | "linkedin-post" | "instagram-caption" | "newsletter" | "ad-copy" | "youtube-meta";

export const KIND_OF_TEMPLATE: Record<string, ScriptKind> = {
  "youtube-shorts": "short", "product-launch": "launch", "cinematic-ads": "ad", "saas-demo": "demo",
  "educational": "explainer", "youtube-longform": "longform", "documentary": "documentary", "animated-stories": "story",
};
/** Words per second for a natural read; calm narration is slower. */
export const RATE: Record<ScriptKind, number> = {
  short: 2.5, launch: 2.5, ad: 2.5, demo: 2.4, explainer: 2.4, longform: 2.4, documentary: 2.2, story: 2.2, podcast: 2.5,
};
/** Kinds where facts carry the piece: claims must be cited against research.md. */
export const RESEARCH_KINDS: ScriptKind[] = ["explainer", "longform", "documentary"];
/** Kinds that must end on one clear call to action. */
export const CTA_KINDS: ScriptKind[] = ["short", "launch", "ad", "demo"];

// ---------- shared text helpers ----------

export function frontmatter(md: string): { data: Record<string, string>; body: string } {
  const m = md.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) return { data: {}, body: md };
  const data: Record<string, string> = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^([a-zA-Z_-]+):\s*(.*)$/);
    if (kv) data[kv[1]] = kv[2].replace(/^["']|["']$/g, "").trim();
  }
  return { data, body: md.slice(m[0].length) };
}

/** Drop everything from a "## Notes" heading on: commentary that is not part of the piece. */
export function withoutNotes(md: string): string {
  const i = md.search(/^##\s+Notes\b/im);
  return i < 0 ? md : md.slice(0, i);
}

const CITE = /\[(S\d+(?:\s*,\s*S\d+)*)\]/g;
export function citations(text: string): string[] {
  return [...text.matchAll(CITE)].flatMap((m) => m[1].split(/\s*,\s*/));
}
export function stripCitations(text: string): string {
  return text.replace(CITE, "").replace(/\s{2,}/g, " ").trim();
}

export function words(text: string): string[] {
  return stripCitations(text).replace(/["“”]/g, "").split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
}

export function sentences(text: string): string[] {
  return stripCitations(text).replace(/["“”]/g, "").split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
}

function syllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return 0;
  if (w.length <= 3) return 1;
  const groups = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "").match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups ? groups.length : 1);
}

/** Flesch-Kincaid grade level. Rough, but stable enough to flag copy written for the page, not the ear. */
export function gradeLevel(text: string): number {
  const ws = words(text), ss = sentences(text);
  if (ws.length < 20 || !ss.length) return 0;
  const syl = ws.reduce((n, w) => n + syllables(w), 0);
  return 0.39 * (ws.length / ss.length) + 11.8 * (syl / ws.length) - 15.59;
}

const PLACEHOLDER = /\[(?:TBD|TODO|TK|placeholder|insert[^\]]*|xx+|name|product|brand|cta)\]|\{\{[^}]+\}\}|lorem ipsum|\bTODO\b|\bXXX\b|\bTBD\b/i;

const FILLER = ["very", "really", "just", "basically", "actually", "literally", "simply", "honestly", "kind of", "sort of"];
const HYPE = ["game-changer", "game changer", "revolutionary", "revolutionize", "cutting-edge", "cutting edge", "seamless", "seamlessly",
  "unlock", "supercharge", "leverage", "elevate", "next-level", "next level", "world-class", "best-in-class", "state-of-the-art",
  "in today's fast-paced", "take it to the next level", "unleash", "empower", "synergy", "disrupt", "robust", "innovative",
  "delve", "tapestry", "landscape of", "it's not just", "look no further"];
const BAD_OPENERS = [/^hey (guys|everyone|there)/i, /^hi (guys|everyone)/i, /^in this video/i, /^welcome (back|to)/i, /^today,? (we|i)('|’)?(re| am| will|ll)? /i, /^have you ever wondered/i, /^what('s| is) up/i, /^so,? /i,
  /^(i|we)(['’]m|['’]re| am| are) (so |very |really )?(excited|thrilled|happy|proud|delighted|pleased) to (share|announce)/i, /^(big|exciting) news\b/i, /^(a )?(quick )?thread\b/i];
const CTA = /\b(try|download|sign up|sign-up|join|book|subscribe|follow|start (your|a|for)|get (it|started|yours|the)|visit|order|buy|shop|install|register|learn more|link in|comment|reply|dm me|watch the|request a demo)\b|https?:\/\/|\b[a-z0-9-]+\.(com|io|app|ai|co|dev|so|example|org|net)\b/i;
// Numbers and superlatives. Bare "first", "only", "best" are everyday words ("your first bag"),
// so they count only in their claim form: "the first", "world's only", "first-ever".
const CLAIM = /\d+(\.\d+)?\s?(%|x\b|×|percent|times|million|billion|thousand|k\b)|(^|\s)#1\b|\b(\d{2,}|number one|first[- ]ever|best[- ]selling|fastest|cheapest|most (popular|used|trusted|loved|advanced)|guaranteed|proven|clinically|studies show|research shows|scientists say|experts say)\b|\b(the|world's|industry's|america's|europe's|india's|only)\s+(first|only|best|leading|biggest|largest)\b(?!\s+(time|times|day|days|week|weeks|month|months|year|years|hour|hours|minute|minutes|second|seconds|step|steps|line|lines|beat|beats|post|posts|page|pages|frame|frames|scene|scenes|slide|slides|chapter|chapters|one|thing|things|part|parts|bag|cup|draft)\b)/i;

function phraseHits(text: string, list: string[]): string[] {
  const t = ` ${text.toLowerCase()} `;
  return list.filter((p) => new RegExp(`[^a-z]${p.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&")}[^a-z]`).test(t));
}

/** Checks every piece of writing shares: placeholders, filler, hype, long sentences, uncited claims. */
export function proseChecks(text: string, where: string, opts: { maxSentence: number; needCitations: boolean; known?: Set<string>; citedElsewhere?: boolean }): Finding[] {
  const out: Finding[] = [];
  const clean = stripCitations(text);
  if (PLACEHOLDER.test(text)) out.push({ severity: "error", where, message: `placeholder left in: "${text.match(PLACEHOLDER)![0]}"` });
  const fill = phraseHits(clean, FILLER);
  if (fill.length) out.push({ severity: "warn", where, message: `filler words: ${fill.join(", ")}` });
  const hype = phraseHits(clean, HYPE);
  if (hype.length) out.push({ severity: "warn", where, message: `hype words say nothing; show the outcome instead: ${hype.join(", ")}` });
  for (const s of sentences(text)) {
    const n = words(s).length;
    if (n > opts.maxSentence) out.push({ severity: "warn", where, message: `${n}-word sentence is hard to follow by ear: "${s.slice(0, 60)}..."` });
  }
  const cites = citations(text);
  if (CLAIM.test(clean) && !cites.length && !opts.citedElsewhere) {
    out.push({ severity: opts.needCitations ? "error" : "warn", where,
      message: `claim needs a source ("${clean.match(CLAIM)![0]}"): cite it as [S1] from research.md, or cut it` });
  }
  if (opts.known) for (const c of cites) if (!opts.known.has(c)) out.push({ severity: "error", where, message: `cites ${c}, which is not in research.md` });
  return out;
}

// ---------- research.md ----------

export interface Research { sources: Set<string>; findings: Finding[]; claims: number; verified: number }

function tables(md: string): string[][][] {
  const out: string[][][] = [];
  let cur: string[][] | null = null;
  for (const line of md.split("\n")) {
    if (/^\s*\|/.test(line)) {
      const cells = line.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      if (cells.every((c) => /^:?-{2,}:?$/.test(c))) continue;
      (cur ??= []).push(cells);
    } else if (cur) { out.push(cur); cur = null; }
  }
  if (cur) out.push(cur);
  return out;
}

function tableAfter(md: string, heading: RegExp): string[][] | null {
  const i = md.search(heading);
  if (i < 0) return null;
  return tables(md.slice(i))[0] ?? null;
}

export function checkResearch(md: string): Research {
  const findings: Finding[] = [];
  const sources = new Set<string>();
  const st = tableAfter(md, /^##\s+Sources/im);
  if (!st) findings.push({ severity: "error", where: "research.md", message: "no Sources table" });
  else {
    const h = st[0].map((c) => c.toLowerCase());
    const id = h.findIndex((c) => c === "id"), url = h.findIndex((c) => c.includes("url") || c.includes("link")), date = h.findIndex((c) => c === "date" || c.includes("published"));
    for (const r of st.slice(1)) {
      const sid = r[id] ?? "";
      if (!/^S\d+$/.test(sid)) { findings.push({ severity: "error", where: "research.md", message: `source id "${sid}" should look like S1` }); continue; }
      sources.add(sid);
      if (url >= 0 && !/^https?:\/\//.test(r[url] ?? "") && !/book|interview|print|archive|report/i.test(r.join(" ")))
        findings.push({ severity: "error", where: `research.md ${sid}`, message: "source has no URL (books, interviews and print need a full citation instead)" });
      if (date >= 0 && !(r[date] ?? "").trim()) findings.push({ severity: "warn", where: `research.md ${sid}`, message: "source has no date; facts go stale" });
    }
  }
  let claims = 0, verified = 0;
  const ct = tableAfter(md, /^##\s+Claims/im);
  if (!ct) findings.push({ severity: "error", where: "research.md", message: "no Claims table" });
  else {
    const h = ct[0].map((c) => c.toLowerCase());
    const id = h.findIndex((c) => c === "id"), claim = h.findIndex((c) => c.startsWith("claim")), src = h.findIndex((c) => c.startsWith("source")), status = h.findIndex((c) => c === "status");
    for (const r of ct.slice(1)) {
      claims++;
      const cid = r[id] ?? `row ${claims}`, s = (r[status] ?? "").toLowerCase(), refs = (r[src] ?? "").match(/S\d+/g) ?? [];
      if (!["verified", "unverified", "disputed", "cut"].includes(s))
        findings.push({ severity: "error", where: `research.md ${cid}`, message: `status "${r[status] ?? ""}" should be verified, unverified, disputed or cut` });
      if (s === "verified") {
        verified++;
        if (!refs.length) findings.push({ severity: "error", where: `research.md ${cid}`, message: "verified claim lists no sources" });
        else if (refs.length < 2 && /\d/.test(r[claim] ?? "")) findings.push({ severity: "warn", where: `research.md ${cid}`, message: "a number with one source: find a second, independent one" });
      }
      if (s === "unverified" || s === "disputed") findings.push({ severity: "warn", where: `research.md ${cid}`, message: `${s}: keep it out of the script until it is checked` });
      for (const ref of refs) if (!sources.has(ref)) findings.push({ severity: "error", where: `research.md ${cid}`, message: `cites ${ref}, which is not in Sources` });
    }
  }
  return { sources, findings, claims, verified };
}

// ---------- timed scripts ----------

export interface Row { start: number; end: number; beat: string; visual: string; vo: string; onScreen: string; sound: string; raw: string }
export interface ScriptReport {
  kind: ScriptKind; duration: number; rate: number; words: number; budget: [number, number];
  voSeconds: number; grade: number; rows: Row[]; findings: Finding[];
}

function toSeconds(s: string): number {
  const p = s.trim().split(":").map(Number);
  return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p.length === 2 ? p[0] * 60 + p[1] : p[0];
}

export function parseTime(cell: string): [number, number] | null {
  const m = cell.replace(/\s/g, "").replace(/[–—]/g, "-").match(/^(\d+(?::\d+(?:\.\d+)?)*(?:\.\d+)?)s?-(\d+(?::\d+(?:\.\d+)?)*(?:\.\d+)?)s?$/);
  return m ? [toSeconds(m[1]), toSeconds(m[2])] : null;
}

export function parseScript(md: string): { rows: Row[]; problems: Finding[] } {
  const problems: Finding[] = [];
  const t = tables(withoutNotes(md)).find((tb) => tb[0].some((c) => /^(vo|voice|voice-?over|narration|dialogue|spoken)$/i.test(c)));
  if (!t) return { rows: [], problems: [{ severity: "error", where: "script", message: "no script table with a VO column (| Time | Visual | VO | On screen | Sound |)" }] };
  const h = t[0].map((c) => c.toLowerCase());
  const col = (re: RegExp) => h.findIndex((c) => re.test(c));
  const ti = col(/^time/), vi = col(/^(visual|picture|shot)/), oi = col(/^(vo|voice|voice-?over|narration|dialogue|spoken)$/), si = col(/on.?screen|text|super/), di = col(/^(sound|sfx|music|audio)/);
  const rows: Row[] = [];
  t.slice(1).forEach((r, i) => {
    const time = parseTime(r[ti] ?? "");
    if (!time) { problems.push({ severity: "error", where: `row ${i + 1}`, message: `can't read the time "${r[ti] ?? ""}" (use 0-3 s or 0:00-0:03)` }); return; }
    const visual = vi >= 0 ? r[vi] ?? "" : "";
    const beat = visual.match(/^([a-z0-9-]+):/i)?.[1] ?? "";
    rows.push({ start: time[0], end: time[1], beat, visual, vo: (r[oi] ?? "").replace(/^["“]|["”]$/g, ""), onScreen: si >= 0 ? r[si] ?? "" : "", sound: di >= 0 ? r[di] ?? "" : "", raw: r.join(" | ") });
  });
  return { rows, problems };
}

export function checkScript(md: string, kind: ScriptKind, duration: number, research: Research | null, rateOverride?: number): ScriptReport {
  const { rows, problems } = parseScript(md);
  const findings: Finding[] = [...problems];
  const rate = rateOverride ?? RATE[kind];
  const allVo = rows.map((r) => r.vo).join(" ");
  const n = words(allVo).length;
  const budget: [number, number] = [Math.round(duration * rate * 0.8), Math.round(duration * rate)];
  const short = duration <= 90;

  // timeline
  if (rows.length) {
    if (rows[0].start !== 0) findings.push({ severity: "error", where: "row 1", message: `starts at ${rows[0].start} s, not 0` });
    rows.forEach((r, i) => {
      if (r.end <= r.start) findings.push({ severity: "error", where: `row ${i + 1}`, message: `ends (${r.end} s) before it starts (${r.start} s)` });
      const next = rows[i + 1];
      if (next && Math.abs(next.start - r.end) > 0.05) findings.push({ severity: "error", where: `row ${i + 2}`, message: `starts at ${next.start} s but row ${i + 1} ends at ${r.end} s (gap or overlap)` });
    });
    const last = rows[rows.length - 1].end;
    if (Math.abs(last - duration) > Math.max(0.5, duration * 0.02)) findings.push({ severity: "error", where: "timeline", message: `script runs ${last} s; the project is ${duration} s` });
  }

  // length
  if (n > budget[1] * 1.05) findings.push({ severity: "error", where: "length", message: `${n} spoken words need ${(n / rate).toFixed(1)} s at ${rate} words/s; budget is ${budget[0]}-${budget[1]} for ${duration} s. Cut words, don't speed up the read` });
  else if (n && n < budget[0]) findings.push({ severity: "warn", where: "length", message: `${n} spoken words is under the ${budget[0]}-${budget[1]} budget; fine if the gaps are music moments, otherwise it will feel thin` });
  rows.forEach((r, i) => {
    const need = words(r.vo).length / rate, slot = r.end - r.start;
    if (need > slot * 1.1 + 0.2) findings.push({ severity: "error", where: `row ${i + 1}`, message: `${words(r.vo).length} words need ${need.toFixed(1)} s; this beat lasts ${slot.toFixed(1)} s` });
  });

  // hook
  const first = rows[0];
  if (first) {
    const hookEnd = short ? 3.5 : 15;
    if (!first.vo.trim() && !first.onScreen.trim()) findings.push({ severity: "error", where: "hook", message: "the first beat has no words heard or read: put the hook on screen from frame 1" });
    const firstSaid = words(sentences(first.vo)[0] ?? "").length / rate;
    if (short && !first.onScreen.trim() && firstSaid > hookEnd) findings.push({ severity: "warn", where: "hook", message: `the opening line takes ${firstSaid.toFixed(1)} s to say and nothing is on screen; land the hook inside 3 s` });
    const opener = stripCitations(first.vo).replace(/^["“]/, "");
    if (BAD_OPENERS.some((re) => re.test(opener))) findings.push({ severity: "error", where: "hook", message: `"${opener.slice(0, 40)}..." could open any video; open on the claim, question or result` });
    const firstSentence = sentences(first.vo)[0] ?? "";
    if (short && words(firstSentence).length > 12) findings.push({ severity: "warn", where: "hook", message: `the opening line is ${words(firstSentence).length} words; a hook lands in 12 or fewer` });
  }

  // call to action
  const ctaRows = rows.filter((r) => CTA.test(`${r.vo} ${r.onScreen}`));
  if (CTA_KINDS.includes(kind)) {
    if (!ctaRows.length) findings.push({ severity: "error", where: "CTA", message: "no call to action: end on one thing to do (a URL, 'try it free', a date)" });
    else if (rows.length && ctaRows[ctaRows.length - 1] !== rows[rows.length - 1] && rows[rows.length - 1].end - ctaRows[ctaRows.length - 1].end > 3)
      findings.push({ severity: "warn", where: "CTA", message: "the call to action is not in the last beat" });
    if (ctaRows.length > 1 && short) findings.push({ severity: "warn", where: "CTA", message: `${ctaRows.length} beats ask for an action; a short gets one` });
  }

  // per-row writing
  const needCite = RESEARCH_KINDS.includes(kind);
  if (needCite && !research) findings.push({ severity: "error", where: "research", message: `${/^[aeiou]/.test(kind) ? "an" : "a"} ${kind} needs research.md (sources + claims): see the research skill` });
  rows.forEach((r, i) => {
    const where = `row ${i + 1}${r.beat ? ` (${r.beat})` : ""}`;
    findings.push(...proseChecks(`${r.vo} ${r.onScreen}`.trim(), where, { maxSentence: short ? 18 : 25, needCitations: needCite, known: research?.sources }));
    const os = words(r.onScreen).length;
    if (os > 8) findings.push({ severity: "warn", where, message: `${os} words on screen; on-screen text reinforces the VO in 3-7 words` });
    const vo = new Set(words(r.vo).map((w) => w.toLowerCase())), osw = words(r.onScreen).map((w) => w.toLowerCase());
    if (osw.length > 4 && osw.filter((w) => vo.has(w)).length / osw.length > 0.85) findings.push({ severity: "warn", where, message: "on-screen text repeats the VO word for word; give the eye something the ear didn't get" });
    if (PLACEHOLDER.test(r.visual)) findings.push({ severity: "error", where, message: "placeholder left in the visual column" });
  });
  if (rows.length && !rows.some((r) => r.vo.trim()) && kind !== "ad") findings.push({ severity: "warn", where: "VO", message: "no voice-over at all; fine for a music-only piece, otherwise write the VO" });

  const grade = gradeLevel(allVo);
  const maxGrade = short ? 8 : 10;
  if (grade > maxGrade) findings.push({ severity: "warn", where: "reading level", message: `VO reads at grade ${grade.toFixed(1)}; aim for ${maxGrade} or below (shorter sentences, shorter words)` });

  if (research) findings.push(...research.findings);
  return { kind, duration, rate, words: n, budget, voSeconds: n / rate, grade, rows, findings };
}

// ---------- copy ----------

export interface CopyReport { format: CopyFormat; stats: Record<string, string | number>; findings: Finding[] }

function sections(body: string): Record<string, string> {
  const out: Record<string, string> = {};
  const parts = body.split(/^##\s+(.+)$/m);
  for (let i = 1; i < parts.length; i += 2) out[parts[i].trim().toLowerCase()] = parts[i + 1].trim();
  return out;
}

function limit(out: Finding[], where: string, text: string, max: number, what: string, severity: Severity = "error") {
  if ([...text].length > max) out.push({ severity, where, message: `${what} is ${[...text].length} characters; the limit is ${max}` });
}

const HASHTAG = /(^|\s)#[\p{L}\p{N}_]+/gu;

export function checkCopy(md: string, format: CopyFormat, research: Research | null, platform = ""): CopyReport {
  const { body: withFm } = frontmatter(md);
  const body = withoutNotes(withFm).trim();
  const findings: Finding[] = [];
  const stats: Record<string, string | number> = {};
  // Copy is published as written, so its sources live under "## Notes" as [S1], not in the post.
  const notesAt = withFm.search(/^##\s+Notes\b/im);
  const notesCites = notesAt < 0 ? [] : citations(withFm.slice(notesAt));
  if (research) for (const c of notesCites) if (!research.sources.has(c)) findings.push({ severity: "error", where: "notes", message: `cites ${c}, which is not in research.md` });
  if (notesCites.length && !research) findings.push({ severity: "error", where: "notes", message: "cites sources but no research.md was found (research: in frontmatter, or <name>.research.md)" });
  const prose = (text: string, where: string) => findings.push(...proseChecks(text, where, { maxSentence: 25, needCitations: false, citedElsewhere: notesCites.length > 0 }));
  const firstLineOpener = (text: string, where: string) => {
    const line = text.split("\n").find((l) => l.trim()) ?? "";
    if (BAD_OPENERS.some((re) => re.test(line.trim()))) findings.push({ severity: "error", where, message: `"${line.slice(0, 40)}..." is a throwaway opener; lead with the point` });
    return line;
  };

  switch (format) {
    case "x-post": {
      limit(findings, "post", body, 280, "the post");
      firstLineOpener(body, "post");
      prose(body, "post");
      stats.characters = [...body].length;
      break;
    }
    case "x-thread": {
      const posts = body.split(/^\s*---\s*$/m).map((p) => p.trim()).filter(Boolean);
      stats.posts = posts.length;
      if (posts.length < 2) findings.push({ severity: "error", where: "thread", message: "a thread needs 2+ posts separated by lines of ---" });
      posts.forEach((p, i) => { limit(findings, `post ${i + 1}`, p, 280, "the post"); prose(p, `post ${i + 1}`); });
      if (posts[0]) {
        firstLineOpener(posts[0], "post 1");
        if (/(\ba thread\b|🧵)[\s.:!👇]*$/iu.test(posts[0]) && words(posts[0]).length < 8) findings.push({ severity: "warn", where: "post 1", message: "post 1 is only an announcement; make it worth reading on its own" });
      }
      if (posts.length > 15) findings.push({ severity: "warn", where: "thread", message: `${posts.length} posts; most threads lose readers after 8-12` });
      break;
    }
    case "linkedin-post": {
      limit(findings, "post", body, 3000, "the post");
      const shown = body.split("\n").filter((l) => l.trim()).slice(0, 2).join(" ");
      if ([...shown].length > 210) findings.push({ severity: "warn", where: "opening", message: "the first two lines run past ~210 characters, so the hook is cut by 'see more'" });
      firstLineOpener(body, "opening");
      const tags = body.match(HASHTAG) ?? [];
      if (tags.length > 5) findings.push({ severity: "warn", where: "hashtags", message: `${tags.length} hashtags; 3-5 is plenty` });
      prose(body, "post");
      stats.characters = [...body].length;
      break;
    }
    case "instagram-caption": {
      limit(findings, "caption", body, 2200, "the caption");
      const first = firstLineOpener(body, "opening");
      if ([...first].length > 125) findings.push({ severity: "warn", where: "opening", message: "the first line runs past 125 characters, so the hook is cut by 'more'" });
      const tags = body.match(HASHTAG) ?? [];
      if (tags.length > 30) findings.push({ severity: "error", where: "hashtags", message: `${tags.length} hashtags; Instagram allows 30` });
      else if (tags.length > 8) findings.push({ severity: "warn", where: "hashtags", message: `${tags.length} hashtags; 3-8 relevant ones beat a wall of them` });
      prose(body.replace(HASHTAG, " "), "caption");
      stats.characters = [...body].length;
      break;
    }
    case "newsletter": {
      const s = sections(body);
      for (const need of ["subject", "preview", "body"]) if (!s[need]) findings.push({ severity: "error", where: need, message: `missing a "## ${need[0].toUpperCase() + need.slice(1)}" section` });
      if (s.subject) { limit(findings, "subject", s.subject, 50, "the subject", "warn"); prose(s.subject, "subject"); }
      if (s.preview) {
        limit(findings, "preview", s.preview, 90, "the preview text", "warn");
        if (s.subject && s.preview.toLowerCase().startsWith(s.subject.toLowerCase().slice(0, 20))) findings.push({ severity: "warn", where: "preview", message: "the preview repeats the subject; use it to add the second reason to open" });
      }
      if (s.body) {
        firstLineOpener(s.body, "body");
        prose(s.body, "body");
        const n = words(s.body).length;
        stats.words = n;
        stats["read time"] = `${Math.max(1, Math.round(n / 230))} min`;
        if (!CTA.test(s.body)) findings.push({ severity: "warn", where: "body", message: "no clear next step for the reader (a link, a reply, a date)" });
      }
      break;
    }
    case "ad-copy": {
      const p = (platform || "meta").toLowerCase();
      const L = p === "google" ? { headline: 30, description: 90, primary: 0 } : p === "linkedin" ? { headline: 70, description: 100, primary: 150 } : { headline: 40, description: 30, primary: 125 };
      const variants = body.split(/^##\s+/m).slice(1);
      stats.variants = variants.length;
      if (!variants.length) findings.push({ severity: "error", where: "ad", message: 'write each variant under "## Variant A" with Primary:, Headline:, Description:, CTA: lines' });
      for (const v of variants) {
        const name = v.split("\n")[0].trim();
        const field = (k: string) => (v.match(new RegExp(`^${k}:\\s*(.+)$`, "im"))?.[1] ?? "").trim();
        const primary = field("primary"), headline = field("headline"), description = field("description"), cta = field("cta");
        if (!headline) findings.push({ severity: "error", where: name, message: "no Headline:" });
        if (L.primary && !primary) findings.push({ severity: "error", where: name, message: "no Primary: text" });
        if (L.primary) limit(findings, `${name} primary`, primary, L.primary, `primary text (the part shown before "more" on ${p})`, "warn");
        limit(findings, `${name} headline`, headline, L.headline, `the ${p} headline`);
        if (description) limit(findings, `${name} description`, description, L.description, `the ${p} description`, p === "google" ? "error" : "warn");
        if (!cta) findings.push({ severity: "warn", where: name, message: "no CTA: line (the button or action)" });
        prose([primary, headline, description].join(". "), name);
      }
      break;
    }
    case "youtube-meta": {
      const s = sections(body);
      const title = s.title ?? "", desc = s.description ?? "", thumb = s["thumbnail text"] ?? "", chapters = s.chapters ?? "";
      if (!title) findings.push({ severity: "error", where: "title", message: 'missing "## Title"' });
      limit(findings, "title", title, 100, "the title");
      if ([...title].length > 60) findings.push({ severity: "warn", where: "title", message: "past ~60 characters the title is cut in search and on phones" });
      if (!desc) findings.push({ severity: "error", where: "description", message: 'missing "## Description"' });
      limit(findings, "description", desc, 5000, "the description");
      const above = desc.split("\n").filter((l) => l.trim())[0] ?? "";
      if ([...above].length > 150) findings.push({ severity: "warn", where: "description", message: "the first line runs past ~150 characters; only that shows above 'more'" });
      if (thumb && words(thumb).length > 5) findings.push({ severity: "warn", where: "thumbnail text", message: `${words(thumb).length} words; thumbnail text reads in 2-4` });
      if (thumb && title && thumb.toLowerCase() === title.toLowerCase()) findings.push({ severity: "warn", where: "thumbnail text", message: "repeats the title; the thumbnail should add to it" });
      if (chapters) {
        const times = [...chapters.matchAll(/^\s*(\d{1,2}:\d{2}(?::\d{2})?)\s+\S/gm)].map((m) => toSeconds(m[1]));
        if (times[0] !== 0) findings.push({ severity: "error", where: "chapters", message: "chapters must start at 0:00" });
        if (times.length < 3) findings.push({ severity: "error", where: "chapters", message: "YouTube needs at least 3 chapters" });
        times.forEach((t, i) => { if (i && t - times[i - 1] < 10) findings.push({ severity: "error", where: "chapters", message: `chapter ${i + 1} starts ${t - times[i - 1]} s after the last; the minimum is 10 s` }); });
        stats.chapters = times.length;
      }
      prose(`${title}. ${above}`, "title + first line");
      stats["title characters"] = [...title].length;
      break;
    }
  }
  if (research) findings.push(...research.findings);
  return { format, stats, findings };
}

/** 100 minus 15 per error and 4 per warning: a quick read of how close a draft is. */
export function score(findings: Finding[]): number {
  const e = findings.filter((f) => f.severity === "error").length, w = findings.length - e;
  return Math.max(0, 100 - 15 * e - 4 * w);
}
