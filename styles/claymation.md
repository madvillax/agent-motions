# Claymation

Handmade, tactile, charming. Stop-motion look for brand stories, product explainers and social.

| | |
|---|---|
| **Palette** | pastel or primary plasticine colours, slightly desaturated; warm white light |
| **Type** | chunky rounded letters that look modelled in clay, or cut-paper labels |
| **Materials** | subsurface scattering, fingerprints and tool marks, slight lumpiness, matte surfaces |
| **Motion** | stepped animation at 12 fps (hold each pose 2 frames), tiny frame-to-frame jitter ("boil"), no motion blur |
| **Camera / light** | miniature set, macro lens with shallow depth of field (tilt-shift feel), soft key from a window, gentle shadows |
| **Sound** | foley-heavy: squishes, taps, wooden clicks; light acoustic or toy-piano score |
| **Engines** | Blender (clay shader + displacement + stepped keyframes), Three.js for simple sets, generated footage for B-roll |

**Prompt fragment:**
`claymation stop-motion style, plasticine figures with visible fingerprints, miniature handmade set, macro lens, tilt-shift shallow depth of field, soft window light, matte clay texture, Aardman-like charm`

**Blender recipe:** Principled BSDF roughness 0.7-0.85, subsurface 0.1-0.2, noise texture → displacement 0.002-0.005, keyframe interpolation "Constant", render every 2nd frame then hold.

**Avoid:** glossy surfaces, perfect geometry, smooth 30 fps interpolation, motion blur.
