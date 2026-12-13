// Capture frames of src/index.html (which exposes window.seek(t)) with the installed Google Chrome over
// the DevTools protocol: no Playwright download, no dependencies.
//
//   node src/capture.mjs --stills 1.0,8.5,20          # -> stills/still-<t>.jpg
//   node src/capture.mjs --from 0 --to 45 --fps 30     # -> src/out/frames/000000.jpg ...
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const PROJECT = resolve(HERE, "..");
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const W = 1080, H = 1920;

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const port = 9300 + Math.floor(Math.random() * 500);
const profile = mkdtempSync(join(tmpdir(), "doom-chrome-"));

const chrome = spawn(CHROME, [
  "--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  `--window-size=${W},${H}`, "--hide-scrollbars", "--allow-file-access-from-files",
  "--force-device-scale-factor=1", "--disable-gpu-vsync", "--mute-audio", "about:blank",
], { stdio: "ignore" });

async function wsUrl() {
  for (let i = 0; i < 100; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const pg = list.find((t) => t.type === "page");
      if (pg) return pg.webSocketDebuggerUrl;
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("Chrome did not start");
}

const ws = new WebSocket(await wsUrl());
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let id = 0;
const pending = new Map();
const events = [];
ws.addEventListener("message", (m) => {
  const msg = JSON.parse(m.data);
  if (msg.id && pending.has(msg.id)) {
    const { res, rej } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? rej(new Error(JSON.stringify(msg.error))) : res(msg.result);
  } else if (msg.method) events.push(msg);
});
const send = (method, params = {}) => new Promise((res, rej) => {
  const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params }));
});
const evaluate = async (expr) => {
  const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result.value;
};

try {
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: pathToFileURL(join(HERE, "index.html")).href + "#capture" });
  for (let i = 0; i < 200 && !events.some((e) => e.method === "Page.loadEventFired"); i++) await new Promise((r) => setTimeout(r, 50));
  await evaluate("window.ready ? window.ready() : document.fonts.ready.then(() => true)");

  const shot = async (t, file, q = 92) => {
    await evaluate(`Promise.resolve(window.seek(${t}))`);
    const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: q, captureBeyondViewport: false });
    writeFileSync(file, Buffer.from(data, "base64"));
  };

  if (opt("stills")) {
    const dir = join(PROJECT, "stills");
    mkdirSync(dir, { recursive: true });
    for (const t of opt("stills").split(",").map(Number)) {
      const f = join(dir, `still-${t.toFixed(2)}.jpg`);
      await shot(t, f);
      console.log(f);
    }
  } else {
    const fps = Number(opt("fps", 30)), from = Number(opt("from", 0)), to = Number(opt("to", 45));
    const dir = resolve(PROJECT, opt("out", "src/out/frames"));
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    const n = Math.round((to - from) * fps);
    const t0 = Date.now();
    for (let i = 0; i < n; i++) {
      await shot(from + i / fps, join(dir, `${String(i).padStart(6, "0")}.jpg`), 94);
      if (i % 150 === 0) console.log(`frame ${i}/${n}  ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    }
    console.log(`done: ${n} frames in ${dir}`);
  }
} finally {
  ws.close();
  chrome.kill();
  setTimeout(() => rmSync(profile, { recursive: true, force: true }), 500);
}
