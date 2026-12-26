# Manim engine

Python-scripted mathematical animation (Manim Community). Best for equations, graphs, geometry, algorithms and physics explainers.

```bash
uv tool install manim                 # needs a LaTeX install for MathTex (brew install --cask mactex-no-gui)
# create-project.ts --engine manim copies the starter into src/
node scripts/preview.ts projects/<project>          # = manim -pql scene.py
node scripts/render.ts projects/<project>           # = manim -qk --fps <fps> -r <w>,<h> -o master.mp4 scene.py
```

- One `Scene` class per file renders by default; keep the main scene first in `scene.py`.
- Match the project's palette: set `config.background_color` and pass brand colours to mobjects.
- Time animations to the VO: `self.wait()` lengths come from `generated-assets/words.json` (captions skill).
- Render Manim scenes as clips and compose them with titles and music in HyperFrames for longform.
