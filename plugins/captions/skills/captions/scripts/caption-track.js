// Caption track for HTML engines (HyperFrames, Three.js pages, any browser composition).
// Plays the captions skill's *.pages.json with word highlighting, as a pure function of time.
//
//   import { captionTrack } from "./caption-track.js";
//   const pages = (await (await fetch("words.pages.json")).json()).pages;
//   const track = captionTrack(document.getElementById("captions"), pages, { style: "pop", highlight: "#FFE600" });
//   window.addEventListener("hf-seek", (e) => track.seek(e.detail.time));   // HyperFrames seek protocol
//   track.seek(0);
//
// Styles match burn.py: pop | karaoke | clean | boxed. Position the container with CSS.

const CSS = `
.ct{position:absolute;left:6%;right:6%;text-align:center;font-family:var(--ct-font,Inter,system-ui,sans-serif);
  font-weight:800;line-height:1.12;color:var(--ct-color,#fff);pointer-events:none}
.ct-line{display:block}
.ct-w{display:inline-block;margin:0 .14em;transition:none}
.ct--pop .ct-w,.ct--karaoke .ct-w{-webkit-text-stroke:.09em var(--ct-stroke,#000);paint-order:stroke fill}
.ct--pop{text-transform:uppercase;font-size:var(--ct-size,8.5vw)}
.ct--karaoke{font-size:var(--ct-size,6.5vw)}
.ct--clean{font-weight:700;font-size:var(--ct-size,5vh);text-shadow:0 .05em .25em rgba(0,0,0,.6)}
.ct--boxed{font-weight:700;font-size:var(--ct-size,5vh)}
.ct--boxed .ct-line span.ct-box{background:rgba(0,0,0,.62);border-radius:.35em;padding:.05em .4em;box-decoration-break:clone;-webkit-box-decoration-break:clone}
.ct-w.is-active{color:var(--ct-highlight,#FFE600)}
.ct--pop .ct-w.is-active{transform:translateY(-.06em)}
.ct--karaoke .ct-w.is-upcoming{opacity:.45}
`;

export function captionTrack(container, pages, opts = {}) {
  const style = opts.style ?? "pop";
  if (!document.getElementById("ct-style")) {
    const s = document.createElement("style");
    s.id = "ct-style";
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  container.classList.add("ct", `ct--${style}`);
  if (opts.highlight) container.style.setProperty("--ct-highlight", opts.highlight);
  if (opts.font) container.style.setProperty("--ct-font", opts.font);
  if (opts.size) container.style.setProperty("--ct-size", opts.size);

  let shown = -1;
  const words = []; // spans of the page on screen

  function mount(i) {
    container.textContent = "";
    words.length = 0;
    if (i < 0) return;
    const p = pages[i];
    for (const line of p.lines) {
      const l = document.createElement("span");
      l.className = "ct-line";
      const holder = style === "boxed" ? l.appendChild(Object.assign(document.createElement("span"), { className: "ct-box" })) : l;
      for (const wi of line) {
        const w = document.createElement("span");
        w.className = "ct-w";
        w.textContent = p.words[wi].text;
        holder.appendChild(w);
        words[wi] = w;
      }
      container.appendChild(l);
    }
  }

  function seek(t) {
    const i = pages.findIndex((p) => t >= p.start && t < p.end);
    if (i !== shown) { mount(i); shown = i; }
    if (i < 0 || style === "clean" || style === "boxed") return;
    const p = pages[i];
    let active = -1;
    p.words.forEach((w, k) => { if (t >= (k === 0 ? p.start : w.start)) active = k; });
    words.forEach((el, k) => {
      el.classList.toggle("is-active", k === active);
      el.classList.toggle("is-upcoming", k > active);
    });
  }

  return { seek };
}
