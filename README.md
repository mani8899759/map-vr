# MAP/AR · Revised Ground Floor

A mobile-first preview of the revised ground-floor plan. It turns the supplied drawing into a dimensioned 3D interpretation and lets visitors inspect the whole home or selected rooms.

## Project views

- `/` — project overview and plan reference
- `/site` — orbitable whole-home model, room viewpoints, and site-placement flow
- `/lens` — the original 360° room lens

The ground-floor model is defined in `lib/plans/revisedGround.js`. Plan coordinates are in feet; `X` runs right across the drawing and `Z` runs down it. The drawing's compass marks North to the left and East toward the top. The main entrance is the AR placement anchor.

## AR behavior

- Browsers that support WebXR `immersive-ar` use plane hit testing. The visitor scans for ground, places the model at the future main-door position, and rotates it to align the plan compass with the site.
- iPhone and iPad use an exported USDZ model and Apple's AR Quick Look. Quick Look places the model on a surface; the visitor aligns the entrance and orientation on site.
- Other browsers can export the USDZ file and use the interactive 3D viewer.

AR placement is not automatic survey registration. The plan image supplies the layout and marked dimensions, but a visitor still has to align the entrance and compass with the real plot. This preview is a visual interpretation of the drawing, not a construction or survey model.

## Run locally

```bash
npm install
npm run dev
```

Camera and motion permissions require HTTPS or `localhost`. For site placement, use a compatible AR browser or Safari on an iPhone/iPad.
