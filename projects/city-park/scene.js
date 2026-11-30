// papercraft / projects / city-park / scene.js
// A girl cycling through a city park, in the pop-up papercraft language. Built from the skill's laws
// (SKILL.md sections 1-9); harness.js is kept as shipped, only this scene is authored.
//
// ---- PAPER SPEC (section 3) ---------------------------------------------------------------------------
// BRIEF      a young woman riding a bicycle along the park path of a city park, early summer, late
//            afternoon, calm and warm; must-haves: the rider + bike (3D paper model, reads from behind and
//            the side), printed ground flowing past the frame, dense planting, a city edge far away;
//            must-nots: sky, horizon, table, book edge, gloss.
// SUBJECT    the rider and her bicycle; second read: the planted path curving away, third: the fountain
//            plaza and the far city slabs.
// STOCK      cardstock for cards, kraft backs; one quiet fibre; watercolour washes on the page.
// PALETTE    warm late-afternoon park: lawn sage #9fae7e, lead greens #7c9a5a / #5d7f4e / #9aab63,
//            path warm grey #c2bda9, plaza stone #ddcfae + brick #c0856a, accents rose #d9738a and
//            marigold #e8b53f on cream #f2e6c8, ink #33261a, shadow tint amber-brown, haze warm.
// LIGHT      key warm #ffd9a8, azimuth -55 deg (from the left), elevation 42 deg, fill 0.34, shadow tint
//            #6b4a2e (warm amber on the lawn, warmer on the brick); no night lights (practical lamps idle).
// LENS       fov 26, pitch 46, sharp band ~40% of the frame, max blur 14 px at 1080p, big blurred pieces
//            overlapping the bottom edge.
// FORMAT     16:9 authored; 9:16 / 1:1 reframed by the harness (?size=).
// GROUND     printed lawn with torn flower beds and soil discs under the trees, an asphalt path with a worn
//            centre and grit, a paved plaza with a printed fountain basin.
// LAYOUT     the path is the leading line (bottom right -> top left, bending four times); the plaza and
//            fountain sit left of it at mid depth; benches, lamps and bins along both sides; tall city
//            slabs cut by the top edge at the far side; the rider off-centre on the path.
// MOTION     hinges rise and settle; the rider's wheels and pedals turn with the distance ridden; hedges
//            and crowns sway a little; petals fall; sparrows cross; butterflies at the beds.
// LIFE       falling petals, sparrows, butterflies, pigeons that peck, a squirrel that bolts, cloud shadows.
// TYPES      slotted crosses (trees, fountain), layered cards (hedges, beds, city slabs), drawn cards
//            (bench, lamp, bin, rack, sign), a box fold (the kiosk), a printed page (ground, water).
// SOUND      harness flaps only.
// BANNED     gallery/example hexes as they are, grey shadows, sticker halos, horizon, glow fog, gears.
// QA         overview / midrise / key / a walk frame / 9:16, measured with scripts/measure.py.
// --------------------------------------------------------------------------------------------------------
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, layeredCard, clusterLayout, boxFold } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness } from './harness.js';

// ---- 1. palette: this park's own (derived for a warm late afternoon in early summer) -------------------
const C = {
  ground: '#cfc8ae', wash: '#75904f', washWarm: '#9aa871', soil: '#8d6a46',
  path: '#c2bda9', pathPale: '#d6d2be', plaza: '#ddcfae', brick: '#c0856a', brickDeep: '#a06b52',
  water: '#7aa9a1', waterDeep: '#547f7a', foam: '#efe6cd',
  leafA: '#7c9a5a', leafB: '#5d7f4e', leafC: '#9aab63', hedge: '#4f6f45', hedgeLight: '#7f9a5e',
  trunk: '#8a6a4a', bark: '#6d5138',
  rose: '#d9738a', marigold: '#e8b53f', cream: '#f2e6c8', lilac: '#9a86b0',
  iron: '#4a5450', wood: '#a8703f', stone: '#c2b7a2', ink: '#33261a',
  cityA: '#c9b9a6', cityB: '#b98f7a', cityC: '#a8b3ae', window: '#f2c66a',
  jacket: '#e07a6a', denim: '#40596b', skin: '#f0d3ae', hair: '#3a2a20', hat: '#efe2c8', hatBand: '#d0566a',
  bike: '#4b7f86', bikeDark: '#37646b', tyre: '#3d3a36', basket: '#b98a52', leather: '#7a5236',
};

// phones and small screens: fewer pieces, fewer particles, cheaper fill (the framing is the same)
const LITE = /[?&]lite=1/.test(location.search) || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || Math.min(innerWidth, innerHeight) < 620 || innerWidth / innerHeight < 0.62;
const FILL = LITE ? 1.12 : 1;          // every fill grid step is multiplied by this
const LIFEK = LITE ? 0.5 : 1;         // particle counts

// The path: the park's own leading line. It bends four times in view (two sines), so it never reads as a
// ruler-straight road, and the plaza+fill are laid out relative to it.
const pathX = (z) => 6.5 + z * 0.62 + Math.sin(z * 0.145 + 1.3) * 2.8 + Math.sin(z * 0.225 + 0.2) * 3.1;
const pathDist = (x, z) => { let d = 1e9; for (let s = -5; s <= 5; s += 0.25) d = Math.min(d, Math.hypot(x - pathX(z + s), s)); return d; };
// the plaza: a paved terrace left of the path, with the fountain at its centre
const PLAZA = { x: pathX(-10.5) - 8.6, z: -10.5, r: 5.6 };
const inPlaza = (x, z, k = 1) => Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r * k;
const plazaPts = (k) => Array.from({ length: 44 }, (_, i) => { const a = i / 44 * Math.PI * 2, w = 1 + 0.045 * Math.sin(a * 4 + 1) + 0.03 * Math.sin(a * 7); return [PLAZA.x + Math.cos(a) * PLAZA.r * k * w, PLAZA.z + Math.sin(a) * PLAZA.r * k * w]; });
const HERO_AT = [pathX(4.5), 4.5];

const H = createHarness({
  ground: C.ground,
  view: { pitch: 46, dist: 62, target: [2, 1.7, -8], closer: LITE ? 1.42 : 1.4 },
  bounds: { x0: -64, x1: 64, z0: -60, z1: 34 },
  play: false,          // no walking: she stands on the path, the visitor only turns the view
  heroHeight: 3.4,
  walkArea: { x0: -16, x1: 21, z0: -22, z1: 9 },
  camBox: { x0: -1, x1: 5, z0: -9, z1: -4 },
  subject: HERO_AT,
  focus: [HERO_AT[0] - 2.5, 4.2, HERO_AT[1] - 8],
});
const { walk, flags } = H;
const PLACED = [];                                   // (x, z, height) of every card placed with world coords
const popupAt = (pts, paint, o = {}) => { const h = popup(pts, paint, o); if (!o.node || o.x != null) PLACED.push([o.x ?? 0, o.z ?? 0, o.height ?? 0]); return h; };
let RES = 1;
const popup = (pts, paint, o = {}) => {
  const h = H.popup(pts, paint, { res: RES, ...o });
  if (o.node || o.x != null || o.z != null) PLACED.push([o.x ?? 0, o.z ?? 0, o.height ?? 0, o.cross ? 'cross' : 'card']);
  return h;
};

// ---- 2. the printed page: lawn, beds, soil discs, the path, the plaza, the printed water ------------------
const BEDS = [[-13, -3, 7.5, 4.2, 0.22], [-15, -15.5, 6.4, 3.8, -0.3], [17.5, -6, 6.8, 4.4, -0.2], [14, -17, 5.6, 3.4, 0.35]];
const inBed = (x, z) => BEDS.some(([bx, bz, bw, bd, ba]) => Math.abs((x - bx) * Math.cos(ba) + (z - bz) * Math.sin(ba)) < bw / 2 + 0.6 && Math.abs(-(x - bx) * Math.sin(ba) + (z - bz) * Math.cos(ba)) < bd / 2 + 0.6);
H.printGround(({ g, W, ppu, X, Z, rnd, washes, torn, band, ribbon, drifts }) => {
  washes([C.wash, C.wash, C.washWarm, C.washWarm, C.wash]);
  // torn flower beds: a fibrous pale fringe, then the bed, then clumps of flowers counted in drifts
  for (const [bx, bz, bw, bd, ba] of BEDS) {
    const ca = Math.cos(ba), sa = Math.sin(ba), corner = ([u, v]) => [bx + u * ca - v * sa, bz + u * sa + v * ca];
    torn([[-bw / 2, -bd / 2], [bw / 2, -bd / 2], [bw / 2, bd / 2], [-bw / 2, bd / 2]].map(corner), P2.rgba(C.soil, 0.55));
    for (let k = 0; k < 70; k++) {
      const x = bx + (rnd() - 0.5) * bw, z = bz + (rnd() - 0.5) * bd, c = [C.rose, C.marigold, C.cream, C.lilac][Math.floor(rnd() * 4)];
      g.fillStyle = P2.rgba(c, 0.8); g.beginPath(); g.arc(X(x), Z(z), (0.06 + rnd() * 0.07) * ppu, 0, 7); g.fill();
    }
  }
  // the asphalt path: a torn pale kerb, the asphalt, a worn centre, kerb grit
  torn(band(pathX, (z) => 2.35 + Math.sin(z * 0.5) * 0.1), C.pathPale);
  torn(band(pathX, (z) => 1.62 + Math.sin(z * 0.42 + 1) * 0.1), C.path, 'rgba(250,246,232,0.3)');
  ribbon(pathX, 0.86, P2.rgba('#f3efdd', 0.4), undefined, undefined, 0.22);
  for (const sd of [-1, 1]) ribbon((z) => pathX(z) + sd * (1.79 + Math.sin(z * 0.5) * 0.09), 0.3, P2.rgba(P2.shade(C.path, -0.16), 0.3), undefined, undefined, 0.12);
  for (let k = 0, n = Math.round(24 * (H.bounds.z1 - H.bounds.z0)); k < n; k++) {   // aggregate grit in the asphalt
    const z = H.bounds.z0 + rnd() * (H.bounds.z1 - H.bounds.z0), x = pathX(z) + (rnd() - 0.5) * 3.7, r = (0.04 + rnd() * 0.05) * ppu;
    g.fillStyle = rnd() < 0.55 ? P2.rgba(P2.shade(C.path, -0.35), 0.5) : P2.rgba(C.cream, 0.55);
    g.beginPath(); g.ellipse(X(x), Z(z), r * 1.3, r, rnd() * 3, 0, 7); g.fill();
  }
  // the plaza: a fibrous edge, stone paving with a radiating bond, a brick ring round the basin
  torn(plazaPts(1.06), P2.rgba(C.pathPale, 0.9));
  torn(plazaPts(1.0), C.plaza, 'rgba(252,248,236,0.28)');
  g.save(); g.beginPath(); plazaPts(0.97).forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.closePath(); g.clip();
  g.strokeStyle = P2.rgba(P2.shade(C.plaza, -0.22), 0.4); g.lineWidth = 0.07 * ppu;
  for (let r = 1.2; r < PLAZA.r; r += 0.78) { g.beginPath(); g.arc(X(PLAZA.x), Z(PLAZA.z), r * ppu, 0, 7); g.stroke(); }
  for (let a = 0; a < 6.283; a += 0.42) { g.beginPath(); g.moveTo(X(PLAZA.x + Math.cos(a) * 1.1), Z(PLAZA.z + Math.sin(a) * 1.1)); g.lineTo(X(PLAZA.x + Math.cos(a) * PLAZA.r), Z(PLAZA.z + Math.sin(a) * PLAZA.r)); g.stroke(); }
  g.restore();
  // the fountain basin, printed into the page: brick ring, pale coping, the water and its ripples
  const basin = (k) => plazaPts(0).map((_, i) => { const a = i / 44 * Math.PI * 2; return [PLAZA.x + Math.cos(a) * 3.3 * k, PLAZA.z + Math.sin(a) * 3.3 * k]; });
  torn(basin(1.12), C.brick);
  torn(basin(1.0), C.foam);
  torn(basin(0.86), C.water, 'rgba(250,246,232,0.25)');
  torn(basin(0.6), P2.rgba(C.waterDeep, 0.45), 'rgba(0,0,0,0)');
  for (let k = 0; k < 46; k++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 0.8, x = PLAZA.x + Math.cos(a) * 3.3 * r, z = PLAZA.z + Math.sin(a) * 3.3 * r, l = (0.4 + rnd() * 0.8) * ppu;
    g.strokeStyle = P2.rgba(C.foam, 0.75); g.lineWidth = 0.09 * ppu; g.beginPath(); g.moveTo(X(x) - l / 2, Z(z)); g.quadraticCurveTo(X(x), Z(z) - 0.1 * ppu, X(x) + l / 2, Z(z)); g.stroke(); }
  // the lawn's own printed texture: mowing bands and a dense tick/dot field, so the open ground still reads as
  // printed card and not as bare paper (measure.py barePct)
  for (let k = 0; k < 26; k++) { g.fillStyle = P2.rgba(k % 2 ? '#6f8a4e' : '#9cae72', 0.05); g.fillRect(0, Z(H.bounds.z0 + k * 4), W, 4 * ppu); }
  for (let k = 0; k < 5200; k++) {
    const x = H.bounds.x0 + rnd() * (H.bounds.x1 - H.bounds.x0), z = H.bounds.z0 + rnd() * (H.bounds.z1 - H.bounds.z0);
    if (pathDist(x, z) < 2.35 || inPlaza(x, z, 1.05) || inBed(x, z)) continue;
    const px = X(x), pz = Z(z), dark = rnd() < 0.55;
    g.strokeStyle = P2.rgba(dark ? '#63794a' : '#a9b87c', 0.5); g.lineWidth = 1.3;
    g.beginPath(); g.moveTo(px, pz); g.lineTo(px + (rnd() - 0.5) * 2.5, pz - 3 - rnd() * 4); g.stroke();
    if (k % 17 === 0) { g.fillStyle = P2.rgba(rnd() < 0.5 ? C.cream : C.marigold, 0.4); g.beginPath(); g.arc(px, pz, 1.5, 0, 7); g.fill(); }
  }
  // grass ticks, fallen petals and path leaves gathered in drifts (never an even sprinkle)
  drifts((x, y) => {
    if (rnd() < 0.7) { g.strokeStyle = P2.rgba(rnd() < 0.5 ? '#6f7f4c' : '#93a05e', 0.7); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 3, y - 5 - rnd() * 5); g.stroke(); }
    else { g.fillStyle = P2.rgba(rnd() < 0.6 ? C.cream : C.rose, 0.6); g.beginPath(); g.ellipse(x, y, 2.4, 1.4, rnd() * 3, 0, 7); g.fill(); }
  });
});

// ---- 3. the pieces: this park's silhouettes and layered prints -------------------------------------------
let rnd = P2.rng(7);
const between = (a, b) => a + rnd() * (b - a);
const D = P2.draw2, S = P2.shade, M = P2.mix;

// a plane tree: trunk flaring at the foot, a lumpy crown of 6-9 lobes, no spikes
function treePts(w, h, n, depth) {
  const tw = w * (0.12 + rnd() * 0.03), trunkTop = h * 0.34, R = w / 2 * 0.95, cy = h * 0.63, pts = [];
  pts.push([-tw * 0.75, 0], [-tw * 0.5, h * 0.07], [-tw * 0.44, trunkTop * 0.72], [-tw * 0.5, trunkTop]);
  for (let i = 0; i <= n; i++) {
    const a = Math.PI * 1.14 - (i / n) * Math.PI * 1.28;
    const r = R * (1 + depth * Math.sin(a * 5 + 1.1) + depth * 0.6 * Math.sin(a * 9 + 0.4));
    pts.push([Math.cos(a) * r, cy + Math.sin(a) * r * 0.92]);
  }
  pts.push([tw * 0.5, trunkTop], [tw * 0.44, trunkTop * 0.7], [tw * 0.5, h * 0.07], [tw * 0.78, 0]);
  return P2.roughen(pts, rnd);
}
const paintTree = (col, trunk) => (P) => {
  const { box } = P, cx = box.x0 + box.w / 2, tw = box.w * 0.13, trunkTop = box.y0 + box.h * 0.34;
  P.gradient(S(col, 0.05), S(col, -0.14), 0.55); P.felt(0.55);
  P.parts((g, ink) => {
    // three canopy masses, back to front, each a shade lighter: the layered-paper read
    g.fillStyle = ink(S(col, -0.2)); D.ell(g, cx - box.w * 0.1, box.y0 + box.h * 0.66, box.w * 0.42, box.h * 0.24);
    g.fillStyle = ink(S(col, -0.04)); D.ell(g, cx + box.w * 0.12, box.y0 + box.h * 0.7, box.w * 0.36, box.h * 0.22);
    g.fillStyle = ink(S(col, 0.14)); D.ell(g, cx - box.w * 0.02, box.y0 + box.h * 0.78, box.w * 0.3, box.h * 0.16);
    // leaf clumps: big, countable, ~15-25 per crown, each a contrasting dab
    for (let k = 0; k < 22; k++) {
      const a = k / 22 * 6.283, r = 0.34 + 0.1 * Math.sin(k * 2.7), lx = cx + Math.cos(a) * box.w * r, ly = box.y0 + box.h * (0.62 + Math.sin(a) * 0.2);
      g.fillStyle = ink(k % 3 === 0 ? S(col, 0.26) : S(col, -0.12), 'print');
      D.ell(g, lx, ly, box.w * 0.075, box.h * 0.05);
    }
    // the trunk, printed over the lower crown with a flare and two bark lines
    g.fillStyle = ink(trunk); D.poly(g, [[cx - tw * 0.75, box.y0], [cx + tw * 0.75, box.y0], [cx + tw * 0.45, trunkTop], [cx - tw * 0.45, trunkTop]]);
    g.fillStyle = ink(S(trunk, -0.3), 'print'); D.rect(g, cx - tw * 0.1, box.y0, tw * 0.18, trunkTop * 0.9, 0.02);
    g.fillStyle = ink(S(trunk, 0.25), 'print'); D.rect(g, cx + tw * 0.2, box.y0 + trunkTop * 0.2, tw * 0.1, trunkTop * 0.55, 0.02);
  });
  P.marks('dot', { color: S(col, 0.35), alpha: 0.28, size: 0.045, density: 0.5, region: { x0: box.x0, x1: box.x1, y0: box.y0 + box.h * 0.45, y1: box.y1 } });
  P.innerShade(S(col, -0.55), { alpha: 0.34, blurPx: 10 });
};
// a clipped hedge: two stacked mounds, darker body + lighter top with printed leaf dabs
const paintHedge = (P) => {
  const { box } = P;
  P.gradient(S(C.hedge, 0.06), S(C.hedge, -0.16), 0.5); P.felt(0.5);
  P.parts((g, ink) => {
    g.fillStyle = ink(C.hedge); D.rect(g, box.x0, box.y0, box.w, box.h, 0.06);
    g.fillStyle = ink(S(C.hedge, 0.12)); D.ell(g, box.x0 + box.w * 0.5, box.y1 - box.h * 0.24, box.w * 0.46, box.h * 0.26);
    g.fillStyle = ink(S(C.hedgeLight, 0.06), 'print');
    for (let k = 0; k < 26; k++) D.ell(g, box.x0 + box.w * (0.06 + 0.88 * rnd()), box.y0 + box.h * (0.2 + 0.7 * rnd()), box.w * 0.05, box.h * 0.07);
  });
  P.innerShade(S(C.hedge, -0.5), { alpha: 0.4, blurPx: 7 });
};
// a flower bed piece: low mound, three value steps, big countable blossoms in two contrasting inks
const paintBed = (base) => (P) => {
  const { box } = P;
  P.gradient(S(base, 0.06), S(base, -0.18), 0.5); P.felt(0.4);
  P.parts((g, ink) => {
    g.fillStyle = ink(S(base, -0.24)); D.ell(g, box.x0 + box.w * 0.5, box.y0 + box.h * 0.42, box.w * 0.5, box.h * 0.4);
    g.fillStyle = ink(base); D.ell(g, box.x0 + box.w * 0.46, box.y0 + box.h * 0.52, box.w * 0.44, box.h * 0.34);
    for (let k = 0; k < 16; k++) {
      const c = [C.rose, C.marigold, C.cream, C.lilac][k % 4];
      g.fillStyle = ink(c, 'print');
      for (let q = 0; q < 5; q++) { const t = q / 5 * 6.283 + k; D.ell(g, box.x0 + box.w * (0.1 + 0.8 * rnd()), box.y0 + box.h * (0.35 + 0.55 * rnd()), box.w * 0.026, box.w * 0.026); }
    }
  });
  P.innerShade(S(base, -0.6), { alpha: 0.35, blurPx: 8 });
};
// a park bench: cast-iron ends and painted slats, drawn as one frontal card with a layered print
const benchPiece = () => P2.drawnPiece((gg, ink) => {
  gg.fillStyle = ink(C.iron); D.rect(gg, -0.92, 0, 0.16, 0.62, 0.04); D.rect(gg, 0.76, 0, 0.16, 0.62, 0.04);
  D.rect(gg, -0.92, 0.52, 1.84, 0.1, 0.03); D.rect(gg, -0.86, 0.94, 1.72, 0.09, 0.03);
  gg.fillStyle = ink(C.wood); D.rect(gg, -1.0, 0.62, 2.0, 0.34, 0.05);
  gg.fillStyle = ink(S(C.wood, -0.22), 'print'); D.rect(gg, -1.0, 0.72, 2.0, 0.04); D.rect(gg, -1.0, 0.86, 2.0, 0.04);
  gg.fillStyle = ink(S(C.wood, 0.16), 'print'); for (let k = 0; k < 5; k++) D.rect(gg, -0.86 + k * 0.42, 0.99, 0.3, 0.035, 0.02);
}, { w: 2.1, h: 1.06, name: 'bench' });
// a lamp post: iron stem, a printed lamp head that glows at dusk, a stone foot
const lampPiece = () => P2.drawnPiece((gg, ink) => {
  gg.fillStyle = ink(S(C.stone, -0.05)); D.rect(gg, -0.16, 0, 0.32, 0.22, 0.05);
  gg.fillStyle = ink(C.iron); D.rect(gg, -0.055, 0.2, 0.11, 2.2, 0.03); D.rect(gg, -0.2, 2.36, 0.4, 0.08, 0.03);
  D.poly(gg, [[-0.26, 2.44], [0, 2.76], [0.26, 2.44]]); D.rect(gg, -0.17, 2.5, 0.34, 0.16, 0.03);
  gg.fillStyle = ink('#ffd27a'); D.rect(gg, -0.13, 2.42, 0.26, 0.09);
}, { w: 0.6, h: 2.8, name: 'lamp' });
// a park bin: cream drum with a dark band and a swing lid
const binPiece = () => P2.drawnPiece((gg, ink) => {
  gg.fillStyle = ink(C.cream); D.rect(gg, -0.3, 0, 0.6, 0.86, 0.1);
  gg.fillStyle = ink(S(C.iron, 0.05)); D.rect(gg, -0.33, 0.72, 0.66, 0.16, 0.06);
  gg.fillStyle = ink(C.brick); D.rect(gg, -0.3, 0.44, 0.6, 0.1);
  gg.fillStyle = ink(S(C.cream, -0.3), 'print'); D.rect(gg, -0.22, 0.1, 0.44, 0.02); D.rect(gg, -0.22, 0.2, 0.44, 0.02);
}, { w: 0.66, h: 0.9, name: 'bin' });
// a bollard: a short iron post with a pale band (the path edge)
const bollardPiece = () => P2.drawnPiece((gg, ink) => {
  gg.fillStyle = ink(C.iron); D.rect(gg, -0.09, 0, 0.18, 0.72, 0.05); D.ell(gg, 0, 0.76, 0.12, 0.07);
  gg.fillStyle = ink(C.cream, 'print'); D.rect(gg, -0.09, 0.46, 0.18, 0.08);
}, { w: 0.26, h: 0.84, name: 'bollard' });
// a cycle rack: three iron hoops on a rail
const rackPiece = () => P2.drawnPiece((gg, ink) => {
  gg.fillStyle = ink(C.iron); D.rect(gg, -1.1, 0, 2.2, 0.1, 0.03);
  for (const x of [-0.7, 0, 0.7]) { gg.lineWidth = 0.1; gg.strokeStyle = ink(C.iron); gg.beginPath(); gg.arc(x + 0.55, 0.34, 0.26, Math.PI, 0); gg.stroke(); gg.fillStyle = ink(C.iron); D.rect(gg, x + 0.24, 0, 0.1, 0.34); D.rect(gg, x + 0.78, 0, 0.1, 0.34); }
}, { w: 2.3, h: 0.65, name: 'rack' });
// a sign post at the path fork
const signPiece = () => P2.drawnPiece((gg, ink) => {
  gg.fillStyle = ink(C.wood); D.rect(gg, -0.05, 0, 0.1, 1.9, 0.03);
  gg.fillStyle = ink(C.cream); D.poly(gg, [[-0.62, 1.5], [0.62, 1.5], [0.62, 1.92], [-0.62, 1.92]]);
  gg.fillStyle = ink(C.brick, 'print'); D.rect(gg, -0.44, 1.62, 0.62, 0.06); D.rect(gg, -0.44, 1.74, 0.4, 0.05);
}, { w: 1.3, h: 1.95, name: 'sign' });
// the fountain's upright: a stone tier, a bowl and a spout, built as a slotted cross so it reads round
function fountainPts() {
  const base = [[-1.5, 0], [1.5, 0], [1.3, 0.3], [-1.3, 0.3], [-1.15, 0.3], [-1.15, 1.1], [-0.55, 1.1], [-0.55, 1.5],
    [-1.05, 1.5], [-0.95, 1.85], [0.95, 1.85], [1.05, 1.5], [0.55, 1.5], [0.55, 1.1], [1.15, 1.1], [1.15, 0.3], [1.3, 0.3]];
  return P2.roughen(base, rnd);
}
const paintFountain = (P) => {
  const { box } = P;
  P.gradient(S(C.stone, 0.08), S(C.stone, -0.12), 0.6); P.felt(0.45);
  P.parts((g, ink) => {
    g.fillStyle = ink(S(C.stone, -0.14)); D.rect(g, box.x0 + box.w * 0.28, box.y0, box.w * 0.44, box.h * 0.62);
    g.fillStyle = ink(S(C.stone, 0.1)); D.rect(g, box.x0 + box.w * 0.03, box.y0, box.w * 0.94, box.h * 0.1);
    g.fillStyle = ink(C.water, 'print'); D.rect(g, box.x0 + box.w * 0.32, box.y0 + box.h * 0.72, box.w * 0.36, box.h * 0.05);
    g.fillStyle = ink(C.brick); D.rect(g, box.x0 + box.w * 0.02, box.y0, box.w * 0.96, box.h * 0.06);
  });
  P.marks('brick', { color: S(C.stone, -0.4), alpha: 0.4, size: 0.06 });
  P.innerShade(S(C.stone, -0.55), { alpha: 0.4, blurPx: 8 });
};
// a far city slab: three stepped flats, window grids, cut by the top edge of the frame
const paintSlab = (col, glowK) => (P) => {
  const { box } = P;
  P.gradient(S(col, 0.08), S(col, -0.16), 0.65); P.felt(0.4);
  P.parts((g, ink) => {
    g.fillStyle = ink(S(col, -0.1)); D.rect(g, box.x0, box.y0, box.w, box.h);
    g.fillStyle = ink(S(col, 0.08), 'print'); D.rect(g, box.x0, box.y1 - box.h * 0.18, box.w, box.h * 0.18);
  });
  P.draw((g) => {
    const cols = Math.max(2, Math.round(box.w / 1.5)), rows = Math.max(3, Math.round(box.h / 1.6));
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      g.fillStyle = P2.rgba(rnd() < glowK ? C.window : S(col, -0.42), rnd() < glowK ? 0.75 : 0.55);
      g.fillRect((box.x0 + (q + 0.28) / cols * box.w), (box.y0 + (r + 0.3) / rows * box.h), box.w / cols * 0.42, box.h / rows * 0.34);
    }
  });
  P.innerShade(S(col, -0.6), { alpha: 0.3, blurPx: 10 });
};
// a pigeon and a squirrel: the park's small life, drawn cards that the life system then walks about
const pigeonPiece = () => P2.drawnPiece((gg, ink) => {
  gg.fillStyle = ink('#b9b3a6'); D.ell(gg, 0, 0.26, 0.22, 0.17);
  gg.fillStyle = ink('#8e877c', 'print'); D.ell(gg, -0.07, 0.3, 0.12, 0.08);
  gg.fillStyle = ink('#9c968a'); D.ell(gg, 0.16, 0.4, 0.1, 0.09);
  gg.fillStyle = ink('#6a6258', 'print'); D.ell(gg, 0.18, 0.44, 0.017, 0.017);
  gg.fillStyle = ink('#d8a24a'); D.poly(gg, [[0.25, 0.4], [0.33, 0.38], [0.25, 0.35]]);
  gg.fillStyle = ink('#c9714f'); D.rect(gg, -0.02, 0, 0.03, 0.12); D.rect(gg, 0.06, 0, 0.03, 0.12);
}, { w: 0.62, h: 0.5, name: 'pigeon' });
const squirrelPiece = () => P2.drawnPiece((gg, ink) => {
  gg.fillStyle = ink('#8d5a30'); gg.beginPath(); gg.moveTo(-0.14, 0.3); gg.quadraticCurveTo(-0.44, 0.46, -0.3, 0.14); gg.quadraticCurveTo(-0.18, 0.16, -0.14, 0.3); gg.closePath(); gg.fill();
  gg.fillStyle = ink('#b0713f'); D.ell(gg, -0.02, 0.26, 0.16, 0.15);
  gg.fillStyle = ink('#c98a4f'); D.ell(gg, 0.14, 0.4, 0.09, 0.08);
  gg.fillStyle = ink('#6a4a2a', 'print'); D.ell(gg, 0.17, 0.42, 0.016, 0.016);
  gg.fillStyle = ink('#3a2a20'); D.rect(gg, -0.05, 0, 0.03, 0.1); D.rect(gg, 0.06, 0, 0.03, 0.1);
}, { w: 0.82, h: 0.55, name: 'squirrel' });
// drawnPiece() returns the [outline, print] tuple itself: keep its outline, swap the print in
const withPaint = (mk, paint) => [mk()[0], paint];
const K = {
  tree: () => { const h = between(7.4, 9.6), w = h * between(0.72, 0.84); return [treePts(w, h, 30, 0.11), paintTree([C.leafA, C.leafB, C.leafC][Math.floor(rnd() * 3)], C.trunk)]; },
  treeWarm: () => { const h = between(7, 8.6), w = h * 0.8; return [treePts(w, h, 26, 0.13), paintTree(C.leafC, C.bark)]; },
  hedge: () => [P2.shape.mound(rnd, { w: between(4.6, 6.4), h: 1.5, lobes: 9, depth: 0.16 }), paintHedge],
  bed: () => [P2.shape.mound(rnd, { w: between(4.4, 6.2), h: 1.9, lobes: 11, depth: 0.24 }), paintBed(C.hedgeLight)],
  rose: () => [P2.shape.mound(rnd, { w: between(3.4, 4.4), h: 2.2, lobes: 9, depth: 0.26 }), paintBed(C.hedge)],
  bench: () => withPaint(benchPiece, (P) => { P.fill(C.wood); P.innerShade(S(C.wood, -0.55), { alpha: 0.3, blurPx: 6 }); }),
  lamp: () => withPaint(lampPiece, (P) => { P.fill(C.iron); }),
  bin: () => withPaint(binPiece, (P) => { P.fill(C.cream); P.innerShade(S(C.cream, -0.5), { alpha: 0.25, blurPx: 5 }); }),
  bollard: () => withPaint(bollardPiece, (P) => { P.fill(C.iron); }),
  rack: () => withPaint(rackPiece, (P) => { P.fill(C.iron); }),
  sign: () => withPaint(signPiece, (P) => { P.fill(C.cream); P.innerShade(S(C.cream, -0.5), { alpha: 0.25, blurPx: 5 }); }),
  pigeon: () => withPaint(pigeonPiece, (P) => { P.fill('#b9b3a6'); P.innerShade('#4a443c', { alpha: 0.3, blurPx: 4 }); }),
  squirrel: () => withPaint(squirrelPiece, (P) => { P.fill('#b0713f'); P.innerShade('#3a2618', { alpha: 0.3, blurPx: 4 }); }),
};
// keep pieces off the path, the plaza, the beds and each other
const keepOut = [], mark = (x, z, r) => keepOut.push([x, z, r]);
const free = (x, z, m = 0) => pathDist(x, z) > 2.25 + m && !inPlaza(x, z, 1.12 + m * 0.02) && !inBed(x, z) && keepOut.every(([hx, hz, r]) => Math.hypot(x - hx, z - hz) > r + m);
const LIFE = { beds: [], creatures: [], pond: [] };
const BEHAVIOUR = { pigeon: 'peck', squirrel: 'shy' };
const BACK_TO_FRONT = ['hedge', 'bed', 'rose', 'tree', 'bench', 'bin', 'bollard', 'lamp', 'sign', 'pigeon', 'squirrel'];
function group(x, z, kinds, size = 1, ok = free) {
  const rank = (k) => { const i = BACK_TO_FRONT.indexOf(k); return i < 0 ? BACK_TO_FRONT.length : i; };
  kinds = kinds.slice().sort((a, b) => rank(a) - rank(b));
  clusterLayout(x, z, { n: kinds.length, size: size * 5.2, seed: Math.round(x * 13 + z * 7) & 1023 }).forEach((c, i) => {
    if (!ok(c.x, c.z, 0.3)) return;
    const [pts, paint] = K[kinds[i]]();
    const hh = popup(pts, paint, { x: c.x, z: c.z, yaw: c.yaw, scale: c.scale * size, sway: ['hedge', 'bed', 'rose'].includes(kinds[i]) ? 0.5 : 0 });
    if (BEHAVIOUR[kinds[i]]) LIFE.creatures.push([hh, BEHAVIOUR[kinds[i]]]);
    if (kinds[i] === 'bed' || kinds[i] === 'rose') LIFE.beds.push([c.x, c.z]);
  });
}

// ---- 4. the rider: a girl on a bicycle, a paper model that reads from behind and from the side ------------
// Every part is a frontal card with a profile card right behind it (a T), like the shipped figures; limbs hang
// beside the frame so pedalling never sweeps through it, and every card keeps clear of its neighbours'
// thickness, so __papercraft.clips() finds no pair cutting into another. Faces +z; the harness yaws the group.
function riderDoll() {
  const g = new H.THREE.Group(), body = new H.THREE.Group(); g.add(body);
  const PROFILE = -Math.PI / 2, T = 0.05;
  const card = ([pts, paint], seed, { x = 0, y = 0, z = 0, ry = 0, parent = body, back = 'mirror', name = '' } = {}) => {
    const m = makeCard(pts, { paint, paper: H.paper, thickness: T, edgeWidth: 0.04, pxPerUnit: 64, seed, back, folds: [] });
    m.position.set(x, y, z); m.rotation.y = ry; m.name = name; parent.add(m); return m;
  };
  const plain = (c) => (P) => { P.gradient(S(c, 0.08), S(c, -0.1), 0.5); P.felt(); P.innerShade(S(c, -0.5), { alpha: 0.24, blurPx: 8 }); };
  const BODY_X = -0.05, WHEEL_X = 0.06, LEG_X = 0.17;
  // ---- the wheels: one disc each, on their own plane beside the frame, spokes printed ----------------------
  const wheel = (z, name) => {
    const axle = new H.THREE.Group(); axle.position.set(WHEEL_X, 0.6, z); body.add(axle);
    const disc = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(C.tyre); D.ell(gg, 0, 0.6, 0.58, 0.58);
      gg.fillStyle = ink(C.cream); D.ell(gg, 0, 0.6, 0.47, 0.47);
      gg.fillStyle = ink(C.ink, 'print'); D.ell(gg, 0, 0.6, 0.09, 0.09);
      gg.strokeStyle = C.bikeDark; gg.lineWidth = 0.018;
      for (let k = 0; k < 6; k++) { const a = 1.0472 * k + 0.15; gg.beginPath(); gg.moveTo(0, 0.6); gg.lineTo(Math.cos(a) * 0.46, 0.6 + Math.sin(a) * 0.46); gg.stroke(); }
    }, { w: 1.2, h: 1.22, name: `${name} wheel` });
    card(disc, 200 + (z > 0 ? 1 : 0), { y: -0.6, parent: axle, ry: PROFILE, name: `${name} wheel`, back: plain(C.tyre) });
    return axle;
  };
  const rearAxle = wheel(-0.66, 'rear'), frontAxle = wheel(0.66, 'front');
  // ---- the bicycle, one side-view silhouette: tubes, fork, bars, saddle, basket and two mudguards ------------
  const bike = P2.drawnPiece((gg, ink) => {
    const tube = (x0, y0, x1, y1, w, col) => {
      const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2;
      gg.fillStyle = ink(col); D.poly(gg, [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]]);
    };
    // mudguards first (behind the frame's ink): an arc just outside each tyre
    gg.fillStyle = ink(C.bikeDark);
    for (const cz of [-0.66, 0.66]) { gg.beginPath(); gg.arc(cz, 0.6, 0.68, 0.5, 2.64); gg.arc(cz, 0.6, 0.6, 2.64, 0.5, true); gg.closePath(); gg.fill(); }
    tube(-0.66, 0.6, -0.1, 0.36, 0.07, C.bike);        // chainstay
    tube(-0.66, 0.6, -0.4, 1.02, 0.06, C.bike);        // seatstay
    tube(-0.1, 0.36, -0.4, 1.02, 0.08, C.bike);        // seat tube
    tube(-0.1, 0.36, 0.32, 0.98, 0.09, C.bike);        // down tube
    tube(-0.4, 1.02, 0.32, 0.98, 0.07, C.bike);        // top tube
    tube(0.32, 0.98, 0.66, 0.6, 0.07, C.bike);         // fork
    tube(0.32, 0.98, 0.36, 1.3, 0.06, C.bikeDark);     // stem
    tube(0.3, 1.3, 0.66, 1.3, 0.06, C.iron);           // bars
    gg.fillStyle = ink(C.leather); D.rect(gg, 0.56, 1.27, 0.16, 0.09, 0.04);   // grips
    gg.fillStyle = ink(C.leather); D.ell(gg, -0.42, 1.06, 0.2, 0.055);          // saddle
    gg.fillStyle = ink(C.basket); D.rect(gg, 0.46, 1.06, 0.34, 0.26, 0.05);     // front basket
    gg.fillStyle = ink(S(C.basket, -0.3), 'print'); for (let k = 0; k < 3; k++) D.rect(gg, 0.47, 1.1 + k * 0.07, 0.32, 0.02);
    gg.fillStyle = ink(C.rose); D.ell(gg, 0.56, 1.36, 0.06, 0.05); D.ell(gg, 0.7, 1.38, 0.05, 0.045);   // flowers in the basket
    gg.fillStyle = ink(C.leafC); D.ell(gg, 0.63, 1.33, 0.05, 0.03);
    gg.fillStyle = ink(C.iron); D.ell(gg, -0.1, 0.36, 0.06, 0.06);              // crank boss
  }, { w: 3.0, h: 1.7, name: 'bicycle' });
  card(bike, 209, { x: BODY_X, y: 0, ry: PROFILE, name: 'bicycle', back: plain(C.bikeDark) });
  // ---- the rider: frontal cards above the bike (back to the camera when she rides away) --------------------
  const torso = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(C.jacket); D.rect(gg, -0.28, 0, 0.56, 0.8, 0.18);
    gg.fillStyle = ink(C.cream); D.poly(gg, [[-0.18, 0.8], [0.18, 0.8], [0.07, 0.66], [-0.07, 0.66]]);
    gg.fillStyle = ink(S(C.jacket, -0.2), 'print'); D.rect(gg, -0.28, 0.44, 0.56, 0.05);
    gg.fillStyle = ink(C.hatBand, 'print'); D.rect(gg, -0.28, 0.06, 0.56, 0.04);
  }, { w: 0.62, h: 0.82, name: 'torso' });
  const TORSO_Y = 1.3;
  card(torso, 301, { y: TORSO_Y, z: -0.36, name: 'torso', back: plain(S(C.jacket, -0.08)) });
  // the head, on its own plane just in front of the torso, and the hat in front of the face
  const face = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(C.skin); D.ell(gg, 0, 0.3, 0.28, 0.3);
    gg.fillStyle = ink(C.hair, 'print'); D.rect(gg, -0.24, 0.4, 0.48, 0.13, 0.05);
    gg.fillStyle = ink('#2a1608', 'print'); D.ell(gg, -0.09, 0.28, 0.032, 0.04); D.ell(gg, 0.09, 0.28, 0.032, 0.04);
    gg.fillStyle = ink('#c9845a', 'print'); D.ell(gg, -0.15, 0.19, 0.013, 0.013); D.ell(gg, 0.15, 0.19, 0.013, 0.013);
    gg.fillStyle = ink('#8a3a22', 'print'); D.rect(gg, -0.05, 0.13, 0.1, 0.022, 0.01);
  }, { w: 0.62, h: 0.62, name: 'face' });
  card(face, 304, { y: 2.02, z: -0.02, name: 'face', back: plain(C.hair) });
  const hat = (c) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(c); D.ell(gg, 0, 0.16, 0.34, 0.19);
    gg.fillStyle = ink(S(c, -0.12)); D.ell(gg, 0, 0.34, 0.21, 0.13);
    gg.fillStyle = ink(C.hatBand, 'print'); D.rect(gg, -0.23, 0.25, 0.46, 0.045);
  }, { w: 1.0, h: 0.76, name: 'hat' });
  card(hat(C.hat), 306, { y: 2.42, z: 0.08, name: 'hat' });
  // arms: a pair of frontal cards angled forward to the bars, each outside the bike's own plane
  const arm = (i) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(C.jacket); D.poly(gg, [[-0.07, 0.34], [0.07, 0.34], [0.06, 0.62], [-0.06, 0.62]]);
    gg.fillStyle = ink(C.cream); D.rect(gg, -0.07, 0.58, 0.14, 0.05);
    gg.fillStyle = ink(C.skin); D.ell(gg, 0, 0.3, 0.06, 0.055);
  }, { w: 0.18, h: 0.68, name: `arm ${i}` });
  const arms = [-1, 1].map((sgn, i) => {
    const sh = new H.THREE.Group(); sh.position.set(sgn * 0.24, 1.52, 0.34); sh.rotation.x = -0.9; body.add(sh);
    card(arm(i), 330 + i, { y: -0.4, parent: sh, name: `arm ${i}` });
    return sh;
  });
  // legs: side-view cards beside the frame, hanging from the hips to the pedals, pedalling about the hip
  const leg = (i) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(C.denim); D.rect(gg, -0.075, 0.14, 0.15, 0.62, 0.04);
    gg.fillStyle = ink(S(C.denim, -0.22), 'print'); D.rect(gg, -0.075, 0.3, 0.15, 0.03);
    gg.fillStyle = ink('#3a2a20'); D.rect(gg, -0.085, 0, 0.19, 0.16, 0.05);
  }, { w: 0.22, h: 0.8, name: `leg ${i}` });
  const legs = [-1, 1].map((sgn, i) => {
    const hip = new H.THREE.Group(); hip.position.set(sgn * LEG_X, 1.18, -0.08); body.add(hip);
    card(leg(i), 310 + i, { y: -0.82, ry: PROFILE, parent: hip, name: `leg ${i}` });
    return hip;
  });
  // the ride: wheels and pedals turn with the distance ridden, body bobs twice a turn (rotation only)
  g.userData.stride = (walked, gait) => {
    const spin = walked / 0.6;
    rearAxle.rotation.x = -spin; frontAxle.rotation.x = -spin;
    const ph = walked / 0.95 * Math.PI, A = 0.4 * Math.max(0.12, gait);
    legs[0].rotation.x = -A * Math.sin(ph); legs[1].rotation.x = -A * Math.sin(ph + Math.PI);
    body.position.y = Math.abs(Math.sin(ph)) * 0.024 * gait;
  };
  return g;
}

// ---- 5. ?test: the material on the rider and two cards under the final lens ---------------------------------
if (flags.TEST) {
  const doll = riderDoll();
  H.setHero(popup(null, null, { node: doll, height: 2.6, x: 3, z: -5, sway: 0.05, scale: 1.3 }), { stride: doll.userData.stride });
  popup(...K.tree(), { x: -4, z: -10, cross: true, sway: 0.7 });
  popup(...K.bench(), { x: 7, z: -6, yaw: -0.3 });
  popup(...K.lamp(), { x: 0, z: -3, scale: 1.1 });
} else buildWorld();

// ---- 6. a living park (motion.md section 12): petals, sparrows, butterflies, pigeons, a squirrel ------------
if (!flags.TEST) {
  const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 12, wind: [0.86, 0.5] });
  life.fallers({ count: Math.round(46 * LIFEK), cut: 'leaf', colors: [C.rose, C.cream, '#e8c8a0'], size: [0.16, 0.26], land: 10 });
  life.flock({ size: Math.max(2, Math.round(4 * LIFEK)), height: 5.2, colors: ['#f6f1e6', '#e9e2d4'] });
  life.flyers({ count: Math.max(3, Math.round(7 * LIFEK)), colors: ['#fff6e0', C.marigold, C.rose], anchors: LIFE.beds.slice(0, 7), roam: 1.5 });
  life.puffs({ at: [[PLAZA.x, 2.9, PLAZA.z]], perEmitter: 2, life: 3.2, rise: 0.28, size: [0.16, 0.32], colors: ['#f7f2e6', '#e8eef0'] });
  life.cloudShadows({ count: 3 });
  for (const [h, behaviour] of LIFE.creatures) life.critter(h.group, { behaviour, hero: H.hero.group.position, walk: H.walk, roam: 1.1 });
  life.setNight({ night: 1, dusk: 0.5 }[flags.MOOD] ?? 0);
  life.reset(H.target);
  H.onStep((t, dt) => life.update(dt, H.target));
  H.onRestart(() => life.reset(H.target));
}

// ---- 7. the world: the plaza, the city edge, the rider, then the fill ---------------------------------------
function buildWorld() {
  // the fountain: a slotted cross of stone tiers, in the printed basin
  popup(fountainPts(), paintFountain, { x: PLAZA.x, z: PLAZA.z, cross: true, scale: 1.05, solid: 1.4 });
  mark(PLAZA.x, PLAZA.z, 4.2);
  H.spots.fountain = [PLAZA.x, PLAZA.z, 3.3];
  // benches and planters ringing the basin: the plaza is a big flat print, it needs its own furniture
  for (const [a, kind] of [[0.55, 'bench'], [2.15, 'bench'], [3.85, 'bench'], [1.35, 'rose'], [3.1, 'bin'], [5.2, 'rose']]) {
    const bx = PLAZA.x + Math.cos(a) * 4.5, bz = PLAZA.z + Math.sin(a) * 4.5;
    popup(...K[kind](), { x: bx, z: bz, yaw: -a + Math.PI / 2, scale: kind === 'bench' ? 1.02 : 0.9, sway: kind === 'rose' ? 0.4 : 0 });
  }
  // a kiosk beside the plaza: a folded volume (walls + gable roof), open at the front
  {
    const kx = PLAZA.x - 6.8, kz = PLAZA.z + 2.2, kyaw = 0.95;   // beside the plaza, clear of the path (pathDist ~15)
    const node = boxFold({ w: 3.6, d: 3.0, wallH: 2.5, roofH: 1.1, paper: H.paper, seed: 77,
      paints: {
        front: (P) => { P.fill(C.cream); P.parts((g, ink) => { g.fillStyle = ink(C.brick); D.rect(g, P.box.x0, P.box.y0, P.box.w, P.box.h * 0.42); g.fillStyle = ink(C.hatBand, 'print'); for (let k = 0; k < 6; k++) D.rect(g, P.box.x0 + k * P.box.w / 6, P.box.y0 + P.box.h * 0.44, P.box.w / 12, P.box.h * 0.12); }); },
        gable: (P) => { P.fill(S(C.cream, -0.06)); },
        roof: (P) => { P.fill(C.brick); P.marks('stripe', { color: C.cream, alpha: 0.8, size: 0.09, angle: 1.5708 }); },
      }, print: H.cardOpts(kx, kz) });
    node.name = 'kiosk';
    popup(null, null, { node, height: 3.6, x: kx, z: kz, yaw: kyaw, solid: 2.2 });
    mark(kx, kz, 3.6); H.lamp(kx, 2.0, kz + 1.6, 0.8, 8);
  }
  // the city edge: three stepped slabs per block, tall enough to be cut by the top of the frame
  for (const [bx, bz, bw, bh, col] of [[-24, -44, 13, 22, C.cityA], [-6, -47, 16, 26, C.cityB], [13, -45, 12, 20, C.cityC], [30, -42, 15, 24, C.cityA], [-40, -42, 12, 19, C.cityB]]) {
    for (let k = 0; k < 3; k++) {
      popup([[0, 0], [bw * (1 - k * 0.06), 0], [bw * (1 - k * 0.06), bh * (1 - k * 0.05)], [0, bh * (1 - k * 0.05)]],
        paintSlab(S(col, -0.05 + k * 0.06), 0.18), { x: bx + (k - 1) * bw * 0.1, z: bz + k * 1.4, yaw: 0, scale: 1 });
    }
    mark(bx, bz, bw * 0.8);
  }
  // along the path: benches, lamps, bins, bollards, the rack and a sign — placed on both sides, never on it
  const sideAt = (z, off) => [pathX(z) + (z > -2 ? 1 : -1) * off, z];
  for (const [z, off, yaw] of [[2.5, 3.4, -0.2], [-3.5, -3.6, 0.35], [-9, 3.5, -0.15], [-15, -3.8, 0.25], [-20, 3.6, -0.1]]) {
    const [x, zz] = sideAt(z, off);
    if (!free(x, zz, 0.6)) continue;
    popup(...K.bench(), { x, z: zz, yaw: yaw + (z > 0 ? 0 : 0.15), scale: 1.05 });
    mark(x, zz, 2.0);
  }
  for (const [z, off] of [[0, 2.7], [-6, -2.8], [-12, 2.8], [-18, -2.9], [-23, 2.7]]) {
    const [x, zz] = sideAt(z, off);
    if (!free(x, zz, 0.4)) continue;
    popup(...K.lamp(), { x, z: zz, scale: 1.0 });
    mark(x, zz, 1.0); H.lamp(x, 2.9, zz, 0.55, 9);
  }
  for (const [z, off] of [[-1, 3.0], [-10, -3.1], [-19, 3.0]]) { const [x, zz] = sideAt(z, off); if (free(x, zz, 0.2)) { popup(...K.bin(), { x, z: zz, scale: 1.0, yaw: (rnd() - 0.5) * 0.5 }); mark(x, zz, 0.9); } }
  for (const z of [-4, -4.8, -13, -13.8, -22]) { const x = pathX(z) + 2.3; if (free(x, z, 0.1)) { popup(...K.bollard(), { x, z, scale: 1.0 }); mark(x, z, 0.5); } }
  { const x = pathX(6.5) - 2.9, z = 6.5; if (free(x, z, 1.2)) { popup(...K.rack(), { x, z, yaw: 0.2, scale: 1.15 }); mark(x, z, 2.0); } }
  { const x = pathX(-25) + 2.7, z = -25; popup(...K.sign(), { x, z, yaw: -0.35, scale: 1.2 }); mark(x, z, 1.2); }
  // planting by hand around the plaza and the path: the groups the fill will not reach
  group(PLAZA.x - PLAZA.r - 2.2, PLAZA.z + 1.4, ['hedge', 'bed', 'rose', 'bench'], 1.1);
  group(PLAZA.x + PLAZA.r + 1.6, PLAZA.z - 1.8, ['bed', 'rose', 'bin'], 1.0);
  group(PLAZA.x - 1.2, PLAZA.z - PLAZA.r - 2.4, ['hedge', 'rose', 'hedge'], 1.0);
  mark(PLAZA.x - PLAZA.r, PLAZA.z, 3.0); mark(PLAZA.x + PLAZA.r, PLAZA.z, 3.0);
  // planting on the path edge beside the plaza stretch (the kiosk no longer sits on the road, so dress the verge)
  for (const [z, off, kinds, sz] of [[-5, 3.1, ['bench', 'bin', 'bed'], 1.05], [-12, 3.3, ['rose', 'bed', 'bollard'], 0.98], [-8, -3.3, ['hedge', 'bed'], 1.0], [-16, 3.2, ['bench', 'rose'], 1.0]]) {
    const gx = pathX(z) + off, gz = z;
    if (free(gx, gz, 0.8)) { group(gx, gz, kinds, sz); mark(gx, gz, 2.4); }
  }
  // the rider, off-centre on the path
  const doll = riderDoll();
  const hero = popup(null, null, { node: doll, height: 2.6, x: HERO_AT[0], z: HERO_AT[1], sway: 0.05, scale: 1.32 });
  H.setHero(hero, { stride: doll.userData.stride });
  PLACED.pop();   // the rider stands ON the path on purpose: not part of the audit
  // parked bicycles: two more, leaning by the plaza, so cycling reads as the place's habit
  for (const [dx, dz, yaw] of [[-2.5, -1.6, 0.9], [-3.4, -0.9, 0.75]]) {
    const d2 = riderDoll(); d2.userData.stride(0, 0);
    popup(null, null, { node: d2, height: 2.6, x: PLAZA.x + dx, z: PLAZA.z + dz, yaw, scale: 1.22, solid: 0.7 });
  }
  mark(PLAZA.x - 3, PLAZA.z - 1.2, 2.2);

  // the fill: a slow noise decides groves (high), groups (middle) and clearings (low), only where the camera
  // can see — the overview first, then the ring the walking camera can bring in
  rnd = P2.rng(202);
  const cellSeed = (gx, gz, salt) => (Math.imul(Math.round(gx * 10), 73856093) ^ Math.imul(Math.round(gz * 10), 19349663) ^ Math.imul(salt, 83492791)) >>> 0;
  const ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
  const lush = (x, z) => 0.5 + 0.24 * Math.sin(x * 0.13 + ph[0]) * Math.sin(z * 0.15 + ph[1]) + 0.15 * Math.sin(x * 0.22 + z * 0.16 + ph[2]) + 0.1 * Math.sin(x * 0.05 - z * 0.3 + ph[3]);
  const trees = [], placed = [];
  const DRESS = ['hedge', 'hedge', 'bed', 'rose', 'bench', 'bin', 'bollard', 'sign', 'pigeon', 'squirrel'];
  const CAP = { bench: 3, bin: 2, sign: 2, pigeon: 3, squirrel: 1 }, used = {};
  const kindsFor = (n) => { const out = []; n = Math.min(n, [...new Set(DRESS)].filter((k) => (used[k] || 0) < (CAP[k] ?? Infinity)).length); while (out.length < n) { const k = DRESS[Math.floor(rnd() * DRESS.length)]; if (!out.includes(k) && (used[k] || 0) < (CAP[k] ?? Infinity)) { out.push(k); used[k] = (used[k] || 0) + 1; } } return out; };
  const [hx0, hz0] = [hero.group.position.x, hero.group.position.z];
  const corridor = (x, z) => z > hz0 - 1 && z < hz0 + 16 && Math.abs(x - hx0) < 7 + (z - hz0) * 0.35;
  const fillGroups = (see) => { for (let gz = -46; gz <= 14; gz += 2.9 * FILL) for (let gx = -46; gx <= 46; gx += 2.9 * FILL) {
    rnd = P2.rng(cellSeed(gx, gz, 19));
    const x = gx + (rnd() - 0.5) * 2.6, z = gz + (rnd() - 0.5) * 2.6, l = lush(x, z);
    if (!see(x, z, 0.12, 4) || l < 0.24 || placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 3.1)) continue;
    placed.push([x, z]);
    if (l > 0.56 && free(x, z, 1.7) && !corridor(x, z) && trees.every(([tx, tz]) => Math.hypot(x - tx, z - tz) > 5.0)) {
      trees.push([x, z]);
      popup(...(rnd() < 0.28 ? K.treeWarm() : K.tree()), { x, z, cross: true, sway: 0.65 });
    } else if (free(x, z, 1.0)) group(x, z, kindsFor(4 + Math.floor(rnd() * 4)), 1.12);
  } };
  fillGroups(H.inFrame);
  // small fillers between the groups: tufts, roses, bollards, stones — the sharp band stays busy (barePct)
  const fillSmall = (see, z0 = -30, x0 = 40) => { for (let gz = z0; gz <= 12; gz += 1.9 * FILL) for (let gx = -x0; gx <= x0; gx += 1.9 * FILL) {
    rnd = P2.rng(cellSeed(gx, gz, 69));
    const x = gx + (rnd() - 0.5) * 1.6, z = gz + (rnd() - 0.5) * 1.6, l = lush(x, z);
    if (!see(x, z, 0.05, 1) || l < 0.24 || !free(x, z, 0.4) || placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 1.9)) continue;
    placed.push([x, z]);
    const k = ['rose', 'bed', 'bollard', 'rose'][Math.floor(rnd() * 4)];
    popup(...K[k](), { x, z, yaw: (rnd() - 0.5) * 0.7, scale: 0.6 + rnd() * 0.22, sway: k === 'rose' || k === 'bed' ? 0.5 : 0 });
  } };
  fillSmall(H.inFrame);
  // a low meadow band through the middle of the frame: small beds and roses tucked between the groups, so the
  // sharp band never reads as an empty lawn (barePct)
  const meadow = (see) => { for (let gz = -32; gz <= 9; gz += 2.6 * FILL) for (let gx = -26; gx <= 28; gx += 2.6 * FILL) {
    rnd = P2.rng(cellSeed(gx, gz, 131));
    const x = gx + (rnd() - 0.5) * 1.1, z = gz + (rnd() - 0.5) * 1.1;
    if (!see(x, z, 0.02, 1) || !free(x, z, 0.12) || rnd() < 0.08 || placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 1.3)) continue;
    placed.push([x, z]);
    const k = rnd() < 0.55 ? 'bed' : 'rose';
    popup(...K[k](), { x, z, yaw: (rnd() - 0.5) * 0.8, scale: 0.4 + rnd() * 0.2, sway: 0.45 });
  } };
  meadow(H.inFrame);   // the meadow is what keeps the portrait band from reading as empty lawn   // phones skip the extra meadow layer: build time and texture memory first
  // big blurred pieces overlapping the bottom edge sell the miniature scale
  rnd = P2.rng(303);
  for (const [sx, dz, s, kind] of [[-1.05, 5.4, 1.9, 'tree'], [-0.4, 6.9, 1.7, 'hedge'], [1.05, 7.4, 2.0, 'tree'], [0.35, 8.4, 1.5, 'hedge']]) {
    const p = H.groundAt(sx, -1); if (!p) continue;
    const x = p.x, z = p.z + dz;
    if (kind === 'hedge') popup(...K.hedge(), { x, z, scale: s, yaw: (rnd() - 0.5) * 0.4, sway: 0.3 });
    else popup(...K.tree(), { x, z, cross: true, scale: s, sway: 0.55 });
  }
  const ring = (x, z, m, y) => H.inReach(x, z, 0.02, y) && !H.inFrame(x, z, m, y);
  RES = 0.75; fillGroups(ring); fillSmall(ring, -36, 44); RES = 1;
  // a printed sanity line for the console: nothing tall should stand in the middle of the path
  const onPath = PLACED.filter(([x, z, h]) => pathDist(x, z) < 2.3 && h > 1.2);
  console.info(`[park] pieces on the path: ${onPath.length}` + (onPath.length ? ' -> ' + JSON.stringify(onPath.slice(0, 5)) : ''));
}

// she does not move at all: no steering, no stride, no idle sway on the figure (the harness adds a slow
// breathing yaw to the hero pivot every step — zero it, so the paper model is perfectly still)
H.onStep(() => {
  const h = H.hero;
  if (!h) return;
  h.pivot.rotation.y = 0;
  h.pivot.rotation.z = 0;
});

H.start();
