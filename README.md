# Little Lights ✦

A tiny, atmospheric 3D island adventure made for the browser.

You arrive on a quiet shore with a small companion. Explore the island, collect five lost lights, and bring them back to the lighthouse. This is the first playable foundation: original procedural scenery and characters, no heavyweight asset downloads.

## Run locally

Requirements: Node.js 20+ and npm.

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

## Current prototype

- Stylized low-poly island surrounded by animated water
- Cosmic night sky with a distant black-hole / accretion-ring landmark
- Village, dock, flower meadow, trees, and lighthouse
- Two original procedural traveller characters
- Five collectible lights and a simple New Year ending
- Responsive controls and capped pixel ratio for modest hardware

## Direction

The visual target is a celestial storybook: warm handcrafted island details under an enormous, quiet cosmic sky. The first pass deliberately uses lightweight geometry and procedural materials. We'll replace or refine pieces with custom Blender assets as the world takes shape.

## Performance philosophy

Keep the experience beautiful per millisecond:
- WebGL renderer with a capped device pixel ratio
- Reused geometries and instanced decorative objects where practical
- No runtime global illumination or heavy volumetric effects
- Small, readable scene composition before adding expensive effects

## Project status

Early playable prototype. Art, movement feel, island layout, story, sound, and ending are all open for iteration.
