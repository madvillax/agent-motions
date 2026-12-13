# Silas Vane ("Nightjar"): character sheet

The rigged 3D character built from the user's model sheet (`refs/model-sheet.png`), in Baku (headless Blender 5.3).
The finished file is `src/char3.blend`; the rendered sheet is `assets/characters/silas-vane/model-sheet-3d.png`.

**Personality in three words:** composed, watchful, dry.

## What follows the sheet, and what does not

| From the sheet | Built as |
|---|---|
| Proportions (tall, narrow-shouldered, long legs) | Base body rescaled: head 0.89, slimmer neck, shoulders in, arms 5% longer, hands 0.87 |
| Hair: side part, broad swept ribbons, feathered tips, dark roots, amber crests | 81 ribbons (244 ridged strips) traced along a flow field over the skull, tone varied per ribbon |
| Tuxedo: peak satin lapels, one button, flap pockets, pocket square | Separate meshes: jacket, sleeves, lapels, jacket collar, pocket flaps, pocket square, buttons |
| Shirt: turn-down collar, bib with studs, French cuffs with links | Separate meshes: bib, collar, studs, cuffs |
| Bow tie, creased trousers, cap-toe shoes | Separate meshes |
| Palette swatches | The colour ramps of the paint shaders (below) |
| Five expressions | Four dials on the rig plus neutral (below) |
| Painted look: angular planes, hard tone steps, warm light, burgundy shadow | Procedural shaders: light is quantised into the palette steps with brushed edges; no image is projected |
| **The face on the sheet** | **Not copied.** The sheet's portraits are of a real actor. The face here is an original one in the same style: angular planes, high cheekbones, tapered jaw, straight nose, deep-set eyes, heavy straight brows. It was shaped from measurements of the base mesh only. |

## Proportions

- Standing height 1.79 m to the crown, 1.82 m with hair. Chin to crown 0.21 m: about 8.5 heads (the sheet measures about 8.2).
- Eye line 1.69 m, mouth 1.62 m, chin 1.58 m. Shoulder joints 0.35 m apart.
- Rest pose: T-pose, facing -Y, Z up. The character's left is +X.

## Colours (as built)

| Part | Shadow to light |
|---|---|
| Skin | `#3a2022` `#6e3a31` `#a7623f` `#cc874f` `#e8b37c` |
| Hair | `#150c0d` `#2a1512` `#3d1f19` `#713922` `#a15f30` `#c07a3c` |
| Tuxedo cloth | `#070506` `#130c0d` `#201617` `#2e2122` `#3f2f2e` |
| Satin (lapels, bow tie) | `#060405` `#150e0f` `#281b1c` `#3d2c2c` `#574441` |
| Shirt | `#3b2d29` `#a59079` `#e4d2ba` `#f6ecdb` |
| Shoes | `#030203` `#0b0808` `#171112` `#251c1c` |
| Eyes | grey-green iris, painted in the eye shader |
| Sheet background | `#242228` |

Skin, hair and shirt are the sheet's own swatches. The tuxedo ramp is a warm near-black, a little darker than the
sheet's swatches, so it holds against the film's dark amber room.

## Rig

67 bones (the base skeleton plus `eye_l`, `eye_r`). Everything on the face is driven from custom properties on the
`Armature` object; their names are also stored in `Armature["rig_props"]`.

| Dial | Range | What it does |
|---|---|---|
| `expr_focused` | 0 to 1 | Brows down and in, lids narrowed, mouth set |
| `expr_angry` | 0 to 1 | Brows hard down and in, squint, corners of the mouth down, lips pressed |
| `expr_suspicious` | 0 to 1 | His right brow up, left brow down, eyes 22 degrees to his left, light squint |
| `expr_smile` | 0 to 1 | One-sided smile (his left corner fully, the right a third), lower lids lift |
| `blink`, `blink_l`, `blink_r` | 0 to 1 | Lids close (the upper lid ends just past the lower one) |
| `squint`, `eyes_wide` | 0 to 1 | Narrow or open both eyes |
| `brow_l`, `brow_r` | -1 to 1 | Brow down or up, each side |
| `brow_pinch` | 0 to 1 | Inner brows together |
| `smile_l`, `smile_r`, `frown`, `mouth_tight` | 0 to 1 | Mouth shapes |
| `jaw_open` | 0 to 1 | Jaw turns 9 degrees; the mouth is a dark pocket (no teeth or tongue) |
| `look_h`, `look_v` | -1 to 1 | Both eyes: 30 degrees to his left (+) or right, 20 degrees up (+) or down |
| `eye_track` | 0 to 1 | Eyes follow the empty `CTL_look` instead of the two dials |
| `ik_hand_l`, `ik_hand_r`, `ik_foot_l`, `ik_foot_r` | 0 to 1 | 0: the limb plays its clip (FK). 1: it reaches for `CTL_hand_*` / `CTL_foot_*` and copies its rotation |

18 shape keys on `Body` sit behind the dials: `Blink`, `Squint`, `Wide`, `BrowDown`, `BrowIn`, `BrowUp`, `Smile`, `Frown`
(each left and right), `MouthTight`, `JawOpen`. Each key's value is a plain sum of dials, so the expressions mix.
Spine, neck, head, shoulders, arms, legs, feet and fingers are the base skeleton's bones, with its skin weights;
the clothes take their weights from the body under them. The body under the clothes is hidden by a mask, so nothing pokes through.

The pistol (`Gun_*` objects, rigid to `hand_r`) is a prop for the film and is hidden on the model sheet.

## Expressions

| Expression | Dials | Head |
|---|---|---|
| Neutral | none | level |
| Focused | `expr_focused` 1 | chin 4 degrees down |
| Angry | `expr_angry` 1 | chin 7 degrees down |
| Suspicious | `expr_suspicious` 1 | turned 20 degrees to his left |
| Subtle smile | `expr_smile` 1, `look_h` 0.45, `look_v` 0.3 | turned 16 degrees to his right, chin 8 degrees down |

## Rebuild and render

```bash
bash src/build_char3.sh nj3d 1        # all six stages; a checkpoint per stage in src/ck/ (give 2-6 to start later)
```

| Stage | Script | Checkpoint |
|---|---|---|
| 1 Proportions, original face | `ch1_base.js` | `ck/char3_1.blend`, `ck/landmarks.json` |
| 2 Tuxedo, shirt, bow tie, shoes | `ch2_suit.js` | `ck/char3_2.blend` |
| 3 Jaw, chin, hooded lids | `ch3a_lids.js` | `ck/char3_3a.blend`, `ck/face_lm.json` |
| 4 Painted face map, eyes, skin shader | `tools/face_map.py`, `ch3b_face.js` | `tex/face_map.png`, `ck/char3_3.blend` |
| 5 Hair | `tools/hair_maps.py`, `ch3c_hair.js` | `ck/hair_maps.json`, `ck/char3_4.blend` |
| 6 Rig, shape keys, drivers, IK, pistol | `ch4_rig.js` | `char3.blend` |

Stills of any pose, dial setting and camera: `src/shots.js` (one open file, many shots). The model sheet is 16 such
stills laid out by `src/tools/model_sheet.py`. Shared helpers: `src/ch_util.js`, `src/ch_face.js`; paint shader: `src/c3d.js`.

## Known limits

- The lids do not follow the gaze on their own; open them with `eyes_wide` when he looks up.
- Hair is rigid to the head; cloth is skinned, not simulated.
- Fingers are FK only. No teeth or tongue.
- The base mesh is coarse (6,285 vertices before subdivision); the painted look hides it, a clay render would not.

## Rights

Base body and skeleton: Quaternius Universal Base Characters, CC0. Motion clips: Quaternius Universal Animation
Library, CC0 (`assets/models/LICENSES.md`). Everything else is made in this project. No real person's likeness.
