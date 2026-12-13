# Models and motion in this project

| Asset | Used for | Source | Licence | Fetched |
|---|---|---|---|---|
| Universal Base Characters [Standard] (Superhero_Male_FullBody, Hair_SimpleParted, Eyebrows_Regular) | Body, face, hair of the original character "Silas Vane" | Quaternius, https://quaternius.itch.io/universal-base-characters | CC0 1.0 | 2026-12-18 |
| Universal Animation Library [Standard] (Walk_Formal_Loop, Idle_Loop, Pistol_Reload, Pistol_Aim_Neutral, Pistol_Shoot) | Body motion | Quaternius, https://quaternius.itch.io/universal-animation-library | CC0 1.0 | 2026-12-18 |

The tuxedo, bow tie, pistol, set, lights and painted shading are built in code (`src/build_char.js`, `src/seq.js`, `src/c3d.js`).
The face is the pack's own generic face; it was not altered to resemble any real person.

## Model-sheet character (`src/char3.blend`, 2026-12-22)

Same two CC0 packs. From the base character pack: the body mesh and skeleton (Superhero_Male_FullBody) and the
parted hair cap, which stays under the new hair as dark filler. From the animation library: Walk_Formal_Loop,
Idle_Loop and Pistol_Reload. Built in this project, in code: the reshaped proportions and face, eyes, lids, brows,
ribbon hair, tuxedo, shirt, bow tie, shoes, pistol, the facial shape keys and their drivers, and the paint shaders
(`src/ch1_base.js` … `src/ch4_rig.js`, `src/c3d.js`).

The costume, hair and palette follow the user's model sheet (`refs/model-sheet.png`). The sheet's portraits are of a
real actor; the face of this model is an original one and was not shaped to resemble him or anyone else.
