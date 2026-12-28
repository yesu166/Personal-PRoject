# Little Lights ✦

A tiny, atmospheric 3D island adventure made for the browser.

You arrive on a quiet shore with a small companion. Explore the island, collect five lost lights, and bring them back to the lighthouse. The project now loads two rigged GLB travellers, gives them a coordinated colour palette, adds procedural locomotion, and drives the detailed traveller's cape through a real-time Verlet cloth approximation.

## Run locally

Requirements: Node.js 20+ and npm.

1. Download the [Little Lights character asset pack](https://github.com/yesu166/Personal-PRoject) from the conversation attachment supplied with this project.
2. Extract the ZIP into the repository root. It creates `public/models/` with both GLB files and their attribution.
3. Run:

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite.

## Controls

- WASD / arrow keys: move
- Shift: run
- Space: jump
- E: interact at the lighthouse
- Drag the mouse: orbit the camera
- On touch screens: use the on-screen joystick and action buttons

## Character integration

- `sky-cotl-sky-kid.glb` is the main traveller. Its dedicated 27-joint cape skeleton is driven by a fixed-step Verlet simulation with gravity, wind, distance constraints, and simple body/ground collision.
- `skykid-unity.glb` is the companion. Its 45-joint body rig receives procedural idle and locomotion motion.
- Both source models contain rigs but no animation clips, so the first-pass idle/walk/run motion is procedurally generated from the existing skeletons.
- Material instances are recoloured in code. The main traveller receives a cool teal cape, pale sea-glass outfit, dark blue hair and warm trim; the companion gets a muted rose/teal palette.

The cape simulation is a lightweight character-cloth approximation, not a full finite-element cloth solver. It is designed to be appropriate for a browser game and to reuse the model's original cape bones.

## Asset files required for deployment

The source code expects:

```text
public/models/sky-cotl-sky-kid.glb
public/models/skykid-unity.glb
```

The GLBs are not committed in this source snapshot because the GitHub connection used to edit the repository supports text files, not direct binary attachment uploads. Add them using the included ZIP asset pack, then commit and push the resulting `public/models/` folder. Until those files are present, the game keeps its procedural placeholder travellers.

See [public/models/ATTRIBUTION.md](public/models/ATTRIBUTION.md) for source credits and license details.

## Island and story

- **Old dock:** arrival point and first view of the island.
- **Little village:** small homes, warm windows, and the main path.
- **Flower meadow:** open space with small glowing flowers.
- **Lighthouse path:** a raised route toward the island's landmark.
- **Lighthouse:** the final interaction and New Year message.

## Performance philosophy

Keep the experience beautiful per millisecond:
- WebGL renderer with capped device pixel ratio
- Reused geometries and instanced decorative objects
- No runtime global illumination or heavy volumetric effects
- Small, readable scene composition before adding expensive effects

## Vercel

The repository includes `vercel.json` configured for Vite:

- Install: `npm install`
- Build: `npm run build`
- Output: `dist`

After adding the GLBs and pushing them to GitHub, Vercel can include the character files in the next deployment.

## Status

Early playable prototype. Character motion and cape simulation are first-pass systems that still need visual tuning in the actual browser.
