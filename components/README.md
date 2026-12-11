# Components

Reusable motion pieces, grouped by what they do. The HyperFrames registry (~450 blocks and components) is the first stop; this folder holds the studio's own components and the map from each category to registry items, Remotion/Three.js alternatives and the Finn × Blender shot recipes.

| Category | What |
|---|---|
| [typography](typography/) | Kinetic type, title cards, quotes, number counters |
| [transitions](transitions/) | Cuts, wipes, whips, zooms, glitch and morph transitions |
| [backgrounds](backgrounds/) | Gradients, aurora, blobs, grids, loops behind content |
| [particles](particles/) | Particles, sparks, dust, confetti, data points |
| [captions](captions/) | Caption styles driven by word timings |
| [charts](charts/) | Bar, line, race, pie, counters, maps with data |
| [camera-effects](camera-effects/) | Camera shake, push-in, scan, rack focus, parallax |
| [device-mockups](device-mockups/) | Phones, laptops, browsers, app frames for UI |
| [ui-animations](ui-animations/) | Cursor choreography, clicks, morphs, chat bubbles, notifications |
| [character-rigs](character-rigs/) | Reusable 2D/3D characters and rigs |

Rule: search before building (`npx hyperframes catalog --query "..."`). Build a component here only when nothing fits, and when you'll use it again.
