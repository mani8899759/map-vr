// REVISED GROUND FLOOR (Canva / PDF plan) — measured in feet.
// Origin: north-west corner of the plot boundary (top-left of the drawing). X → right, Z → down.
// Scale on the 150-dpi drawing: 24.4 px per foot (checked against 12'-11", 11'-8", 12'-4½", 22'-7", 9'-4", 9'-7").

const OUT = 0.6, IN = 0.4;

export const PLAN = {
  id: "rgf",
  name: "Revised ground floor",
  height: 10,
  orientation: { north: "left", east: "top" },
  map: "/plans/revised-ground.jpg",
  // plan feet → 0..1 position on the map image
  mapPoint: (x, z) => ({ px: (15 + x * 24.4) / 860, py: (15 + z * 24.4) / 1035 }),

  // areas with the house floor level (everything else is the lower outside ground)
  inside: [[4.4, 3.4, 16, 27], [16, 3.4, 29.8, 35.6], [29.8, 5.1, 34, 15.9]],
  // warm ceiling lights (feet)
  lights: [[10.5, 7], [10.5, 13], [14, 23], [23.5, 8.5], [19, 18.6], [22.9, 28.5], [22.9, 32.5], [25.5, 22.8], [31.9, 10.5]],

  // [x1, z1, x2, z2, thickness, openings, options]; opening "at" is measured from the wall's start
  walls: [
    // north: hall folding French doors (wood + grill, glass) and the work-space window
    [4.4, 3.4, 30, 3.4, OUT, [
      { at: 5.95, w: 10.1, type: "fold", panels: 6, glass: true, swing: -1, name: "Folding French door" },
      { at: 19.05, w: 4.3, type: "window" },
    ]],
    // west of the hall (bike-park side slit window)
    [4.4, 3.4, 4.4, 27.0, OUT, [{ at: 19.75, w: 3.3, type: "window", sill: 2 }]],
    // south of the hall: main entrance double door
    [4.4, 27.0, 16.0, 27.0, OUT, [{ at: 9.45, w: 3.3, type: "door", leaves: 2, swing: -1, name: "Main door" }]],
    // east outer wall: door to utility, ventilators
    [29.8, 3.4, 29.8, 35.6, OUT, [
      { at: 8.35, w: 2.6, type: "door", swing: 1, name: "Utility door" },
      { at: 15.1, w: 1.4, type: "vent" },
      { at: 19.15, w: 2, type: "vent" },
    ]],
    // bedroom south wall with window
    [16.0, 35.6, 29.8, 35.6, OUT, [{ at: 7.1, w: 3, type: "window" }]],
    // bedroom west wall (also the "bedroom entrance" wall beside the foyer)
    [16.0, 20.4, 16.0, 35.6, IN],

    // hall ↔ work space: bi-folding door
    [17.7, 3.4, 17.7, 13.5, IN, [{ at: 3.35, w: 6.1, type: "fold", panels: 4, swing: 1, name: "Bi-folding door" }]],
    // work space ↔ staircase
    [17.7, 13.5, 29.8, 13.5, IN],
    // bedroom entrance door
    [16.0, 22.1, 21.1, 22.1, IN, [{ at: 1.7, w: 2.6, type: "door", swing: 1, name: "Bedroom door" }]],
    // washroom
    [21.1, 20.4, 29.8, 20.4, IN],
    [21.1, 20.4, 21.1, 25.3, IN],
    [21.1, 25.3, 29.8, 25.3, IN, [{ at: 4.7, w: 2.4, type: "door", hinge: "start", swing: -1, name: "Washroom door" }]],
    [24.4, 20.6, 24.4, 23.8, 0.1, [{ at: 1.6, w: 3.2, type: "glass" }], { height: 7 }],
    // utility annex
    [29.8, 5.1, 34.0, 5.1, OUT],
    [34.0, 5.1, 34.0, 15.9, OUT],
    [29.8, 15.9, 34.0, 15.9, OUT],
    // cut-out (slab cut out, open to the sky) behind glass
    [4.4, 17.7, 11.9, 17.7, 0.1, [{ at: 3.75, w: 7.5, type: "glass" }]],
    [11.9, 17.7, 11.9, 27.0, 0.1, [{ at: 4.65, w: 9.3, type: "glass" }]],
  ],

  // Site guide: what each spot of the plot will have (feet). Shown as labels in AR as you walk up to them.
  items: [
    { x: 13.85, z: 27.0, t: "Main door", d: "Double teak door" },
    { x: 13.4, z: 29.6, t: "Entrance steps", d: "Floating oak steps" },
    { x: 6.5, z: 27.4, t: "Shoe rack", d: "Walnut, beside the entrance" },
    { x: 8.2, z: 22.3, t: "Open-to-sky cut-out", d: "No roof · planter with palms, glass all round" },
    { x: 5.0, z: 8.7, t: "TV unit", d: "Low walnut unit + wall panel" },
    { x: 13.0, z: 7.5, t: "Sofa set", d: "Two sofas + glass centre table" },
    { x: 10.35, z: 3.4, t: "Folding French doors", d: "6 glass panels, open to the garden" },
    { x: 17.7, z: 6.75, t: "Bi-folding door", d: "Hall ↔ work space" },
    { x: 16.8, z: 13.5, t: "Designer column" },
    { x: 23.4, z: 5.0, t: "Work desk", d: "Walnut desk + chair, under the window" },
    { x: 27.0, z: 9.5, t: "Bookshelf", d: "Open walnut shelves on the east wall" },
    { x: 23.5, z: 15.3, t: "Floating staircase", d: "Oak treads, glass railing" },
    { x: 23.8, z: 17.9, t: "Handwash", d: "Under the staircase, with mirror" },
    { x: 20.35, z: 21.25, t: "Tall cupboard" },
    { x: 17.7, z: 22.1, t: "Bedroom door" },
    { x: 25.8, z: 25.3, t: "Washroom door" },
    { x: 22.8, z: 21.9, t: "Rain shower", d: "Glass partition" },
    { x: 26.2, z: 20.9, t: "Wash basin + mirror" },
    { x: 28.9, z: 23.4, t: "WC", d: "Wall-hung" },
    { x: 26.3, z: 30.6, t: "King bed", d: "Headboard on the east wall, side tables" },
    { x: 17.2, z: 31.0, t: "Wardrobe", d: "Full height, west wall" },
    { x: 23.1, z: 35.6, t: "Bedroom window" },
    { x: 31.1, z: 6.9, t: "Washing machine", d: "Utility" },
    { x: 33.1, z: 11.0, t: "Utility sink + counter" },
    { x: 29.8, z: 11.75, t: "Utility door" },
    { x: 16.6, z: 2.6, t: "Garden sit-out", d: "Oak deck" },
    { x: 7.0, z: 35.5, t: "Car parking" },
    { x: 2.3, z: 15.9, t: "Lift" },
    { x: 32.8, z: 2.4, t: "Pet area", d: "Dogs room + bathing" },
    { x: 2.2, z: 22.3, t: "Bike parking" },
  ],

  // Guided tour: the route you walk, starting at the entrance (feet).
  // door: the walk pauses here until that door is opened (tap). look: what to turn towards at this stop.
  tour: [
    { id: "entrance", x: 13.8, z: 31.5, label: "Entrance steps", look: [13.8, 20] },
    { x: 13.8, z: 29.8, door: "Main door", label: "Main door · tap to open", look: [13.8, 20] },
    { id: "foyer", x: 13.8, z: 25.2, label: "Foyer · slab cut-out (open to the sky) on your left", look: [7.5, 22] },
    { x: 13.2, z: 18.5 },
    { id: "hall", x: 12.6, z: 14.4, label: "Hall · TV wall, sofas, carpet", look: [5, 8.5] },
    { x: 15.0, z: 16.2 },
    { id: "handwash", x: 16.2, z: 17.9, label: "Floating staircase · handwash under it", look: [23.5, 15.5] },
    { x: 17.9, z: 19.7, door: "Bedroom door", label: "Bedroom entrance · tap to open", look: [17.7, 25] },
    { x: 17.9, z: 24.2 },
    { id: "bedroom", x: 20.6, z: 28.6, label: "Bedroom", look: [27, 30.6] },
    { x: 22.5, z: 26.6 },
    { x: 25.8, z: 28.2, door: "Washroom door", label: "Washroom · tap to open", look: [25.8, 20] },
    { id: "washroom", x: 25.8, z: 23.4, label: "Washroom · shower, basin, WC", look: [23, 22] },
    { x: 25.8, z: 27.2 },
    { x: 19.5, z: 26.0 },
    { x: 17.9, z: 22.6 },
    { x: 17.4, z: 18.6 },
    { x: 15.3, z: 14.6 },
    { x: 15.6, z: 12.8 },
    { x: 16.9, z: 12.2, door: "Bi-folding door", label: "Bedroom / work space · tap to open", look: [17.7, 6.7] },
    { x: 16.9, z: 8.2 },
    { id: "work", x: 21.5, z: 8.2, label: "Work space", look: [27, 11] },
    { x: 16.9, z: 8.0 },
    { x: 16.6, z: 6.95 },
    { x: 8.5, z: 7.0, door: "Folding French door", label: "Folding French doors · tap to open", look: [8.5, 0] },
    { x: 8.5, z: 4.6 },
    { id: "garden", x: 8.5, z: 1.7, label: "Garden", look: [2, 1.5] },
    { x: 15.2, z: 2.1, label: "Sit-out · green belt and timber fins", look: [23, 1.5] },
    { id: "sitout", x: 16.4, z: 2.4, label: "End of tour · sit-out", look: [8, 6] },
  ],

  // QR standing spots (feet; heading 0 = up the drawing, 90 = right)
  spots: [
    { id: "entrance", face: "the main door", room: "Entrance steps", x: 13.8, z: 34, heading: 0 },
    { id: "hall", face: "the folding French doors (garden side)", room: "Hall", x: 10.5, z: 12.8, heading: 0 },
    { id: "foyer", face: "the hall (main door behind you)", room: "Foyer", x: 14, z: 24.5, heading: 0 },
    { id: "work", face: "the window above the desk", room: "Work space", x: 23.5, z: 9.5, heading: 0 },
    { id: "handwash", face: "the handwash under the staircase", room: "Handwash / staircase", x: 18.6, z: 18.8, heading: 90 },
    { id: "bedroom", face: "where the bed goes (east wall)", room: "Bedroom", x: 20.5, z: 30, heading: 90 },
    { id: "washroom", face: "the shower glass", room: "Washroom", x: 27.6, z: 24.4, heading: 290 },
    { id: "utility", face: "the washing machine wall", room: "Utility", x: 31.9, z: 13.2, heading: 0 },
    { id: "garden", face: "the house", room: "Garden / sit-out", x: 10, z: 1.6, heading: 180 },
    { id: "parking", face: "the house", room: "Open space / parking", x: 11.5, z: 38, heading: 0 },
  ],

  build(k) {
    const { M, B, C, S, floor, ceiling, block, plant, H } = k;
    const G = -1.2; // outside ground is lower than the house floor

    // ---------- ground, road, compound ----------
    if (k.siteMode) floor(M.lawn, -2, -2, 36, 44, G - 0.05, 8);
    else floor(M.lawn, -30, -30, 70, 42, G - 0.05, 8);
    floor(M.paver, 0, 0, 34, 40.9, G, 3);
    if (k.siteMode) floor(M.granite, -1, 41, 35, 44, G - 0.02, 10);
    else floor(M.granite, -30, 42, 70, 50, G - 0.02, 10);
    [[0, -0.3, 34, -0.3], [-0.3, 0, -0.3, 40.9], [34.3, 0, 34.3, 40.9]].forEach(([x1, z1, x2, z2]) =>
      B(M.accent, (x1 + x2) / 2, (z1 + z2) / 2, Math.max(0.6, x2 - x1), Math.max(0.6, z2 - z1), G, G + 4.5));

    // ---------- house floors & ceilings ----------
    floor(M.marble, 4.4, 3.4, 30, 35.6, 0.01, 5);
    floor(M.tile, 21.1, 20.4, 29.8, 25.3, 0.03, 2);
    floor(M.tile, 29.8, 5.1, 34, 15.9, 0.03, 2);
    ceiling(4.4, 3.4, 30, 17.7);
    ceiling(11.9, 17.7, 30, 35.6);
    ceiling(29.8, 5.1, 34, 15.9);
    // warm cove light strips in the hall
    B(M.glow, 10.5, 3.9, 11, 0.1, H - 0.6, H - 0.55);
    B(M.glow, 4.9, 10, 0.1, 12, H - 0.6, H - 0.55);

    // ---------- garden, sit-out, green belt, pet area (top of the drawing) ----------
    floor(M.grass, 0, 0, 15.6, 3.0, G + 0.3, 3);
    B(M.oak, 16.6, 2.6, 2.2, 1.6, G, -0.3); // sit-out deck (+LVL)
    B(M.stone, 23.3, 0.7, 10.6, 1.4, G, G + 1.2); floor(M.grass, 18.1, 0.1, 28.5, 1.3, G + 1.21, 2);
    plant(19.2, 0.7, 1.1, G + 1.2); plant(27.6, 0.7, 1.1, G + 1.2);
    for (let i = 0; i < 10; i++) B(M.walnut, 19.6 + i * 1.0, 2.3, 0.45, 1.2, G, G + 8); // timber fins
    B(M.tile, 30.1, 1.5, 2.9, 3, G, G + 0.15); C(M.steel, 29.0, 0.3, 0.08, G, G + 3); // pet bathing + tap
    B(M.lacquer, 32.8, 2.4, 2.4, 4.8, G, G + 4); B(M.teak, 32.8, 2.4, 2.6, 5, G + 4, G + 4.3); // dogs room
    B(M.oak, 32.6, 4.2, 1.6, 1.2, G, G + 1.4); // dog house

    // ---------- west side: storage with shade, lift, bike park ----------
    B(M.black, 2.2, 8, 4.6, 8.8, G + 8.2, G + 8.4); // shade canopy
    for (let i = 0; i < 3; i++) B(M.oak, 0.8, 5 + i * 2.8, 1.2, 2.4, G, G + 6);
    B(M.accent, 2.3, 15.9, 3.4, 4.7, G, H + 2); B(M.steel, 4.05, 15.9, 0.1, 3, G, 7); // lift place
    B(M.black, 2.2, 22.3, 4.6, 8.2, G + 8.2, G + 8.4); // bike shade
    [20, 23].forEach((z) => { C(M.black, 1.2, z - 1.1, 0.9, G, G + 0.1); C(M.black, 1.2, z + 1.1, 0.9, G, G + 0.1); B(M.steel, 1.2, z, 0.3, 2.2, G + 1.2, G + 1.5); });

    // ---------- front: shoe rack, planters, floating steps, parking ----------
    B(M.walnut, 6.5, 27.4, 3.8, 0.8, G, G + 2.6);
    B(M.stone, 9.6, 27.8, 2.3, 1.6, G, G + 1.6); plant(9.6, 27.8, 0.8, G + 1.6);
    B(M.stone, 15.9, 28.3, 0.6, 2.6, G, G + 1.6);
    [[-0.4, 27.0, 28.0], [-0.8, 28.0, 29.0]].forEach(([y, z0, z1]) => B(M.oak, 13.4, (z0 + z1) / 2, 4.4, z1 - z0, y - 0.25, y));
    B(M.oak, 13.4, 29.4, 4.4, 0.9, G + 0.15, G + 0.4);
    // car park with a car
    B(M.stone, 7, 35.4, 7, 12, G, G + 0.05);
    B(M.car, 7, 35.5, 5.8, 14, G + 1, G + 3.4); B(M.glass, 7, 35.2, 5.2, 7, G + 3.4, G + 5); B(M.car, 7, 35.2, 5.4, 6.6, G + 4.9, G + 5.2);
    [[4.2, 31], [9.8, 31], [4.2, 40], [9.8, 40]].forEach(([x, z]) => B(M.black, x, z, 0.8, 2.2, G, G + 2.1));
    block(4, 28.5, 10, 42.5);
    // green belt + temple tree (bottom)
    B(M.stone, 24, 39.9, 13.9, 2, G, G + 1.3); floor(M.grass, 17.2, 39.0, 30.8, 40.8, G + 1.31, 2);
    plant(18.5, 39.9, 1.1, G + 1.3); plant(29, 39.9, 1.1, G + 1.3);
    B(M.stone, 32.4, 39.1, 3, 2.6, G, G + 1.3); C(M.walnut, 32.4, 39.1, 0.35, G + 1.3, G + 9);
    [[0, 0], [1.6, 0.6], [-1.4, 0.8], [0.6, -1.4], [-0.8, -1.0]].forEach(([dx, dz], i) => S(i % 2 ? M.leaf : M.white, 32.4 + dx, G + 10 + (i % 3) * 0.6, 39.1 + dz, 1.8));
    C(M.steel, 16.6, 40.4, 0.1, G, G + 2.5); // tap point

    // ---------- hall (kept light so the walkway stays open) ----------
    B(M.walnut, 5.0, 8.7, 0.9, 9, 0, 1.6); B(M.walnut, 4.8, 8.7, 0.2, 9, 1.6, 8.5); B(M.black, 4.95, 8.7, 0.1, 5, 3.4, 6.2); // TV unit + panel
    B(M.rug, 12, 9.4, 5, 6, 0.02, 0.04);
    B(M.sofa, 11.5, 5.5, 3.8, 1.9, 0, 1.3); B(M.sofa, 11.5, 4.75, 3.8, 0.5, 1.3, 2.5); // sofa (back to the French doors)
    B(M.sofa, 15.0, 9.5, 1.9, 4.2, 0, 1.3); B(M.sofa, 15.75, 9.5, 0.5, 4.2, 1.3, 2.5); // second sofa (back to the bi-fold)
    C(M.walnut, 14.4, 5.4, 0.7, 0, 1.6); // side table
    B(M.glass, 11.6, 10.2, 1.8, 2.8, 1.25, 1.32); B(M.brass, 11.6, 10.2, 1.4, 2.4, 0, 1.25); // centre table
    block(9.6, 4.5, 13.4, 6.45); block(14.05, 7.4, 16.0, 11.6); block(4.4, 4.2, 5.45, 13.2); block(13.7, 4.7, 15.1, 6.1); block(10.9, 8.8, 12.3, 11.6);
    // designer columns
    B(M.accent, 16.9, 13.5, 1.4, 1.0, 0, H); B(M.accent, 16.9, 20.4, 1.2, 1.0, 0, H);
    block(16.2, 13.0, 17.6, 14.0); block(16.3, 19.9, 17.3, 20.9);

    // cut-out courtyard (no ceiling) with a planter and palm
    floor(M.stone, 4.6, 17.8, 11.8, 26.9, 0.02, 2);
    B(M.stone, 5.4, 22.3, 1.2, 9, 0, 1.2); floor(M.grass, 4.85, 17.9, 5.95, 26.8, 1.21, 2);
    plant(5.4, 19.2, 1.4, 1.2); plant(5.4, 24.5, 1.0, 1.2);
    plant(9, 24.5, 1.4, 0.02);

    // ---------- floating staircase + handwash under it ----------
    for (let i = 0; i < 12; i++) B(M.oak, 28.6 - i * 0.95, 15.3, 0.95, 3.2, 0.62 * (i + 1) - 0.3, 0.62 * (i + 1));
    B(M.oak, 18.3, 15.3, 1.4, 3.2, 7.4, 7.7); B(M.glass, 23.5, 13.75, 11.5, 0.06, 0.6, 10);
    block(17.6, 13.6, 29.8, 17.0);
    B(M.lacquer, 23.8, 17.9, 3.4, 1.4, 0, 2.7); B(M.white, 23.8, 17.9, 1.6, 0.9, 2.7, 3.0); B(M.glass, 23.8, 17.25, 2.6, 0.05, 3.6, 6.2); // handwash
    block(22.0, 17.1, 25.6, 18.6);
    B(M.lacquer, 20.35, 21.25, 1.5, 1.4, 0, 8); block(19.6, 20.5, 21.1, 22.0); // cupboard

    // ---------- bedroom / work space ----------
    B(M.walnut, 23.4, 4.6, 5, 2, 2.4, 2.55); B(M.walnut, 21.1, 4.6, 0.2, 1.8, 0, 2.4); B(M.walnut, 25.7, 4.6, 0.2, 1.8, 0, 2.4); // desk
    B(M.black, 23.4, 6.3, 1.6, 1.6, 0, 1.5); B(M.black, 23.4, 7.0, 1.6, 0.2, 1.5, 3.2); // chair
    // work space only (no bed): open walnut bookshelf on the east wall, clear path to the utility door
    B(M.walnut, 29.2, 7.2, 1.0, 4.4, 0, 0.3); B(M.walnut, 29.2, 7.2, 1.0, 4.4, 7.4, 7.6);
    [5.1, 9.3].forEach((z) => B(M.walnut, 29.2, z, 1.0, 0.15, 0, 7.6));
    [1.8, 3.6, 5.4].forEach((y) => B(M.walnut, 29.2, 7.2, 1.0, 4.2, y, y + 0.12));
    // books: rows of slim spines in mixed colours, a few gaps and decor pieces
    const spines = [M.black, M.lacquer, M.sage, M.teak, M.white, M.accent, M.walnut, M.stone];
    [[0.3, 5.3, 8.6], [1.92, 5.3, 7.4], [3.72, 6.3, 9.1], [5.52, 5.3, 8.0]].forEach(([y, z0, z1], row) => {
      let z = z0, i = row * 3;
      while (z < z1) {
        const w = 0.1 + ((i * 7) % 5) * 0.02, h = 0.75 + ((i * 11) % 6) * 0.07;
        B(spines[i % spines.length], 29.15, z + w / 2, 0.7, w, y, y + h);
        z += w + 0.01; i++;
      }
    });
    C(M.brass, 29.15, 8.3, 0.2, 1.92, 2.6); S(M.white, 29.15, 4.1, 5.8, 0.28); C(M.sage, 29.15, 9.4 - 0.6, 0.18, 0.3, 0.9);
    block(20.8, 3.6, 26, 5.6); block(28.6, 4.9, 29.8, 9.5);

    // ---------- utility ----------
    B(M.white, 31.1, 6.9, 2.2, 2.2, 0, 2.9); B(M.black, 31.1, 5.85, 1.2, 0.1, 0.9, 2.1);
    B(M.sage, 33.1, 11, 1.6, 5.5, 0, 2.8); B(M.granite, 33.1, 11, 1.7, 5.6, 2.8, 2.95); B(M.steel, 33.1, 12.2, 1.2, 1.4, 2.95, 3.0);
    block(29.9, 5.2, 32.3, 8.1); block(32.2, 8.2, 34, 13.8);

    // ---------- washroom ----------
    B(M.tile, 25.45, 20.65, 8.6, 0.06, 0, 7.5); B(M.tile, 21.35, 22.85, 0.06, 4.4, 0, 7.5); B(M.tile, 29.55, 22.85, 0.06, 4.4, 0, 7.5);
    B(M.tile, 22.6, 25.05, 3.0, 0.06, 0, 7.5); B(M.tile, 28.4, 25.05, 2.7, 0.06, 0, 7.5);
    C(M.steel, 22.8, 21.6, 0.35, 7.0, 7.05); C(M.steel, 21.4, 21.6, 0.05, 4, 7); // rain shower
    B(M.white, 26.2, 20.9, 2, 1.4, 2.4, 2.9); B(M.glass, 26.2, 20.62, 2.2, 0.05, 3.6, 6); // basin + mirror
    B(M.white, 28.9, 23.4, 1.5, 1.4, 0, 1.4); B(M.white, 29.35, 23.4, 0.5, 1.2, 1.4, 2.7); // WC
    block(25.1, 20.5, 27.3, 21.6); block(28.1, 22.6, 29.7, 24.2);

    // ---------- bedroom ----------
    B(M.walnut, 26.3, 30.6, 6.6, 5.6, 0, 1.2); B(M.linen, 26.4, 30.6, 6.2, 5.4, 1.2, 2.0); B(M.blue, 25.0, 30.6, 3.4, 5.6, 2.0, 2.12);
    B(M.walnut, 29.45, 30.6, 0.35, 6, 0, 4.4); B(M.linen, 28.7, 29.4, 0.6, 2, 2, 2.9); B(M.linen, 28.7, 31.8, 0.6, 2, 2, 2.9);
    [27.1, 34.1].forEach((z) => { B(M.walnut, 28.9, z, 1.4, 1.4, 0, 1.8); C(M.linen, 28.9, z, 0.5, 2.5, 3.3); C(M.brass, 28.9, z, 0.25, 1.8, 2.5); });
    B(M.lacquer, 17.2, 31, 1.9, 6, 0, 8); // wardrobe on the west wall
    block(22.9, 27.7, 29.7, 33.5); block(16.2, 27.9, 18.2, 34.1);
  },
};
