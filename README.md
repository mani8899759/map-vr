# MAP/AR · Revised Ground Floor

A mobile-first preview of the revised ground-floor plan. It turns the supplied drawing into a dimensioned 3D interpretation and lets visitors inspect the whole home or selected rooms.

## Project views

- `/` — project overview and plan reference
- `/site` — full-scale site placement, walk-through guidance, room views, and AR handoff
- `/lens` — the original 360° room lens

The ground-floor model is defined in `lib/plans/revisedGround.js`. Plan coordinates are in feet; `X` runs right across the drawing and `Z` runs down it. The drawing's compass marks North to the left and East toward the top. The main entrance is the AR placement anchor.

## AR behavior

- Browsers that support WebXR `immersive-ar` use plane hit testing. The visitor starts at the planned entrance, places the model on the site, and then physically walks through the tracked layout. Room and furniture guidance follows the visitor; nearby doors can be opened from the walkthrough panel.
- iPhone and iPad open an exported, metre-scaled USDZ model in Apple's AR Quick Look. Quick Look owns the AR view, so the in-page room and door controls are unavailable there; the model's doors are exported open so the visitor can move around and look through the planned rooms.
- Other browsers can export the USDZ file and use the interactive 3D viewer.

AR placement is not automatic survey registration. The visitor must line the entrance and plan compass up with the actual plot. WebXR walk tracking and Quick Look object tracking keep the placed model in view as the tablet moves, but neither measures or corrects the plan against the land. This is a visual interpretation of the drawing, not a construction or survey model.

## Run locally

```bash
npm install
npm run dev
```

Camera and motion permissions require HTTPS or `localhost`. For site placement, use a compatible AR browser or Safari on an iPhone/iPad.
