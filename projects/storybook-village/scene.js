// papercraft / projects / storybook-village / scene.js
// A vintage hardback picture book on a clean cream table opens, a page turns, and a miniature countryside
// hut grows out of the page while paper cranes fly between the leaves. Pop-up papercraft language, pixel-print
// illustration, low-saturation Morandi sage + cream. Authored for 16:9; the harness reframes it for phones.
// harness.js is the shipped harness, unmodified; only this scene is authored.
//
// ---- PAPER SPEC (skill section 3) -----------------------------------------------------------------------
// BRIEF      pixel-print papercraft pop-up book: the cover opens, a page turns, the spread sprouts a tiny
//            half-timbered cottage with a red tile roof, vegetable rows, flower beds, a picket fence and a
//            wheelbarrow, while paper cranes cross the gutter. Soft healing light, low-saturation Morandi
//            pale-green + cream, clean background, slow, no people. must-nots: people, high contrast,
//            distortion, gloss, sky/horizon, saturated greens, text.
// SUBJECT    the rising cottage village; second read: the book itself (boards, page block, gutter); third:
//            the cranes crossing the gutter.
// STOCK      cardstock for every card, kraft for backs, one quiet fibre; the page block reads as slightly
//            uneven cream sheets; the cover as printed sage cloth (ink, never a weave).
// PALETTE    page cream #f2ead6 / #e8dcc2, board sage #8e9c80 / #6f7d63, gilt #c9a25c, grass #9aab84 ->
//            #7d9068 with #b4c199 highlights, soil #a5836a, roof terracotta #b5735a / #8f5744, plaster
//            #efe3c8, timber #7a5f48, accents dusty rose #c98f8b + mustard #c4a36a, ink #3d332a,
//            shadow tint #7b5f43, haze #e8dfc9. No hex reused from the example world.
// LIGHT      key #ffe3c4, azimuth -56 deg, elevation 47 deg, fill 0.33 of the key, warm umber shadow on the
//            cream page; one soft key, no practicals (daylight).
// LENS       fov 26, pitch 40-45, sharp band ~40 % of the frame, max blur 16 px @1080, the book's near board
//            and a blurred foreground card band overlap the bottom edge.
// FORMAT     16:9 authored; phone 9:16 re-framed closer onto the right page; loop 24 s at 60 fps.
// GROUND     the table: a clean pale cream sheet, fibre + one soft mottle, no pattern (the brief's clean
//            background); the pages are printed cards of the book itself.
// LAYOUT     spine at x = 0 running away from the camera; the right page carries the village (cottage upper
//            right, vegetable rows lower left, fence along the back, pines at the far corners, cranes over
//            the gutter); the left page is the cover's pastedown, and the turned leaf shows a flat print of
//            the same village.
// MOTION     the cover swings open on its spine crease, the flyleaf turns over it, the pieces rise in a wave
//            from the near edge to the far edge, the cranes come in and leave; then everything folds and the
//            book closes. Book and camera are pure functions of the clock, so restart() replays the film.
// LIFE       cranes (5), drifting petals, a butterfly at the beds, a chimney wisp.
// TYPES      book = printed slabs on crease hinges; cottage = box fold; beds = low cards with crops; fence =
//            comb-cut card; trees/pines = slotted crosses; crane = folded card group on a flying rig.
// SOUND      none by design (silent page; the harness keeps its own flap log).
// BANNED     example/gallery hexes, grey shadows, sticker halos, glossy sheen, horizon, text, people.
// QA         16:9 overview / mid-rise / risen hold / key, 9:16 phone framing, measured with measure.py.
// ---------------------------------------------------------------------------------------------------------
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, layeredCard, boxFold, crossCard, setPrintScale, printScale } from 'papercraft/lib/paperkit-3d.js';
import { createHarness } from './harness.js';
import { checkContinuity } from 'papercraft/lib/paper-motion.js';

// ---- 0. this world's own palette (a soft late morning in a Morandi countryside) -------------------------
const C = {
  table: '#e8dfc8', tableWarm: '#d9cdb2',
  page: '#f2ead6', pageWarm: '#e8dcc2', pageShade: '#cdbda0', pageEdge: '#f7f0de',
  board: '#8e9c80', boardDeep: '#6f7d63', boardEdge: '#5c6a55',
  gilt: '#c9a25c', giltPale: '#e2c894', endpaper: '#e7ddc4',
  grass: '#96a97e', grassPale: '#b2c096', grassDeep: '#788b65', moss: '#bfc9a2',
  soil: '#a5836a', soilDeep: '#856448', soilPale: '#bd9c80', straw: '#c9b183',
  path: '#ded4b9', stone: '#c9bfa6', stoneDeep: '#a89e85',
  roof: '#b5735a', roofDeep: '#8f5744', roofPale: '#cd8f72',
  wall: '#efe3c8', wallPale: '#f7eed8', wallDeep: '#ddceb0', timber: '#7a5f48', timberDark: '#584435',
  leafA: '#7f9367', leafB: '#93a578', leafC: '#6b7f58', leafPale: '#aebd93',
  bloomA: '#c98f8b', bloomB: '#d9ae94', bloomC: '#c4a36a', bloomW: '#f0e7d2',
  ink: '#3d332a', shadow: '#7b5f43',
  crane: '#f6efdc', craneShade: '#ddd0b4', cranePeach: '#e7c8ac',
  water: '#a8b8ae', window: '#f0d29a',
};

// ---- 0b. book dimensions (world units: the cottage is ~5.3 tall, a real pop-up book size) --------------
const PAGE_W = 13.3;
const BLK_X0 = 0.34, BLK_X1 = BLK_X0 + PAGE_W;
const BLK_Z0 = -9.7, BLK_Z1 = 9.7;
const BOARD_T = 0.24, BLOCK_H = 0.7;
const BLK_Y0 = BOARD_T, BLK_Y1 = BOARD_T + BLOCK_H;
const BOARD_X0 = -0.5, BOARD_X1 = BLK_X1 + 0.66, BOARD_Z0 = BLK_Z0 - 0.66, BOARD_Z1 = BLK_Z1 + 0.66;
const TOP_Y = BLK_Y1;
const STAGE_Y = TOP_Y + 0.008;

// ---- 0c. one pixel-print grain for every print in the world --------------------------------------------
const PXC = 0.085;
const q = (v) => Math.round(v / PXC) * PXC;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const sstep5 = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (a, b, k) => a + (b - a) * k;
const PI = Math.PI;

/** Fill a batch of pixel-grid rects as ONE cut-paper layer (every part keeps its own lip and shadow). */
function blocks(g, rects) {
  g.beginPath();
  for (const r of rects) {
    const x0 = q(r[0]), y0 = q(r[1]), x1 = q(r[2]), y1 = q(r[3]);
    if (x1 - x0 > PXC * 0.6 && y1 - y0 > PXC * 0.6) g.rect(x0, y0, x1 - x0, y1 - y0);
  }
  g.fill();
}
/** 50 % checker cells inside a rect: the print's dithered half-tone (a second ink at low coverage). */
function ditherRects(x0, y0, x1, y1) {
  const out = [], i0 = Math.floor(q(x0) / PXC), j0 = Math.floor(q(y0) / PXC);
  const nx = Math.floor(q(x1) / PXC) - i0, ny = Math.floor(q(y1) / PXC) - j0;
  for (let j = 0; j < ny; j += 1) for (let i = 0; i < nx; i += 1) {
    if ((i + j) % 4 === 0) out.push([(i0 + i) * PXC, (j0 + j) * PXC, (i0 + i + 1) * PXC, (j0 + j + 1) * PXC]);
  }
  return out;
}
function dither(g, x0, y0, x1, y1, color, alpha = 0.4) {
  g.save(); g.globalAlpha = alpha; g.fillStyle = color; blocks(g, ditherRects(x0, y0, x1, y1)); g.restore();
}
/** A blocky one-cell line (timbers, furrows, rails, plank lines). */
function pixelLine(g, x0, y0, x1, y1, w = 1) {
  const dx = x1 - x0, dy = y1 - y0, n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / (PXC * 0.9)));
  const out = [];
  for (let i = 0; i <= n; i += 1) {
    const t = i / n, x = q(x0 + dx * t), y = q(y0 + dy * t), h = PXC * w * 0.5;
    out.push([x - h, y - h, x + h, y + h]);
  }
  blocks(g, out);
}
/** A field of short ink dashes (plaster tooth, soil grit, grass strokes): honest print detail, one pass. */
function inkHatch(g, x0, y0, x1, y1, color, n, { len = 0.18, alpha = 0.5, seed = 1, ang = -0.5, spread = 0.6 } = {}) {
  const r = P2.rng(seed);
  g.save(); g.globalAlpha = alpha; g.strokeStyle = color; g.lineWidth = PXC * 0.9; g.lineCap = 'round';
  for (let i = 0; i < n; i += 1) {
    const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), a = ang + (r() - 0.5) * spread, l = len * (0.6 + r() * 0.8);
    g.beginPath(); g.moveTo(q(x), q(y)); g.lineTo(q(x + Math.cos(a) * l), q(y + Math.sin(a) * l)); g.stroke();
  }
  g.restore();
}

/** Printed dither shadow where a piece meets the page (cheap contact print under the card). */
function softPrintShade(g, x0, y0, x1, y1, color = C.shadow, alpha = 0.22) {
  g.save(); g.globalAlpha = alpha; g.fillStyle = color;
  blocks(g, ditherRects(x0, y0, x1, y1).filter((r) => Math.random() > 0.25));
  g.restore();
}

// -------------------------------------------------------------------------------------------------------
// 1. harness
// -------------------------------------------------------------------------------------------------------
const LITE = /[?&]lite=1/.test(location.search)
  || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches)
  || Math.min(innerWidth, innerHeight) < 620;
const LIFEK = LITE ? 0.55 : 1;

const H = createHarness({
  ground: C.table,
  bounds: { x0: -74, x1: 74, z0: -66, z1: 48 },
  stock: '#faf4e8',
  view: { yaw: 0, pitch: 43, dist: 47, target: [2.4, 2.4, -0.9], closer: LITE ? 1.34 : 1.28, fov: 26 },
  subject: [2.4, -0.9],
  focus: [2.4, 2.2, -0.9],
  autoOpen: false,
  roam: true,
  light: {
    key: '#ffeede', keyIntensity: 2.95, keyDir: [-0.83, 0.94, 0.5],
    fill: '#f6e9d6', fillIntensity: 0.95, fillDir: [0.4, 0.52, 1.0],
    sky: '#fff8ec', ground: '#bdb096', skyIntensity: 0.46,
    shadowExtent: 38, distance: 110, mapSize: LITE ? 2048 : 4096,
    softness: 0.24, maxPenumbra: 1.15, leak: '#5f4630',
  },
  lens: {
    focusBand: 0.24, ramp: 0.3, maxBlur: LITE ? 13 : 17, taps: LITE ? 24 : 40,
    greenDesat: 0.13, saturation: 0.95, contrast: 1.16, exposure: 0.78,
    tint: [1.015, 1.0, 0.985], ao: 1.45, aoRadius: 1.3, aoTint: '#5e4a33',
    haze: '#e8dfc9', hazeStart: 55, hazeEnd: 150, hazeAmount: 0.12,
    vignette: 0.1, vignetteColor: '#2e2013', shadowTint: '#3a2a18', shadowLift: 0.02,
    edgeLine: 0.31, edgeLineColor: '#c8b49a',
  },
});
const T = H.THREE;
const scene = H.scene;
// phones print coarser (same look at their screen size, roughly half the build time) and keep 24 lens taps
if (LITE) setPrintScale(printScale() * 0.78);

// -------------------------------------------------------------------------------------------------------
// 2. the table: one clean cream sheet (the brief's clean background: fibre, no pattern)
// -------------------------------------------------------------------------------------------------------
H.printGround(({ g, rnd, washes, drifts, X, Z }) => {
  washes([C.tableWarm, '#d6c9ad', '#f4ecd9'], { scales: [[60, 90, 380, 0.15], [160, 30, 110, 0.09], [420, 6, 26, 0.06]] });
  // one quiet fibre over the whole table: paper, never a pattern (the brief's clean background)
  g.lineCap = 'round';
  drifts((x, y) => {
    const l = 6 + rnd() * 26, a = (rnd() - 0.5) * 0.7;
    g.strokeStyle = rnd() < 0.72 ? P2.rgba('#f6efdd', 0.5) : P2.rgba('#bfae8d', 0.34);
    g.lineWidth = 0.35 + rnd() * 0.5;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }, { n: 5200, inside: 0.55, outside: 0.05 });
  // a broad, soft ambient shadow round the book (a paper model on a table always darkens its surround)
  const X0 = X(-17.5), X1 = X(17.5), Z0 = Z(-13), Z1 = Z(13);
  const gr = g.createRadialGradient((X0 + X1) / 2, (Z0 + Z1) / 2, Math.min(X1 - X0, Z1 - Z0) * 0.24,
    (X0 + X1) / 2, (Z0 + Z1) / 2, Math.max(X1 - X0, Z1 - Z0) * 0.62);
  gr.addColorStop(0, 'rgba(66,48,30,0.30)');
  gr.addColorStop(0.55, 'rgba(66,48,30,0.16)');
  gr.addColorStop(1, 'rgba(66,48,30,0)');
  g.fillStyle = gr; g.fillRect(X0, Math.min(Z0, Z1), X1 - X0, Math.abs(Z1 - Z0));
  // a tight contact shadow right at the boards (the book sits on the table, it does not float)
  for (let i = 0; i < 8; i += 1) {
    const e = 0.35 + i * 0.5, a = 0.19 * Math.pow(1 - i / 8, 1.5);
    const x0 = X(-1.1 - e), x1 = X(14.6 + e), z0 = Z(-11.0 - e), z1 = Z(11.0 + e);
    g.fillStyle = `rgba(48,33,20,${a.toFixed(3)})`;
    g.fillRect(x0, z0, x1 - x0, z1 - z0);
  }
}, { ppu: 16, seed: 31 });

// -------------------------------------------------------------------------------------------------------
// 3. card helpers
// -------------------------------------------------------------------------------------------------------

/** A flat card lying on the book. Print y-up runs to the far edge (-z): build outlines in (x, -z). */
function flatCard(pts, paint, { y, thickness = 0.07, seed = 1, pxPerUnit = 44, folds = [] } = {}) {
  const m = makeCard(pts, {
    paint, paper: H.paper, thickness, edgeWidth: 0.05, pxPerUnit, seed, folds,
    contact: { amount: 0.04, height: 0.18 }, back: false,
  });
  m.rotation.x = -PI / 2;
  m.position.y = y;
  return m;
}

/** A vertical card forming one side of a slab, facing `dir`. */
function sideCard(w, h, paint, { x, y, z, dir = 'front', thickness = 0.07, seed = 3, pxPerUnit = 36 } = {}) {
  const m = makeCard([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], {
    paint, paper: H.paper, thickness, edgeWidth: 0.05, pxPerUnit, seed,
    contact: { amount: 0.03, height: 0.16 }, back: false,
  });
  m.position.set(x, y, z);
  if (dir === 'left') m.rotation.y = -PI / 2;
  else if (dir === 'right') m.rotation.y = PI / 2;
  else if (dir === 'back') m.rotation.y = PI;
  return m;
}

// -------------------------------------------------------------------------------------------------------
// 4. the book's prints
// -------------------------------------------------------------------------------------------------------

/** Fore-edge of the page block: layered cream sheets, a faint gilt top line (vintage hardback). */
function paintPageEdge(seed = 1, { gilt = true } = {}) {
  return (P) => {
    const { box } = P, r = P2.rng(seed), n = Math.max(4, Math.round(box.h / 0.11));
    P.fill(C.pageEdge); P.felt(0.45);
    P.layer((g) => {
      const rows = [];
      for (let i = 0; i < n; i += 1) {
        const y0 = box.y0 + box.h * (i / n), y1 = box.y0 + box.h * ((i + 1) / n);
        rows.push([box.x0 - 1, y0, box.x1 + 1, y1 - PXC * (0.4 + r() * 0.5)]);
      }
      blocks(g, rows);
    }, C.page, { lip: 0.4, shadow: 0.65, depth: 0.6 });
    P.draw((g) => {
      g.fillStyle = P2.rgba(C.pageShade, 0.45);
      for (let i = 1; i < n; i += 2) {
        const y = q(box.y0 + box.h * (i / n));
        g.fillRect(box.x0, y - PXC * 0.35, box.w, PXC * 0.7);
      }
      g.fillStyle = P2.rgba(C.shadow, 0.2);
      g.fillRect(box.x0, box.y1 - box.h * 0.13, box.w, box.h * 0.13);
      if (gilt) { g.fillStyle = P2.rgba(C.gilt, 0.7); g.fillRect(box.x0, box.y1 - PXC * 2.4, box.w, PXC * 1.5); }
    });
  };
}

/** Printed sage cloth board: an ink lattice, a gilt rule and corner bosses (print, not weave). */
function paintBoard({ seed = 5, inset = 0.55, boss = true, rule = true, line = 1 } = {}) {
  return (P) => {
    const { box } = P, r = P2.rng(seed);
    P.gradient(C.board, C.boardDeep, 0.42); P.felt(0.95);
    P.draw((g) => {
      g.save(); g.globalAlpha = 0.16; g.fillStyle = C.boardDeep;
      const cells = [];
      for (let y = box.y0 + 0.12, row = 0; y < box.y1; y += 0.36, row += 1) {
        for (let x = box.x0 + (row % 2 ? 0.18 : 0); x < box.x1; x += 0.36) {
          if (r() > 0.12) cells.push([x, y, x + 0.15, y + 0.13]);
        }
      }
      blocks(g, cells); g.restore();
    });
    if (rule) {
      P.layer((g) => {
        const m = q(inset), w = PXC * line, o = [];
        o.push([box.x0 + m, box.y0 + m, box.x1 - m, box.y0 + m + w]);
        o.push([box.x0 + m, box.y1 - m - w, box.x1 - m, box.y1 - m]);
        o.push([box.x0 + m, box.y0 + m, box.x0 + m + w, box.y1 - m]);
        o.push([box.x1 - m - w, box.y0 + m, box.x1 - m, box.y1 - m]);
        blocks(g, o);
      }, C.gilt, { lip: 0.85, shadow: 0.5, depth: 0.55 });
    }
    if (boss) {
      P.layer((g) => {
        const s = 0.5, m = inset + 0.2, o = [];
        for (const [x, y] of [[box.x0 + m, box.y0 + m], [box.x1 - m - s, box.y0 + m], [box.x0 + m, box.y1 - m - s], [box.x1 - m - s, box.y1 - m - s]]) {
          o.push([x, y, x + s, y + s]);
        }
        blocks(g, o);
      }, C.giltPale, { lip: 0.9, shadow: 0.7, depth: 0.7 });
    }
    P.innerShade(C.boardDeep, { alpha: 0.24, blurPx: 12 });
    P.draw((g) => {
      const rr = P2.rng(seed + 3), o = [];
      g.save(); g.globalAlpha = 0.1; g.fillStyle = '#f2e6cc';
      for (let i = 0; i < 24; i += 1) {
        const x = box.x0 + rr() * box.w, y = box.y0 + rr() * box.h, s = 0.08 + rr() * 0.26;
        o.push([x, y, x + s, y + s * 0.8]);
      }
      blocks(g, o); g.restore();
    });
  };
}

/** Front cover: sage cloth, gilt double rule, corner bosses, a small printed plate (no lettering). */
function paintCover() {
  return (P) => {
    const { box, g } = P;
    paintBoard({ seed: 11, inset: 0.95, boss: true })(P);
    const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2;
    const pw = clamp(box.w * 0.44, 3.4, 4.8), ph = pw * 0.7;
    P.layer((gg) => blocks(gg, [[cx - pw / 2, cy - ph / 2, cx + pw / 2, cy + ph / 2]]), C.page,
      { lip: 0.9, shadow: 0.9, depth: 0.9, rim: 0.4 });
    P.layer((gg) => {
      const o = [], m = 0.1;
      o.push([cx - pw / 2 - m, cy - ph / 2 - m, cx + pw / 2 + m, cy - ph / 2]);
      o.push([cx - pw / 2 - m, cy + ph / 2, cx + pw / 2 + m, cy + ph / 2 + m]);
      o.push([cx - pw / 2 - m, cy - ph / 2, cx - pw / 2, cy + ph / 2]);
      o.push([cx + pw / 2, cy - ph / 2, cx + pw / 2 + m, cy + ph / 2]);
      blocks(gg, o);
    }, C.gilt, { lip: 0.8, shadow: 0.6, depth: 0.65 });
    // the plate's vignette: pale sky, hills, a red roof, two trees, cranes (4 inks + accents, pixel print)
    P.draw((gg) => {
      const x0 = cx - pw / 2 + 0.18, y0 = cy - ph / 2 + 0.16, w = pw - 0.36, h = ph - 0.32;
      gg.fillStyle = P2.rgba(C.pageWarm, 0.9); blocks(gg, [[x0, y0, x0 + w, y0 + h]]);
      gg.fillStyle = P2.rgba(C.grassPale, 0.9); blocks(gg, [[x0, y0 + h * 0.42, x0 + w, y0 + h * 0.66]]);
      gg.fillStyle = P2.rgba(C.grass, 0.95); blocks(gg, [[x0, y0, x0 + w, y0 + h * 0.46]]);
      gg.fillStyle = P2.rgba(C.moss, 0.85); blocks(gg, [[x0 + w * 0.05, y0 + h * 0.3, x0 + w * 0.4, y0 + h * 0.38]]);
      gg.fillStyle = C.wall; blocks(gg, [[x0 + w * 0.46, y0 + h * 0.2, x0 + w * 0.72, y0 + h * 0.42]]);
      gg.fillStyle = C.roof; blocks(gg, [[x0 + w * 0.44, y0 + h * 0.42, x0 + w * 0.74, y0 + h * 0.5]]);
      gg.fillStyle = P2.rgba(C.ink, 0.45); gg.fillRect(q(x0 + w * 0.56), q(y0 + h * 0.24), PXC * 3, PXC * 3);
      gg.fillStyle = P2.rgba(C.leafA, 0.95);
      blocks(gg, [[x0 + w * 0.14, y0 + h * 0.26, x0 + w * 0.28, y0 + h * 0.44], [x0 + w * 0.26, y0 + h * 0.32, x0 + w * 0.36, y0 + h * 0.4]]);
      gg.fillStyle = P2.rgba(C.leafC, 0.9); blocks(gg, [[x0 + w * 0.2, y0 + h * 0.18, x0 + w * 0.3, y0 + h * 0.28]]);
      gg.fillStyle = P2.rgba(C.crane, 0.95);
      blocks(gg, [[x0 + w * 0.22, y0 + h * 0.6, x0 + w * 0.29, y0 + h * 0.64], [x0 + w * 0.34, y0 + h * 0.7, x0 + w * 0.4, y0 + h * 0.73]]);
    });
    P.innerShade(C.boardDeep, { alpha: 0.2, blurPx: 10 });
  };
}

/** The cover's inside (pastedown): cream endpaper with a printed rule and a pressed-flower sprig. */
function paintPastedown() {
  return (P) => {
    const { box, g } = P;
    P.gradient(C.endpaper, C.pageWarm, 0.5); P.felt(0.75);
    P.layer((g2) => {
      const m = 0.85, o = [];
      o.push([box.x0 + m, box.y0 + m, box.x1 - m, box.y0 + m + PXC * 1.6]);
      o.push([box.x0 + m, box.y1 - m - PXC * 1.6, box.x1 - m, box.y1 - m]);
      blocks(g2, o);
    }, C.moss, { lip: 0.6, shadow: 0.45, depth: 0.5 });
    P.draw((gg) => {
      const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2 - 0.4;
      gg.strokeStyle = P2.rgba(C.leafC, 0.75); gg.lineWidth = PXC; gg.lineCap = 'round';
      for (let i = 0; i < 5; i += 1) {
        const a = -1.9 + i * 0.35;
        gg.beginPath(); gg.moveTo(cx, cy - 1.4);
        gg.bezierCurveTo(cx + Math.cos(a) * 0.9, cy - 0.6, cx + Math.cos(a) * 1.7, cy + 0.4, cx + Math.cos(a) * 2.2, cy + 1.5);
        gg.stroke();
      }
      gg.fillStyle = P2.rgba(C.bloomA, 0.85);
      const o = [];
      for (let i = 0; i < 5; i += 1) {
        const a = -1.9 + i * 0.35, x = cx + Math.cos(a) * 2.2, y = cy + 1.5;
        o.push([x - PXC * 1.6, y - PXC * 1.6, x + PXC * 1.6, y + PXC * 1.6]);
      }
      blocks(gg, o);
      gg.fillStyle = P2.rgba(C.leafB, 0.8); blocks(gg, [[cx - PXC, cy - 1.6, cx + PXC, cy - 0.4]]);
    });
    P.innerShade(C.pageShade, { alpha: 0.16, blurPx: 14 });
  };
}

// -------------------------------------------------------------------------------------------------------
// 5. the spread's print: the page the village grows from (grass field, path, beds, gutter)
// -------------------------------------------------------------------------------------------------------
// the village's own leading line: a garden path from the near-left corner up to the cottage door
const PATH_PTS = [[0.9, 9.6], [2.0, 7.4], [2.9, 5.3], [4.3, 3.4], [6.1, 2.1], [7.4, 0.5], [8.15, -1.0], [8.3, -2.2]];
function pathAt(t) {
  const u = clamp(t, 0, 1) * (PATH_PTS.length - 1), i = Math.min(PATH_PTS.length - 2, Math.floor(u)), k = u - i;
  const a = PATH_PTS[i], b = PATH_PTS[i + 1];
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
}
/** A polygon around a polyline, half-width varying, with a hand-cut wobble (torn paper edges). */
function ribbon(pts, half, r, jitter = 0.05) {
  const L = [], R = [];
  for (let i = 0; i < pts.length; i += 1) {
    const [x0, z0] = pts[i], [x1, z1] = pts[Math.min(pts.length - 1, i + 1)], [xa, za] = pts[Math.max(0, i - 1)];
    const tx = x1 - xa, tz = z1 - za, n = Math.hypot(tx, tz) || 1, w = half(i / Math.max(1, pts.length - 1));
    const jx = (r() - 0.5) * jitter, jz = (r() - 0.5) * jitter;
    L.push([x0 - tz / n * (w + jx), z0 + tx / n * (w + jz)]);
    R.push([x0 + tz / n * (w + jx), z0 - tx / n * (w + jz)]);
  }
  return [...L, ...R.reverse()];
}
/** world (x, z) -> spread print coordinates (print y runs to the far edge) */
const pz = (z) => -z;

function paintSpread() {
  return (P) => {
    const { box } = P, r = P2.rng(77);
    // the page itself: cream, two-tone, one quiet fibre, a soft gutter dip at the left
    P.gradient(P2.shade(C.page, 0.04), P2.mix(C.page, C.pageWarm, 0.55), 0.42); P.felt(0.5);
    P.draw((g) => {
      const gr = g.createLinearGradient(box.x0, 0, box.x0 + 1.9, 0);
      gr.addColorStop(0, P2.rgba(C.pageShade, 0.5)); gr.addColorStop(0.55, P2.rgba(C.pageShade, 0.16)); gr.addColorStop(1, P2.rgba(C.pageShade, 0));
      g.fillStyle = gr; g.fillRect(box.x0, box.y0, 2.0, box.h);
      // the gutter crease itself, and a faint printed shadow under the leaf's margins
      g.fillStyle = P2.rgba(C.shadow, 0.2); g.fillRect(box.x0, box.y0, PXC * 1.4, box.h);
      g.fillStyle = P2.rgba(C.shadow, 0.09); g.fillRect(box.x0, box.y0, 0.55, box.h);
    });
    // the printed field: a die-cut paper meadow on the page (torn edge, pale lip)
    const field = [];
    for (let i = 0; i <= 44; i += 1) {
      const t = i / 44, a = t * PI * 2, cx = 6.65, cz = 0, rx = 5.95, rz = 8.5;
      field.push([cx + Math.cos(a) * (rx + (r() - 0.5) * 0.3), pz(cz + Math.sin(a) * (rz + (r() - 0.5) * 0.3))]);
    }
    P.layer((g) => { g.beginPath(); field.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); },
      P2.mix(C.grass, C.moss, 0.28), { lip: 0.85, shadow: 0.85, depth: 0.9, rim: 0.35 });
    // the meadow's own two-tone patches + pixel mottle
    P.draw((g) => {
      const rr = P2.rng(78), o1 = [], o2 = [];
      for (let i = 0; i < 26; i += 1) {
        const x = 1.2 + rr() * 10.6, z = -8.6 + rr() * 16.6, w = 0.9 + rr() * 2.2, h = 0.6 + rr() * 1.4;
        (rr() < 0.5 ? o1 : o2).push([x - w / 2, pz(z) - h / 2, x + w / 2, pz(z) + h / 2]);
      }
      g.save(); g.globalAlpha = 0.42; g.fillStyle = C.grassPale; blocks(g, o1);
      g.globalAlpha = 0.4; g.fillStyle = C.grassDeep; blocks(g, o2); g.restore();
      // sparse printed tufts, clustered in drifts like a hand-stamped print
      const tufts = [];
      for (let i = 0; i < 1500; i += 1) {
        const x = 1.1 + rr() * 10.8, z = -8.9 + rr() * 17.2;
        tufts.push([x, z]);
      }
      g.globalAlpha = 0.62; g.fillStyle = C.grassDeep;
      for (const [x, z] of tufts) {
        if (Math.hypot(x - 6.65, z) > 8.7) continue;
        if (z > 1.4 && x < 4.6) continue;           // keep the bed area calm
        g.fillRect(q(x), q(pz(z)), PXC, PXC * 2);
      }
      g.restore();
    });
    // the path: a torn pale band with a warm fringe, grit inside, forks toward the cottage door
    const pathPoly = ribbon(PATH_PTS, (t) => 0.72 + 0.22 * Math.sin(t * 6.2), r, 0.16);
    P.layer((g) => {
      g.beginPath();
      ribbon(PATH_PTS.map(([x, z]) => [x, pz(z)]), (t) => 0.92 + 0.24 * Math.sin(t * 5.1), r, 0.22)
        .forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath(); g.fill();
    }, P2.mix(C.path, C.moss, 0.3), { lip: 0.4, shadow: 0.5, depth: 0.6 });
    P.layer((g) => {
      g.beginPath(); pathPoly.forEach(([x, z], i) => (i ? g.lineTo(x, pz(z)) : g.moveTo(x, pz(z)))); g.closePath(); g.fill();
    }, C.path, { lip: 0.75, shadow: 0.45, depth: 0.5 });
    P.draw((g) => {
      const rr = P2.rng(79);
      g.fillStyle = P2.rgba(C.stoneDeep, 0.35);
      for (let i = 0; i < 90; i += 1) {
        const t = rr(), [x, z] = pathAt(t), sp = t * 8.6;
        g.fillRect(q(x + (rr() - 0.5) * sp), q(pz(z) + (rr() - 0.5) * sp), PXC * (0.6 + rr()), PXC * (0.5 + rr() * 0.7));
      }
      // stepping stones where the path meets the cottage
      for (let i = 0; i < 5; i += 1) {
        const [x, z] = pathAt(0.62 + i * 0.075);
        g.fillStyle = P2.rgba(C.stone, 0.9);
        blocks(g, [[x - 0.42, pz(z) - 0.26, x + 0.42, pz(z) + 0.26]]);
        g.fillStyle = P2.rgba(C.stoneDeep, 0.5);
        blocks(g, [[x - 0.42, pz(z) - 0.26, x + 0.05, pz(z) - 0.1]]);
      }
    });
    // vegetable beds: printed soil rows with wooden edges (the beds' cards stand over them)
    P.draw((g) => {
      const rr = P2.rng(80);
      for (const [bx, bz, bw, bd] of BEDS) {
        g.fillStyle = P2.rgba(C.shadow, 0.16);
        blocks(g, [[bx - bw / 2 + 0.1, pz(bz) - bd / 2 - 0.1, bx + bw / 2 + 0.2, pz(bz) + bd / 2 - 0.2]]);
        g.fillStyle = P2.rgba(C.soilDeep, 0.9);
        blocks(g, [[bx - bw / 2, pz(bz) - bd / 2, bx + bw / 2, pz(bz) + bd / 2]]);
        g.fillStyle = P2.rgba(C.soilDeep, 0.8);
        for (let i = 1; i < 5; i += 1) {
          const y = pz(bz) - bd / 2 + bd * i / 5;
          g.fillRect(bx - bw / 2 + 0.08, q(y), bw - 0.16, PXC * 0.9);
        }
        g.fillStyle = P2.rgba(C.straw, 0.55);
        for (let i = 0; i < 10; i += 1) g.fillRect(q(bx - bw / 2 + rr() * bw), q(pz(bz) - bd / 2 + rr() * bd), PXC * 2, PXC * 0.8);
      }
    });
    // hedgerow shadow along the back edge, and a whisper of printed shadow under the cottage
    P.draw((g) => {
      g.save(); g.globalAlpha = 0.3; g.fillStyle = C.leafC;
      blocks(g, ditherRects(1.0, pz(-9.2), 12.4, pz(-7.4)));
      g.restore();
    });
    // printed shade patches and tussocks: real edges in the print, so the page is never a flat fill
    P.draw((g) => {
      const rr = P2.rng(84);
      for (let i = 0; i < 16; i += 1) {
        const x = 1.4 + rr() * 10.2, z = -8.4 + rr() * 16.0;
        if (Math.hypot(x - 6.65, z) > 8.2) continue;
        g.save(); g.globalAlpha = 0.3; g.fillStyle = C.grassDeep;
        blocks(g, ditherRects(x - 0.7, pz(z) - 0.45, x + 0.7, pz(z) + 0.45)); g.restore();
      }
      // tussocks: a strong dark cluster with a pale lip (reads as printed ink on card)
      for (let i = 0; i < 34; i += 1) {
        const x = 1.5 + rr() * 10.0, z = -8.2 + rr() * 15.6;
        if (Math.hypot(x - 6.65, z) > 8.0) continue;
        g.fillStyle = P2.rgba(C.grassDeep, 0.8);
        for (let k = 0; k < 5; k += 1) {
          g.fillRect(q(x + (rr() - 0.5) * 0.4), q(pz(z) + (rr() - 0.5) * 0.3), PXC * 1.4, PXC * (1.6 + rr() * 1.6));
        }
        g.fillStyle = P2.rgba(C.grassPale, 0.85);
        g.fillRect(q(x - 0.02), q(pz(z) + 0.02), PXC * 1.2, PXC * 2.2);
      }
    });
    // printed grass clumps and stones spread over the meadow (the page is a printed plate, never a bare field)
    P.draw((g) => {
      const rr = P2.rng(83);
      g.fillStyle = P2.rgba(C.grassDeep, 0.55);
      for (let i = 0; i < 60; i += 1) {
        const x = 1.3 + rr() * 10.4, z = -8.6 + rr() * 16.6;
        if (Math.hypot(x - 6.65, z) > 8.4) continue;
        for (let k = 0; k < 3; k += 1) {
          g.fillRect(q(x + (rr() - 0.5) * 0.3), q(pz(z) + (rr() - 0.5) * 0.3), PXC, PXC * (1.4 + rr()));
        }
      }
      g.fillStyle = P2.rgba(C.bloomA, 0.7);
      for (let i = 0; i < 40; i += 1) {
        const x = 1.4 + rr() * 10.2, z = -8.4 + rr() * 16.2;
        if (Math.hypot(x - 6.65, z) > 8.2) continue;
        g.fillRect(q(x), q(pz(z)), PXC * 1.4, PXC * 1.4);
      }
      g.fillStyle = P2.rgba(C.stoneDeep, 0.4);
      for (let i = 0; i < 22; i += 1) {
        const x = 1.6 + rr() * 9.8, z = -8.2 + rr() * 16.0;
        if (Math.hypot(x - 6.65, z) > 8.0) continue;
        g.fillRect(q(x), q(pz(z)), PXC * (1.6 + rr()), PXC);
      }
    });
    // the plate: a fine printed rule round the picture (a vintage picture-book plate), and marginal marks
    P.layer((g) => {
      const m = 0.62, o = [];
      o.push([box.x0 + m, box.y0 + m, box.x1 - m * 0.4, box.y0 + m + PXC * 1.1]);
      o.push([box.x0 + m, box.y1 - m, box.x1 - m * 0.4, box.y1 - m + PXC * 1.1]);
      o.push([box.x0 + m, box.y0 + m, box.x0 + m + PXC * 1.1, box.y1 - m]);
      o.push([box.x1 - m * 0.4 - PXC * 1.1, box.y0 + m, box.x1 - m * 0.4, box.y1 - m]);
      blocks(g, o);
    }, P2.rgba(C.moss, 0.85), { lip: 0.4, shadow: 0.45, depth: 0.4 });
    P.draw((g) => {
      const rr = P2.rng(88);
      // printed sprigs in the margin band (the page is printed, never a bare sheet)
      const sprigs = [];
      for (let i = 0; i < 96; i += 1) {
        const side = i % 4;
        let x = 0, z = 0;
        if (side === 0) { x = box.x0 + 0.35 + rr() * 0.5; z = box.y0 + rr() * box.h; }
        else if (side === 1) { x = box.x1 - 0.35 - rr() * 0.5; z = box.y0 + rr() * box.h; }
        else if (side === 2) { x = box.x0 + rr() * box.w; z = pz(-9.55) + rr() * 0.5; }
        else { x = box.x0 + rr() * box.w; z = pz(9.55) - rr() * 0.5; }
        sprigs.push([x, z]);
      }
      g.strokeStyle = P2.rgba(C.grassDeep, 0.55); g.lineWidth = PXC * 0.9; g.lineCap = 'round';
      for (const [x, y] of sprigs) {
        g.beginPath(); g.moveTo(q(x), q(y)); g.lineTo(q(x + (rr() - 0.5) * 0.16), q(y + 0.2 + rr() * 0.14)); g.stroke();
        if (rr() < 0.5) { g.fillStyle = P2.rgba(C.bloomA, 0.75); g.fillRect(q(x + (rr() - 0.5) * 0.16) - PXC * 0.8, q(y + 0.24) - PXC * 0.8, PXC * 1.6, PXC * 1.6); }
      }
    });
    // the page's own margin: a printed rule at the foot of the page, like a picture book's plate line
    P.layer((g) => blocks(g, [[box.x0 + 0.85, box.y0 + 0.62, box.x1 - 0.85, box.y0 + 0.62 + PXC * 1.2]]),
      P2.rgba(C.moss, 0.9), { lip: 0.5, shadow: 0.4, depth: 0.45 });
    P.innerShade(C.pageShade, { alpha: 0.1, blurPx: 16 });
  };
}

// the vegetable beds (shared by the print and the cards)
var BEDS = [[2.55, 3.1, 3.5, 1.8], [2.75, 5.5, 3.7, 1.8], [2.95, 7.7, 3.2, 1.6]];

// -------------------------------------------------------------------------------------------------------
// 6. the turned leaf's back: the village printed flat (the "flat illustration" the 3D world answers)
// -------------------------------------------------------------------------------------------------------
function paintSheetBack() {
  return (P) => {
    const { box } = P, r = P2.rng(91);
    P.gradient(C.page, C.pageWarm, 0.45); P.felt(0.5);
    // ---- the plate: a picture-book vignette printed on the turned leaf's back
    const x0 = box.x0 + 0.85, x1 = box.x1 - 0.85, yb = box.y0 + 0.95, yt = box.y1 - 0.95;
    const w = x1 - x0, h = yt - yb;
    P.layer((g) => {
      const m = 0.34, o = [];
      o.push([box.x0 + m, box.y0 + m, box.x1 - m, box.y0 + m + PXC * 1.3]);
      o.push([box.x0 + m, box.y1 - m - PXC * 1.3, box.x1 - m, box.y1 - m]);
      o.push([box.x0 + m, box.y0 + m, box.x0 + m + PXC * 1.3, box.y1 - m]);
      o.push([box.x1 - m - PXC * 1.3, box.y0 + m, box.x1 - m, box.y1 - m]);
      blocks(g, o);
    }, P2.rgba(C.moss, 0.9), { lip: 0.5, shadow: 0.5, depth: 0.45 });

    const skyLine = yb + h * 0.52;
    // sky: a slightly deeper cream with two pale cloud banks and a warm sun disc
    P.draw((g) => {
      g.fillStyle = P2.rgba(P2.mix(C.pageWarm, C.grassPale, 0.18), 0.9);
      blocks(g, [[x0, skyLine, x1, yt]]);
      g.fillStyle = P2.rgba('#fbf4e2', 0.95);
      blocks(g, [[x0 + w * 0.1, skyLine + h * 0.3, x0 + w * 0.26, skyLine + h * 0.33],
        [x0 + w * 0.16, skyLine + h * 0.33, x0 + w * 0.22, skyLine + h * 0.36],
        [x0 + w * 0.58, skyLine + h * 0.38, x0 + w * 0.74, skyLine + h * 0.405]]);
      g.fillStyle = P2.rgba(C.bloomC, 0.5);
      g.beginPath(); g.arc(q(x0 + w * 0.84), q(skyLine + h * 0.3), w * 0.055, 0, PI * 2); g.fill();
    });
    // the far hill, the meadow, the path: cut layers with pale lips (a printed collage page)
    P.layer((g) => {
      g.beginPath(); g.moveTo(x0, skyLine);
      for (let i = 0; i <= 22; i += 1) {
        const t = i / 22;
        g.lineTo(x0 + w * t, skyLine + Math.sin(t * 2.6 + 0.4) * h * 0.055 + h * 0.03);
      }
      g.lineTo(x1, yb); g.lineTo(x0, yb); g.closePath(); g.fill();
    }, P2.mix(C.grassPale, C.leafC, 0.45), { lip: 0.8, shadow: 0.8, depth: 0.85 });
    P.layer((g) => blocks(g, [[x0, yb, x1, skyLine - h * 0.02]]), C.grass, { lip: 0.7, shadow: 0.7, depth: 0.85 });
    P.layer((g) => {
      g.beginPath();
      ribbon(PATH_PTS.map(([x, z]) => [x, -z]), () => 0.78, r, 0.12).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath(); g.fill();
    }, C.path, { lip: 0.75, shadow: 0.55, depth: 0.6 });
    // ---- the cottage: plaster, dark frame, tiled roof, dark door, two warm windows, chimney
    const hw = w * 0.3, hh = h * 0.15, hx = x0 + w * 0.5, hy = yb + h * 0.26;
    P.layer((g) => blocks(g, [[hx, hy, hx + hw, hy + hh]]), C.wall, { lip: 0.85, shadow: 0.85, depth: 0.9 });
    P.layer((g) => blocks(g, [[hx - hw * 0.06, hy + hh, hx + hw * 1.06, hy + hh + hh * 0.4]]), C.roof, { lip: 0.9, shadow: 0.85, depth: 0.9 });
    P.layer((g) => blocks(g, [[hx - hw * 0.1, hy + hh + hh * 0.36, hx + hw * 1.1, hy + hh + hh * 0.46]]), C.roofDeep,
      { lip: 0.8, shadow: 0.7, depth: 0.7 });
    P.layer((g) => blocks(g, [[hx + hw * 0.68, hy + hh * 0.6, hx + hw * 0.78, hy + hh * 1.5]]), C.stone, { lip: 0.7, shadow: 0.7, depth: 0.75 });
    P.draw((g) => {
      // roof tile rows + timber frame + openings
      g.fillStyle = P2.rgba(C.roofDeep, 0.5);
      for (let i = 0; i < 6; i += 1) g.fillRect(q(hx - hw * 0.04), q(hy + hh + hh * 0.4 * i / 6), q(hx + hw * 1.04) - q(hx), PXC * 0.9);
      g.fillStyle = P2.rgba(C.timber, 0.92);
      for (const fx of [0.02, 0.48, 0.98]) g.fillRect(q(hx + hw * fx - PXC * 0.9), q(hy), PXC * 1.8, q(hy + hh) - q(hy));
      g.fillRect(q(hx), q(hy + hh * 0.5), q(hx + hw) - q(hx), PXC * 1.6);
      g.fillStyle = P2.rgba(C.timberDark, 0.95); blocks(g, [[hx + hw * 0.38, hy, hx + hw * 0.52, hy + hh * 0.46]]);
      g.fillStyle = P2.rgba(C.window, 1);
      blocks(g, [[hx + hw * 0.12, hy + hh * 0.16, hx + hw * 0.3, hy + hh * 0.36],
        [hx + hw * 0.62, hy + hh * 0.16, hx + hw * 0.8, hy + hh * 0.36]]);
      g.fillStyle = P2.rgba(C.timberDark, 0.9);
      g.fillRect(q(hx + hw * 0.2), q(hy + hh * 0.16), PXC, q(hy + hh * 0.36) - q(hy + hh * 0.16));
      g.fillRect(q(hx + hw * 0.7), q(hy + hh * 0.16), PXC, q(hy + hh * 0.36) - q(hy + hh * 0.16));
      // a climbing rose on the wall and grass at the foot
      g.strokeStyle = P2.rgba(C.leafC, 0.9); g.lineWidth = PXC * 1.2;
      g.beginPath(); g.moveTo(q(hx + hw * 0.58), q(hy));
      g.bezierCurveTo(q(hx + hw * 0.62), q(hy + hh * 0.4), q(hx + hw * 0.54), q(hy + hh * 0.7), q(hx + hw * 0.6), q(hy + hh * 0.95)); g.stroke();
      g.fillStyle = P2.rgba(C.bloomA, 1);
      for (let i = 0; i < 4; i += 1) g.fillRect(q(hx + hw * (0.56 + (i % 2) * 0.06)), q(hy + hh * (0.3 + i * 0.17)), PXC * 1.8, PXC * 1.8);
    });
    // ---- two trees, a fence, beds, a barrow, cranes, flowers
    P.layer((g) => {
      g.beginPath(); g.ellipse(hx - hw * 0.9, hy + hh * 1.35, hw * 0.36, hh * 1.6, 0, 0, PI * 2); g.fill();
      g.beginPath(); g.ellipse(hx + hw * 1.45, hy + hh * 1.0, hw * 0.28, hh * 1.25, 0, 0, PI * 2); g.fill();
    }, P2.mix(C.leafA, C.leafC, 0.4), { lip: 0.8, shadow: 0.8, depth: 0.85 });
    P.draw((g) => {
      g.fillStyle = P2.rgba(C.leafPale, 0.7);
      for (let i = 0; i < 26; i += 1) {
        const x = hx - hw * 0.9 + (r() - 0.5) * hw * 0.7, y = hy + hh * 1.35 + (r() - 0.5) * hh * 3.0;
        g.fillRect(q(x), q(y), PXC * 1.6, PXC * 0.9);
      }
      g.fillStyle = P2.rgba(C.bloomA, 0.95);
      for (let i = 0; i < 6; i += 1) g.fillRect(q(hx - hw * 0.9 + (r() - 0.5) * hw * 0.6), q(hy + hh * 0.9 + r() * hh * 1.6), PXC * 1.6, PXC * 1.6);
      // fence pickets along the back, left of the cottage
      g.fillStyle = P2.rgba(P2.mix(C.straw, C.wall, 0.35), 0.95);
      for (let i = 0; i < 9; i += 1) {
        const fx = x0 + w * (0.06 + i * 0.043);
        g.fillRect(q(fx), q(skyLine - h * 0.1), PXC * 2.2, q(h * 0.09));
      }
      g.fillRect(q(x0 + w * 0.06), q(skyLine - h * 0.07), q(w * 0.38), PXC * 1.2);
      // beds with furrows, near the front
      for (let i = 0; i < 3; i += 1) {
        const bx = x0 + w * (0.14 + i * 0.13), by = yb + h * (0.1 + i * 0.05);
        g.fillStyle = P2.rgba(C.soilDeep, 0.95); blocks(g, [[bx, by, bx + w * 0.1, by + h * 0.055]]);
        g.fillStyle = P2.rgba(C.soil, 0.8);
        for (let k = 0; k < 3; k += 1) g.fillRect(q(bx + w * 0.008), q(by + h * 0.012 + k * h * 0.016), q(w * 0.084), PXC * 0.8);
        g.fillStyle = P2.rgba(C.leafB, 1);
        for (let k = 0; k < 4; k += 1) g.fillRect(q(bx + w * (0.012 + k * 0.024)), q(by + h * 0.055), PXC * 1.8, PXC * 1.8);
      }
      // a wheelbarrow at the path's bend
      const wx = x0 + w * 0.42, wy = yb + h * 0.2;
      g.fillStyle = P2.rgba(C.timber, 1); blocks(g, [[wx, wy, wx + w * 0.075, wy + h * 0.045]]);
      g.fillStyle = P2.rgba(P2.mix(C.straw, C.ink, 0.2), 1);
      g.beginPath(); g.arc(q(wx + w * 0.02), q(wy + h * 0.01), w * 0.016, 0, PI * 2); g.fill();
      g.fillStyle = P2.rgba(C.leafB, 1); blocks(g, [[wx + w * 0.01, wy + h * 0.045, wx + w * 0.07, wy + h * 0.075]]);
      // flowers and grass scattered over the meadow
      const cols = [C.bloomA, C.bloomB, C.bloomC, C.bloomW];
      for (let i = 0; i < 46; i += 1) {
        const x = x0 + r() * w, y = yb + r() * (skyLine - yb - h * 0.02);
        g.fillStyle = P2.rgba(cols[Math.floor(r() * 4)], 0.9);
        g.fillRect(q(x), q(y), PXC * 1.6, PXC * 1.6);
      }
      g.strokeStyle = P2.rgba(C.grassDeep, 0.8); g.lineWidth = PXC;
      for (let i = 0; i < 60; i += 1) {
        const x = x0 + r() * w, y = yb + r() * (skyLine - yb - h * 0.02);
        g.beginPath(); g.moveTo(q(x), q(y)); g.lineTo(q(x + (r() - 0.5) * 0.12), q(y + 0.14 + r() * 0.1)); g.stroke();
      }
      // three cranes over the page (the flat twins of the ones that fly)
      g.fillStyle = P2.rgba(C.crane, 1);
      for (const [cx, cy, s] of [[x0 + w * 0.24, skyLine + h * 0.22, 1], [x0 + w * 0.36, skyLine + h * 0.3, 0.8], [x0 + w * 0.15, skyLine + h * 0.34, 0.7]]) {
        blocks(g, [[cx - PXC * 4 * s, cy, cx + PXC * 4 * s, cy + PXC * 1.6 * s],
          [cx - PXC * 1.4 * s, cy + PXC * 1.6 * s, cx + PXC * 1.4 * s, cy + PXC * 4.4 * s]]);
        g.fillStyle = P2.rgba(C.craneShade, 0.8);
        g.fillRect(q(cx - PXC * 1.2 * s), q(cy + PXC * 1.2 * s), PXC * 2.4 * s, PXC * 0.9 * s);
        g.fillStyle = P2.rgba(C.crane, 1);
      }
    });
    P.innerShade(C.pageShade, { alpha: 0.16, blurPx: 16 });
  };
}

// -------------------------------------------------------------------------------------------------------
// 7. the book: back board, page block, spread, cover and flyleaf on spine creases
// -------------------------------------------------------------------------------------------------------
const book = new T.Group();
scene.add(book);
const rectPts = (x0, x1, z0, z1) => [[x0, -z1], [x1, -z1], [x1, -z0], [x0, -z0]];

// back board (a printed cloth slab): top face + the two faces the camera can see
book.add(flatCard(rectPts(BOARD_X0, BOARD_X1, BOARD_Z0, BOARD_Z1),
  paintBoard({ seed: 21, inset: 0.24, boss: false }), { y: BOARD_T - 0.06, seed: 21, pxPerUnit: 34 }));
book.add(sideCard(BOARD_X1 - BOARD_X0, BOARD_T - 0.02, paintBoard({ seed: 22, inset: 0.04, boss: false, rule: false }),
  { x: (BOARD_X0 + BOARD_X1) / 2, y: 0.01, z: BOARD_Z1, dir: 'front', seed: 22, pxPerUnit: 22 }));
book.add(sideCard(BOARD_Z1 - BOARD_Z0, BOARD_T - 0.02, paintBoard({ seed: 23, inset: 0.04, boss: false, rule: false }),
  { x: BOARD_X1, y: 0.01, z: (BOARD_Z0 + BOARD_Z1) / 2, dir: 'right', seed: 23, pxPerUnit: 22 }));

// page block: fore-edge printed as cream sheets, the top card is the spread
book.add(sideCard(BLK_X1 - BLK_X0, BLOCK_H, paintPageEdge(31), { x: (BLK_X0 + BLK_X1) / 2, y: BLK_Y0, z: BLK_Z1, dir: 'front', seed: 31 }));
book.add(sideCard(BLK_Z1 - BLK_Z0, BLOCK_H, paintPageEdge(32), { x: BLK_X1, y: BLK_Y0, z: (BLK_Z0 + BLK_Z1) / 2, dir: 'right', seed: 32 }));
book.add(sideCard(BLK_Z1 - BLK_Z0, BLOCK_H, paintPageEdge(33, { gilt: false }), { x: BLK_X1, y: BLK_Y0, z: (BLK_Z0 + BLK_Z1) / 2, dir: 'left', seed: 33 }));
book.add(sideCard(BLK_X1 - BLK_X0, BLOCK_H, paintPageEdge(34, { gilt: false }), { x: (BLK_X0 + BLK_X1) / 2, y: BLK_Y0, z: BLK_Z0, dir: 'back', seed: 34 }));
book.add(flatCard(rectPts(BLK_X0, BLK_X1, BLK_Z0, BLK_Z1), paintSpread(), { y: BLK_Y1 - 0.06, seed: 41, pxPerUnit: 62, thickness: 0.06 }));

// the stage: every pop-up piece stands on the spread
const stage = new T.Group();
stage.position.set(0, STAGE_Y, 0);
scene.add(stage);

// cover on the spine crease
const COVER_W = BLK_X1 - BLK_X0 + 1.16, COVER_D = BLK_Z1 - BLK_Z0 + 1.16;
const cover = new T.Group();
cover.position.set(0, 1.20, 0);
const coverLay = new T.Group();
coverLay.rotation.x = -PI / 2;
const coverCard = makeCard([[0, -COVER_D / 2], [COVER_W, -COVER_D / 2], [COVER_W, COVER_D / 2], [0, COVER_D / 2]], {
  paint: paintCover(), back: paintPastedown(), paper: H.paper, thickness: 0.2, edgeWidth: 0.07,
  pxPerUnit: 54, seed: 51, folds: ['left'], backRes: 0.8,
});
coverCard.position.x = BLK_X0 - 0.06;
coverLay.add(coverCard);
cover.add(coverLay);
book.add(cover);

// flyleaf on the gutter crease (its back carries the flat print of the village)
const LEAF_W = BLK_X1 - BLK_X0 - 0.18, LEAF_D = BLK_Z1 - BLK_Z0 - 0.34;
const leaf = new T.Group();
leaf.position.set(0, 1.07, 0);
const leafLay = new T.Group();
leafLay.rotation.x = -PI / 2;
const leafCard = makeCard([[0, -LEAF_D / 2], [LEAF_W, -LEAF_D / 2], [LEAF_W, LEAF_D / 2], [0, LEAF_D / 2]], {
  paint: (P) => {     // the leaf's face (seen only while it turns): cream with a small printed ornament
    P.gradient(C.page, C.pageWarm, 0.5); P.felt(0.65);
    P.draw((g) => {
      const { box } = P, cx = (box.x0 + box.x1) / 2, cy = box.y1 - 1.7;
      g.fillStyle = P2.rgba(C.moss, 0.85);
      for (const [dx, s] of [[-0.42, 0.2], [0, 0.28], [0.42, 0.18]]) blocks(g, [[cx + dx - s, cy - s, cx + dx + s, cy + s]]);
      g.fillStyle = P2.rgba(C.bloomA, 0.8);
      for (const dx of [-0.42, 0, 0.42]) blocks(g, [[cx + dx - PXC * 1.6, cy + PXC * 1.8, cx + dx + PXC * 1.6, cy + PXC * 5]]);
      // a small printed vignette in the middle of the leaf: the same village, drawn flat (the page before it rises)
      const vx = (box.x0 + box.x1) / 2, vy = box.y0 + box.h * 0.5, vw = Math.min(box.w * 0.46, 4.2), vh = vw * 0.62;
      g.save();
      g.beginPath(); g.ellipse(q(vx), q(vy), vw * 0.5, vh * 0.5, 0, 0, Math.PI * 2); g.clip();
      g.fillStyle = P2.rgba(C.pageWarm, 0.95); g.fillRect(vx - vw, vy - vh, vw * 2, vh * 2);
      g.fillStyle = P2.rgba(C.grassPale, 0.95); blocks(g, [[vx - vw * 0.5, vy - vh * 0.1, vx + vw * 0.5, vy + vh * 0.1]]);
      g.fillStyle = P2.rgba(C.grass, 0.98); blocks(g, [[vx - vw * 0.5, vy - vh * 0.5, vx + vw * 0.5, vy - vh * 0.02]]);
      g.fillStyle = C.wall; blocks(g, [[vx - vw * 0.06, vy - vh * 0.06, vx + vw * 0.2, vy + vh * 0.16]]);
      g.fillStyle = C.roof; blocks(g, [[vx - vw * 0.09, vy + vh * 0.16, vx + vw * 0.23, vy + vh * 0.26]]);
      g.fillStyle = P2.rgba(C.ink, 0.55); blocks(g, [[vx + vw * 0.04, vy + vh * 0.02, vx + vw * 0.1, vy + vh * 0.1]]);
      g.fillStyle = P2.rgba(C.leafA, 0.98);
      blocks(g, [[vx - vw * 0.3, vy - vh * 0.02, vx - vw * 0.14, vy + vh * 0.2], [vx - vw * 0.2, vy + vh * 0.05, vx - vw * 0.09, vy + vh * 0.16]]);
      g.fillStyle = P2.rgba(C.crane, 0.98);
      const craneAt = [[vx - vw * 0.16, vy + vh * 0.34], [vx - vw * 0.02, vy + vh * 0.42], [vx + vw * 0.14, vy + vh * 0.32]];
      for (const [cxx, cyy] of craneAt) {
        blocks(g, [[cxx - PXC * 3.2, cyy, cxx + PXC * 3.2, cyy + PXC * 1.4], [cxx - PXC * 1.1, cyy + PXC * 1.4, cxx + PXC * 1.1, cyy + PXC * 3.6]]);
      }
      g.restore();
      g.strokeStyle = P2.rgba(C.moss, 0.9); g.lineWidth = PXC * 1.6;
      g.beginPath(); g.ellipse(q(vx), q(vy), vw * 0.5, vh * 0.5, 0, 0, Math.PI * 2); g.stroke();
    });
    P.innerShade(C.pageShade, { alpha: 0.14, blurPx: 16 });
  },
  back: paintSheetBack(), paper: H.paper, thickness: 0.05, edgeWidth: 0.04, pxPerUnit: 56, seed: 61,
  folds: ['left'], backRes: 0.85,
});
leafCard.position.x = BLK_X0 + 0.06;
leafLay.add(leafCard);
leaf.add(leafLay);
book.add(leaf);

// -------------------------------------------------------------------------------------------------------
// 8. prints: the village's own pieces (pixel-print layers inside chunky cut silhouettes)
// -------------------------------------------------------------------------------------------------------
const shape = P2.shape;

/** Lit window: frame, sage shutters, panes marked for the glow map, and a flower box. */
function paintWindow(P, x, y, w, h, { shutters = true, box = true, seed = 1 } = {}) {
  const { r } = P, fr = w * 0.14, frame = C.timberDark, trim = C.leafC;
  P.layer((g) => {
    const o = [];
    if (shutters) {
      o.push([x - w / 2 - fr - w * 0.42, y - fr, x - w / 2 - fr - w * 0.04, y + h + fr]);
      o.push([x + w / 2 + fr + w * 0.04, y - fr, x + w / 2 + fr + w * 0.42, y + h + fr]);
    }
    o.push([x - w / 2 - fr, y - fr, x + w / 2 + fr, y + h + fr]);
    blocks(g, o);
  }, trim, { lip: 0.7, shadow: 0.7, depth: 0.7 });
  P.draw((g) => {
    g.fillStyle = frame; blocks(g, [[x - w / 2, y, x + w / 2, y + h]]);
    const gr = g.createRadialGradient(x, y + h * 0.4, 0, x, y + h * 0.4, w * 0.8);
    gr.addColorStop(0, P2.rgba('#fff2cf', 1)); gr.addColorStop(1, P2.rgba(C.window, 1));
    g.fillStyle = gr; blocks(g, [[x - w / 2 + PXC, y + PXC, x + w / 2 - PXC, y + h - PXC]]);
    g.fillStyle = frame;
    g.fillRect(q(x - PXC * 0.7), q(y), PXC * 1.4, q(h));
    g.fillRect(q(x - w / 2), q(y + h * 0.5 - PXC * 0.7), q(w), PXC * 1.4);
    if (box) {
      g.fillStyle = P2.rgba(C.soilDeep, 0.95); blocks(g, [[x - w * 0.7, y - fr - h * 0.3, x + w * 0.7, y - fr]]);
      g.fillStyle = P2.rgba(C.leafB, 0.95);
      for (let i = 0; i < 4; i += 1) blocks(g, [[x - w * 0.55 + i * w * 0.36, y - fr - h * 0.06, x - w * 0.42 + i * w * 0.36, y + h * 0.12]]);
      g.fillStyle = P2.rgba(C.bloomA, 0.95);
      for (let i = 0; i < 3; i += 1) {
        const bx = x - w * 0.4 + i * w * 0.4;
        blocks(g, [[bx - PXC * 1.6, y + h * 0.02, bx + PXC * 1.6, y + h * 0.14]]);
      }
    }
  });
  P.glow((g) => { g.fillRect(x - w / 2 + PXC * 1.5, y + PXC * 1.5, w - PXC * 3, h * 0.44); });
}

/** Arched plank door with a pale frame, plank lines and a brass knob. */
function paintDoor(P, dx, dw, dh) {
  P.layer((g) => {
    g.beginPath(); g.moveTo(dx - dw / 2, 0); g.lineTo(dx - dw / 2, dh - dw / 2);
    g.arc(dx, dh - dw / 2, dw / 2, PI, 0, true); g.lineTo(dx + dw / 2, 0); g.closePath(); g.fill();
  }, C.timber, { lip: 0.7, shadow: 0.75, depth: 0.75, rim: 0.35 });
  P.draw((g) => {
    g.fillStyle = P2.rgba(C.timberDark, 0.7);
    for (const f of [-0.24, 0, 0.24]) {
      g.fillRect(q(dx + f * dw), 0, PXC, q(dh - dw * 0.2));
    }
    g.fillStyle = P2.rgba(C.gilt, 0.9);
    blocks(g, [[dx + dw * 0.22, dh * 0.42, dx + dw * 0.22 + PXC * 2, dh * 0.42 + PXC * 2]]);
    g.fillStyle = P2.rgba(C.straw, 0.5);
    blocks(g, [[dx - dw / 2 - PXC * 3, 0, dx - dw / 2 - PXC, q(dh * 0.94)]]);
  });
}

/** Cottage's timber-framed front: plaster, stone plinth, beams, two lit windows with flower boxes, a door. */
function paintCottageFront({ seed = 3, windows = 2 } = {}) {
  return (P) => {
    const { box, r } = P, wallH = box.h;
    P.gradient(C.wall, C.wallDeep, 0.5); P.felt(0.85);
    P.draw((g) => {
      const rr = P2.rng(seed), o = [];
      g.save(); g.globalAlpha = 0.34; g.fillStyle = C.wallPale;
      for (let i = 0; i < 16; i += 1) {
        const x = box.x0 + rr() * box.w, y = box.y0 + rr() * box.h, w = 0.4 + rr() * 1.1, h = 0.3 + rr() * 0.7;
        o.push([x, y, x + w, y + h]);
      }
      blocks(g, o); g.restore();
      inkHatch(g, box.x0, box.y0 + 0.5, box.x1, box.y1, P2.rgba(C.wallDeep, 0.9), 130, { len: 0.16, alpha: 0.4, seed: seed + 7, ang: -0.4 });
    });
    P.layer((g) => blocks(g, [[box.x0, box.y0, box.x1, box.y0 + 0.44]]), C.stone, { lip: 0.7, shadow: 0.75, depth: 0.75 });
    P.draw((g) => {
      const rr = P2.rng(seed + 2);
      g.fillStyle = P2.rgba(C.stoneDeep, 0.55);
      for (let x = box.x0; x < box.x1; x += 0.66) {
        g.fillRect(q(x), q(box.y0 + 0.05), PXC * 1.2, 0.34);
        g.fillRect(q(x + 0.33), q(box.y0 + 0.28), PXC * 1.2, 0.12);
      }
      g.fillStyle = P2.rgba(C.wallDeep, 0.5); g.fillRect(box.x0, q(box.y0 + 0.46), box.w, PXC);
      // the eave's shadow printed across the top of the wall (the roof overhangs it)
      const gr = g.createLinearGradient(0, box.y1, 0, box.y1 - 0.5);
      gr.addColorStop(0, P2.rgba(C.timberDark, 0.55)); gr.addColorStop(1, P2.rgba(C.timberDark, 0));
      g.fillStyle = gr; g.fillRect(box.x0, box.y1 - 0.5, box.w, 0.5);
    });
    P.layer((g) => {
      const t = PXC * 2.4, o = [];
      o.push([box.x0, box.y0 + 0.44, box.x0 + t, box.y1]);
      o.push([box.x1 - t, box.y0 + 0.44, box.x1, box.y1]);
      o.push([box.x0, box.y1 - t * 1.2, box.x1, box.y1]);
      o.push([box.x0, box.y0 + wallH * 0.52, box.x1, box.y0 + wallH * 0.52 + t * 0.9]);
      blocks(g, o);
      for (const [ax, bx] of [[box.x0 + t, box.x0 + box.w * 0.2], [box.x1 - t, box.x1 - box.w * 0.2]]) {
        pixelLine(g, ax, box.y0 + wallH * 0.52, bx, box.y1 - t * 1.2, 2.2);
      }
    }, C.timber, { lip: 0.8, shadow: 0.8, depth: 0.85 });
    const ww = box.w * 0.15, wh = wallH * 0.26, fy = wallH * 0.28;
    const xs = windows === 1 ? [box.x0 + box.w * 0.32] : [box.x0 + box.w * 0.19, box.x0 + box.w * 0.81];
    for (const x of xs) paintWindow(P, x, fy, ww, wh, { seed });
    const dw = box.w * 0.17, dh = wallH * 0.46;
    paintDoor(P, box.x0 + box.w * 0.5, dw, dh);
    P.draw((g) => {
      const cx = box.x0 + box.w * 0.36;
      g.strokeStyle = P2.rgba(C.leafC, 0.85); g.lineWidth = PXC; g.lineCap = 'round';
      g.beginPath(); g.moveTo(cx, 0);
      g.bezierCurveTo(cx + 0.3, wallH * 0.3, cx - 0.35, wallH * 0.6, cx + 0.1, wallH * 0.86); g.stroke();
      g.fillStyle = P2.rgba(C.leafA, 0.95);
      for (let i = 0; i < 6; i += 1) {
        const t = 0.1 + i * 0.14, y = wallH * t * 0.86, dx = Math.sin(i * 2.1) * 0.26;
        blocks(g, [[cx + dx, y, cx + dx + 0.22, y + 0.16]]);
      }
      g.fillStyle = P2.rgba(C.bloomA, 0.95);
      for (let i = 0; i < 4; i += 1) {
        const t = 0.2 + i * 0.18, y = wallH * t * 0.86, dx = Math.sin(i * 1.7) * 0.2;
        blocks(g, [[cx + dx, y, cx + dx + PXC * 1.8, y + PXC * 1.8]]);
      }
    });
    P.innerShade(C.wallDeep, { alpha: 0.3, blurPx: 12 });
  };
}

/** Gable end: plaster, timber Y, a round vent window. */
function paintCottageGable({ wallH = 3.05, seed = 5 } = {}) {
  return (P) => {
    const { box } = P;
    P.gradient(C.wall, C.wallDeep, 0.5); P.felt(0.85);
    P.layer((g) => {
      const t = PXC * 2.4, o = [];
      o.push([box.x0, box.y0, box.x0 + t, Math.min(box.y1, wallH)]);
      o.push([box.x1 - t, box.y0, box.x1, Math.min(box.y1, wallH)]);
      o.push([box.x0, Math.min(box.y1, wallH) - t, box.x1, Math.min(box.y1, wallH)]);
      blocks(g, o);
      const cx = (box.x0 + box.x1) / 2;
      pixelLine(g, cx, Math.min(box.y1, wallH), cx, box.y1 - 0.1, 2.2);
      pixelLine(g, box.x0 + t, Math.min(box.y1, wallH) + 0.1, cx, box.y1 - 0.35, 1.9);
      pixelLine(g, box.x1 - t, Math.min(box.y1, wallH) + 0.1, cx, box.y1 - 0.35, 1.9);
    }, C.timber, { lip: 0.8, shadow: 0.8, depth: 0.8 });
    P.layer((g) => blocks(g, [[box.x0, box.y0, box.x1, box.y0 + 0.34]]), C.stone, { lip: 0.6, shadow: 0.7, depth: 0.7 });
    const cy = Math.min(box.y1, wallH) + (box.y1 - wallH) * 0.42;
    P.draw((g) => {
      g.fillStyle = C.timberDark;
      g.beginPath(); g.arc(q((box.x0 + box.x1) / 2), q(cy), 0.24, 0, PI * 2); g.fill();
      g.fillStyle = P2.rgba(C.window, 0.95);
      g.beginPath(); g.arc(q((box.x0 + box.x1) / 2), q(cy), 0.16, 0, PI * 2); g.fill();
    });
    P.glow((g) => { g.beginPath(); g.arc(q((box.x0 + box.x1) / 2), q(cy), 0.16, 0, PI * 2); g.fill(); });
    P.innerShade(C.wallDeep, { alpha: 0.3, blurPx: 10 });
  };
}

/** Terracotta roof slope: pixel tile courses, each a cut layer with a pale lower lip; moss specks at the eave. */
function paintRoofTiles({ seed = 7, course = 0.46 } = {}) {
  return (P) => {
    const { box, r } = P;
    P.gradient(C.roof, C.roofDeep, 0.55); P.felt(0.7);
    const n = Math.max(3, Math.round(box.h / course));
    const rr = P2.rng(seed);
    for (let i = 0; i < n; i += 1) {
      const y0 = box.y0 + box.h * (i / n), y1 = box.y0 + box.h * ((i + 1) / n);
      const tone = [C.roof, P2.shade(C.roof, 0.06), P2.shade(C.roof, -0.07)][i % 3];
      P.layer((g) => {
        const o = [];
        const tw = 0.52;
        for (let x = box.x0 - tw * 0.5 + ((i % 2) ? tw * 0.5 : 0); x < box.x1; x += tw) {
          o.push([x + PXC * 0.4, y0, x + tw - PXC * 0.4, y1 - PXC * (0.6 + rr() * 0.5)]);
        }
        blocks(g, o);
      }, tone, { lip: 0.55, shadow: 0.6, depth: 0.55 });
      P.draw((g) => {
        g.fillStyle = P2.rgba(C.roofDeep, 0.7);
        for (let x = box.x0 + ((i % 2) ? 0.26 : 0); x < box.x1; x += 0.52) {
          g.fillRect(q(x), q(y0), PXC * 1.4, q(y1 - y0));
          g.fillRect(q(x + 0.26), q(y0 + (y1 - y0) * 0.5), PXC * 0.9, q(y1 - y0) * 0.5);
        }
        g.fillStyle = P2.rgba(C.roofDeep, 0.45);
        g.fillRect(box.x0, q(y1 - PXC * 1.4), box.w, PXC * 1.4);
      });
    }
    P.layer((g) => blocks(g, [[box.x0 - 1, box.y1 - box.h * 0.06, box.x1 + 1, box.y1]]), P2.shade(C.roofDeep, -0.12),
      { lip: 0.8, shadow: 0.7, depth: 0.7 });
    P.draw((g) => {
      g.fillStyle = P2.rgba(C.moss, 0.5);
      const o = [];
      for (let i = 0; i < 12; i += 1) {
        const x = box.x0 + rr() * box.w, y = box.y0 + rr() * box.h * 0.12;
        o.push([x, y, x + 0.14 + rr() * 0.2, y + 0.1]);
      }
      blocks(g, o);
    });
    P.innerShade(P2.shade(C.roofDeep, -0.4), { alpha: 0.26, blurPx: 10 });
  };
}

// -------------------------------------------------------------------------------------------------------
// 9. plants, ground cover and props
// -------------------------------------------------------------------------------------------------------
/** Orchard tree, printed: crown sheet, fat branches, big leaves in two greens + a warm accent, apples. */
function paintTree({ seed = 1, apples = 10, leafScale = 1 } = {}) {
  return (P) => {
    const { box, r } = P, cx = (box.x0 + box.x1) / 2, cy = box.y0 + box.h * 0.62;
    const rx = box.w * 0.47, ry = box.h * 0.34;
    P.gradient(C.leafA, C.leafC, 0.62); P.felt(0.9);
    P.layer((g) => {
      P2.fillLimb(g, cx, box.y0 - 0.1, cx + 0.1, cy - ry * 0.4, cx, cy + 0.2, box.w * 0.1, box.w * 0.055, 10);
      for (let i = 0; i < 4; i += 1) {
        const a = -1.9 + i * 0.62;
        P2.fillLimb(g, cx, cy - ry * 0.3, cx + Math.cos(a) * rx * 0.4, cy + Math.sin(a) * ry * 0.55,
          cx + Math.cos(a) * rx * 0.78, cy + Math.sin(a) * ry * 0.72, box.w * 0.05, box.w * 0.022, 8);
      }
    }, C.timber, { lip: 0.6, shadow: 0.8, depth: 0.85 });
    const tones = [[C.leafB, 0.5], [P2.shade(C.leafA, 0.1), 0.32], [C.leafPale, 0.18]];
    for (const [col, frac] of tones) {
      P.layer((g) => {
        const n = Math.round(24 * frac * 3 * leafScale);
        for (let i = 0; i < n; i += 1) {
          const a = r() * PI * 2, rad = 0.35 + r() * 0.62;
          const x = cx + Math.cos(a) * rx * rad, y = cy + Math.sin(a) * ry * rad;
          P2.fillLeaf(g, x, y, box.w * (0.11 + r() * 0.05), a + 1.57 + (r() - 0.5) * 0.9, 0.34);
        }
      }, col, { lip: 0.55, shadow: 0.6, depth: 0.6 });
    }
    if (apples) {
      P.layer((g) => {
        const o = [];
        for (let i = 0; i < apples; i += 1) {
          const a = r() * PI * 2, rad = 0.3 + r() * 0.55;
          const x = cx + Math.cos(a) * rx * rad, y = cy + Math.sin(a) * ry * rad, s = PXC * (1.5 + r());
          o.push([x - s, y - s, x + s, y + s]);
        }
        blocks(g, o);
      }, C.bloomA, { lip: 0.5, shadow: 0.55, depth: 0.5 });
    }
    P.draw((g) => {
      g.save(); g.globalAlpha = 0.34; g.fillStyle = C.leafC;
      blocks(g, ditherRects(cx - rx, box.y0, cx + rx, cy - ry * 0.2)); g.restore();
      inkHatch(g, cx - rx, cy - ry, cx + rx, cy + ry, P2.rgba(C.leafPale, 0.9), 60, { len: 0.2, alpha: 0.35, seed: seed + 11, ang: 0.7 });
    });
    P.innerShade(C.leafC, { alpha: 0.3, blurPx: 12 });
  };
}

/** Pine silhouette: a sawtooth of tiers on a stub trunk. */
function pinePts(r, { w = 3.2, h = 5.0, tiers = 4 } = {}) {
  const left = [], right = [];
  for (let i = 0; i < tiers; i += 1) {
    const y0 = h * (0.1 + 0.78 * i / tiers), y1 = h * (0.1 + 0.78 * (i + 1) / tiers);
    const wi = (w * 0.5) * (1 - 0.78 * i / tiers);
    left.push([-wi, y0], [-wi * 0.42, y1 - h * 0.01]);
    right.push([wi, y0], [wi * 0.42, y1 - h * 0.01]);
  }
  return [[-w * 0.055, 0], [w * 0.055, 0], ...right.reverse(), [0, h], ...left.reverse().slice(0, -1)];
}

/** Pine, printed: tier bands with pale cut edges, needle dashes, a bark stub. */
function paintPine({ seed = 2 } = {}) {
  return (P) => {
    const { box, r } = P;
    P.gradient(P2.mix(C.leafC, C.leafA, 0.4), C.leafC, 0.5); P.felt(0.85);
    P.layer((g) => {
      const o = [];
      for (let i = 0; i < 5; i += 1) {
        const y0 = box.y0 + box.h * (0.5 + i * 0.1), y1 = box.y0 + box.h * (0.62 + i * 0.1);
        o.push([box.x0 + box.w * (0.3 - i * 0.05), y0, box.x1 - box.w * (0.3 - i * 0.05), y1]);
      }
      blocks(g, o);
    }, C.leafB, { lip: 0.6, shadow: 0.7, depth: 0.7 });
    P.draw((g) => {
      g.strokeStyle = P2.rgba(C.leafPale, 0.5); g.lineWidth = PXC; g.lineCap = 'round';
      for (let i = 0; i < 70; i += 1) {
        const x = box.x0 + r() * box.w, y = box.y0 + box.h * (0.12 + r() * 0.8);
        g.beginPath(); g.moveTo(q(x), q(y)); g.lineTo(q(x - 0.14), q(y - 0.2)); g.stroke();
      }
      g.fillStyle = P2.rgba(C.timber, 0.9); blocks(g, [[box.x0 + box.w * 0.45, 0, box.x1 - box.w * 0.45, box.y0 + box.h * 0.16]]);
    });
    P.innerShade(C.leafC, { alpha: 0.34, blurPx: 12 });
  };
}

/** Bush / hedge, printed: darker body, lighter inner mound, sprigs, berries. */
function paintBush({ seed = 3, flowers = true, berry = C.bloomA } = {}) {
  return (P) => {
    const { box, r } = P;
    P.gradient(P2.mix(C.leafC, C.leafA, 0.5), C.leafC, 0.5); P.felt(0.85);
    P.layer((g) => {
      g.beginPath();
      g.ellipse((box.x0 + box.x1) / 2, box.y0 + box.h * 0.42, box.w * 0.36, box.h * 0.34, 0, 0, PI * 2);
      g.fill();
    }, P2.mix(C.leafA, C.leafB, 0.5), { lip: 0.7, shadow: 0.75, depth: 0.8, rim: 0.4 });
    P.draw((g) => {
      g.strokeStyle = P2.rgba(C.leafPale, 0.55); g.lineWidth = PXC; g.lineCap = 'round';
      for (let i = 0; i < 16; i += 1) {
        const x = box.x0 + 0.2 + r() * (box.w - 0.4), y = box.y0 + r() * box.h * 0.8;
        g.beginPath(); g.moveTo(q(x), q(y)); g.lineTo(q(x + (r() - 0.5) * 0.5), q(y + 0.28 + r() * 0.2)); g.stroke();
      }
    });
    if (flowers) {
      P.layer((g) => {
        const o = [];
        for (let i = 0; i < 9; i += 1) {
          const x = box.x0 + 0.25 + r() * (box.w - 0.5), y = box.y0 + 0.2 + r() * box.h * 0.66, s = PXC * (1.4 + r());
          o.push([x - s, y - s, x + s, y + s]);
        }
        blocks(g, o);
      }, berry, { lip: 0.5, shadow: 0.5, depth: 0.45 });
    }
    P.innerShade(C.leafC, { alpha: 0.3, blurPx: 10 });
  };
}

/** Comb-cut picket fence: the gaps are part of the outline (they run down to the rail). */
function fencePts({ w = 5.4, h = 1.5, n = 9, railH = 0.44 } = {}) {
  const step = w / n, pw = step * 0.62, half = w / 2;
  const pts = [[-half, 0], [half, 0], [half, railH]];
  for (let i = n - 1; i >= 0; i -= 1) {
    const x1 = -half + step * (i + 1) - step * 0.19;
    const x0 = x1 - pw;
    pts.push([x1, railH], [x1, h], [x0, h], [x0, railH]);
  }
  pts.push([-half, railH]);
  return pts;
}
function paintFence({ seed = 4 } = {}) {
  return (P) => {
    const { box, r } = P;
    P.gradient(P2.mix(C.straw, C.wall, 0.35), P2.mix(C.straw, C.timber, 0.3), 0.5); P.felt(0.8);
    P.layer((g) => {
      const o = [];
      const n = Math.max(4, Math.round(box.w / 0.62));
      for (let i = 0; i < n; i += 1) {
        const x = box.x0 + box.w * (i + 0.5) / n;
        o.push([x - box.w / n * 0.085, box.y0 + 0.1, x + box.w / n * 0.085, box.y1]);
      }
      o.push([box.x0, box.y0 + 0.02, box.x1, box.y0 + 0.16]);
      blocks(g, o);
    }, P2.rgba(C.timber, 0.55), { lip: 0.5, shadow: 0.55, depth: 0.5 });
    P.draw((g) => {
      g.fillStyle = P2.rgba(C.straw, 0.5);
      for (let i = 0; i < 7; i += 1) {
        const y = box.y0 + box.h * (0.1 + i * 0.09);
        g.fillRect(box.x0, q(y), box.w, PXC * 0.7);
      }
      g.fillStyle = P2.rgba(C.page, 0.65);
      for (let i = 0; i < 4; i += 1) {
        const x = box.x0 + box.w * (0.15 + i * 0.24);
        g.fillRect(q(x), q(box.y1 - 0.12), PXC * 2, PXC * 2);
      }
    });
    P.innerShade(C.timber, { alpha: 0.26, blurPx: 8 });
  };
}

/** Cabbage / lettuce rosette: a wobbly dome with fat outer leaves and a pale heart. */
function paintCrop({ seed = 5, kind = 'cabbage' } = {}) {
  return (P) => {
    const { box, r } = P;
    const cx = (box.x0 + box.x1) / 2;
    P.gradient(C.leafB, C.leafC, 0.6); P.felt(0.8);
    P.layer((g) => {
      const n = 6;
      for (let i = 0; i < n; i += 1) {
        const a = -PI / 2 + (i - (n - 1) / 2) * 0.44;
        P2.fillLeaf(g, cx + Math.cos(a) * box.w * 0.2, box.y0 + box.h * (0.34 + Math.sin(a) * 0.1),
          box.h * (0.4 + r() * 0.1), a + PI / 2, 0.5);
      }
    }, P2.mix(C.leafA, C.leafB, 0.45), { lip: 0.6, shadow: 0.7, depth: 0.65 });
    P.layer((g) => {
      g.beginPath(); g.ellipse(cx, box.y0 + box.h * 0.5, box.w * 0.17, box.h * 0.17, 0, 0, PI * 2); g.fill();
    }, kind === 'cabbage' ? C.leafPale : C.bloomW, { lip: 0.6, shadow: 0.5, depth: 0.5 });
    P.draw((g) => {
      g.strokeStyle = P2.rgba(C.leafC, 0.6); g.lineWidth = PXC;
      for (let i = 0; i < 5; i += 1) {
        const a = -1.2 + i * 0.6;
        g.beginPath(); g.moveTo(cx, box.y0 + box.h * 0.45);
        g.lineTo(cx + Math.cos(a) * box.w * 0.36, box.y0 + box.h * (0.45 + Math.sin(a) * 0.3)); g.stroke();
      }
    });
    P.innerShade(C.leafC, { alpha: 0.28, blurPx: 8 });
  };
}

/** Grass tuft: four fat blades, a paler root. */
function paintGrass({ seed = 7 } = {}) {
  return (P) => {
    const { box, r } = P;
    P.gradient(C.grass, C.grassDeep, 0.5); P.felt(0.7);
    P.layer((g) => {
      for (let i = 0; i < 4; i += 1) {
        const x = box.x0 + box.w * (0.18 + i * 0.21), a = -PI / 2 + (i - 1.5) * 0.34;
        P2.fillLeaf(g, x, box.y0 + box.h * 0.42, box.h * 0.56, a, 0.42);
      }
    }, P2.mix(C.grass, C.grassPale, 0.35), { lip: 0.6, shadow: 0.6, depth: 0.6 });
    P.draw((g) => {
      g.fillStyle = P2.rgba(C.grassDeep, 0.5);
      blocks(g, [[box.x0 + box.w * 0.3, box.y0, box.x0 + box.w * 0.7, box.y0 + box.h * 0.2]]);
    });
  };
}

// -------------------------------------------------------------------------------------------------------
// 10. props: every one a single connected cut, printed part by part
// -------------------------------------------------------------------------------------------------------
const D2 = P2.draw2;

/** Wheelbarrow heaped with greens (a card: the garden's work left mid-task). */
const WHEELBARROW = P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(C.timber); D2.poly(g, [[-0.62, 0.5], [0.72, 0.72], [0.74, 1.14], [-0.58, 0.94]]);
  g.fillStyle = ink(P2.mix(C.straw, C.wall, 0.4)); D2.rect(g, 0.6, 0.68, 0.72, 0.1, 0.04);
  g.fillStyle = ink(C.timberDark); D2.poly(g, [[-0.5, 0], [-0.34, 0], [-0.4, 0.62], [-0.52, 0.62]]);
  D2.poly(g, [[0.2, 0], [0.34, 0], [0.42, 0.86], [0.3, 0.86]]);
  g.fillStyle = ink(C.leafB);
  D2.poly(g, [[-0.55, 0.94], [-0.2, 1.28], [0.15, 1.1], [0.4, 1.3], [0.62, 1.0], [0.2, 0.9], [-0.2, 0.86]]);
  g.fillStyle = ink(C.leafA); D2.ell(g, -0.1, 1.14, 0.24, 0.16);
}, { w: 2.7, h: 1.5, res: 56 });
const wheelPts = P2.shape.ngon(12, 0.32).map(([x, y]) => [x, y + 0.32]);
function paintWheel(P) {
  const { box } = P;
  P.fill(C.timberDark); P.felt(0.6);
  P.layer((g) => { g.beginPath(); g.arc(0, box.h * 0.5, box.w * 0.34, 0, PI * 2); g.fill(); }, C.straw, { lip: 0.6, shadow: 0.6, depth: 0.6 });
  P.draw((g) => {
    g.fillStyle = C.timberDark; g.beginPath(); g.arc(0, q(box.h * 0.5), box.w * 0.1, 0, PI * 2); g.fill();
    g.strokeStyle = P2.rgba(C.timberDark, 0.7); g.lineWidth = PXC;
    for (let i = 0; i < 6; i += 1) {
      const a = i * PI / 3;
      g.beginPath(); g.moveTo(0, q(box.h * 0.5)); g.lineTo(Math.cos(a) * box.w * 0.3, box.h * 0.5 + Math.sin(a) * box.h * 0.3); g.stroke();
    }
  });
}

/** Stone well with a shingled hood and a bucket on the rope (a half cross). */
const WELL = P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(C.stone); D2.rect(g, -0.62, 0, 1.24, 0.92, 0.1);
  g.fillStyle = ink(P2.mix(C.stone, C.stoneDeep, 0.5)); D2.rect(g, -0.56, 0.1, 1.12, 0.16, 0.05);
  g.fillStyle = ink(C.timber); D2.rect(g, -0.66, 0.9, 0.11, 0.94, 0.03); D2.rect(g, 0.55, 0.9, 0.11, 0.94, 0.03);
  g.fillStyle = ink(C.roof); D2.poly(g, [[-0.86, 1.8], [0.86, 1.8], [0.62, 2.14], [-0.62, 2.14]]);
  g.fillStyle = ink(C.roofDeep); D2.rect(g, -0.9, 1.74, 1.8, 0.1, 0.03);
  g.fillStyle = ink(P2.mix(C.timber, C.straw, 0.35)); D2.rect(g, -0.02, 1.3, 0.04, 0.56, 0.01);
  g.fillStyle = ink(P2.mix(C.timber, C.straw, 0.4)); D2.rect(g, -0.14, 1.28, 0.28, 0.24, 0.03);
}, { w: 1.9, h: 2.2, res: 54 });

/** Birdhouse on a post. */
const BIRDHOUSE = P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(P2.mix(C.straw, C.timber, 0.35)); D2.rect(g, -0.07, 0, 0.14, 2.0, 0.03);
  g.fillStyle = ink(C.wall); D2.rect(g, -0.3, 1.72, 0.6, 0.46, 0.06);
  g.fillStyle = ink(C.roof); D2.poly(g, [[-0.38, 2.16], [0.38, 2.16], [0.24, 2.44], [-0.24, 2.44]]);
  g.fillStyle = ink(C.timberDark); D2.ell(g, 0, 1.96, 0.07, 0.07);
}, { w: 0.9, h: 2.5, res: 56 });

/** Watering can. */
const WATERING = P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(C.leafC); D2.poly(g, [[-0.34, 0], [0.3, 0], [0.34, 0.62], [-0.3, 0.62]]);
  g.fillStyle = ink(P2.mix(C.leafC, C.leafB, 0.5)); D2.poly(g, [[0.3, 0.4], [0.66, 0.72], [0.6, 0.86], [0.26, 0.58]]);
  g.fillStyle = ink(C.wall); D2.rect(g, -0.24, 0.62, 0.42, 0.12, 0.04);
  g.fillStyle = ink(P2.mix(C.straw, C.wall, 0.3)); D2.rect(g, -0.1, 0.62, 0.08, 0.34, 0.03);
}, { w: 1.3, h: 1.05, res: 52 });

/** Trug basket with cut greens. */
const BASKET = P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(P2.mix(C.straw, C.wall, 0.35)); D2.poly(g, [[-0.44, 0], [0.44, 0], [0.36, 0.42], [-0.36, 0.42]]);
  g.fillStyle = ink(C.leafB); D2.poly(g, [[-0.34, 0.4], [-0.1, 0.74], [0.12, 0.6], [0.32, 0.72], [0.34, 0.42]]);
  g.fillStyle = ink(P2.mix(C.straw, C.timber, 0.3));
  g.strokeStyle = g.fillStyle; g.lineWidth = 0.07; g.beginPath(); g.arc(0, 0.42, 0.3, 0.1, PI - 0.1); g.stroke();
}, { w: 1.0, h: 0.82, res: 52 });

/** Stack of clay pots. */
const POTS = P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(C.roofPale); D2.poly(g, [[-0.3, 0], [0.3, 0], [0.22, 0.34], [-0.22, 0.34]]);
  g.fillStyle = ink(C.roof); D2.rect(g, -0.26, 0.32, 0.52, 0.08, 0.03);
  g.fillStyle = ink(P2.mix(C.roofPale, C.straw, 0.4)); D2.poly(g, [[-0.22, 0.4], [0.22, 0.4], [0.16, 0.66], [-0.16, 0.66]]);
  g.fillStyle = ink(C.soil); D2.ell(g, 0, 0.66, 0.16, 0.05);
}, { w: 0.7, h: 0.8, res: 48 });

/** Chimney card for the cottage's ridge frame: brick shaft, a pale cap. */
function paintChimney({ seed = 9 } = {}) {
  return (P) => {
    const { box, r } = P;
    P.gradient(C.wall, C.stone, 0.4); P.felt(0.7);
    P.layer((g) => blocks(g, [[box.x0, box.y0, box.x1, box.y1 - box.h * 0.12]]), C.roof, { lip: 0.7, shadow: 0.7, depth: 0.7 });
    P.layer((g) => blocks(g, [[box.x0 - PXC * 2, box.y1 - box.h * 0.16, box.x1 + PXC * 2, box.y1]]), C.stone, { lip: 0.8, shadow: 0.7, depth: 0.7 });
    P.draw((g) => {
      const rr = P2.rng(seed);
      g.fillStyle = P2.rgba(C.roofDeep, 0.55);
      for (let y = box.y0 + 0.1; y < box.y1 - box.h * 0.16; y += 0.16) {
        g.fillRect(box.x0, q(y), box.w, PXC * 0.8);
        for (let x = box.x0 + (rr() > 0.5 ? 0 : 0.1); x < box.x1; x += 0.2) g.fillRect(q(x), q(y), PXC * 0.8, 0.16);
      }
      g.fillStyle = P2.rgba(C.ink, 0.3); blocks(g, [[box.x0 + box.w * 0.28, box.y1 - box.h * 0.1, box.x1 - box.w * 0.28, box.y1 - box.h * 0.055]]);
    });
  };
}

// -------------------------------------------------------------------------------------------------------
// 11. cranes: two crossed printed planes, gliding (folded paper does not beat its wings)
// -------------------------------------------------------------------------------------------------------
const CRANE_WING = P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(C.crane);
  D2.poly(g, [[-1.0, 0.86], [-0.5, 0.98], [-0.16, 0.62], [0, 0.44], [0.16, 0.62], [0.5, 0.98], [1.0, 0.86],
    [0.4, 0.4], [0.18, 0.16], [0, 0.1], [-0.18, 0.16], [-0.4, 0.4]]);
  g.fillStyle = ink(C.craneShade); D2.poly(g, [[0.2, 0.62], [0.5, 0.98], [0.98, 0.86], [0.44, 0.44]]);
}, { w: 2.2, h: 1.1, res: 46, finish: false });
const CRANE_BODY = P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(C.crane);
  D2.poly(g, [[-0.78, 0.2], [-0.3, 0.52], [0.1, 0.4], [0.44, 0.86], [0.62, 1.02], [0.7, 0.86], [0.5, 0.5], [0.24, 0.24], [0.1, 0.06], [-0.7, 0.04]]);
  g.fillStyle = ink(C.craneShade); D2.poly(g, [[-0.78, 0.2], [-0.3, 0.52], [-0.5, 0.3]]);
  g.fillStyle = ink(C.cranePeach); D2.poly(g, [[0.55, 0.94], [0.7, 1.02], [0.66, 0.86]]);
}, { w: 1.6, h: 1.1, res: 46, finish: false });
function paintCraneFold(P) {
  const { box } = P;
  P.gradient(C.crane, C.craneShade, 0.5); P.felt(0.5);
  P.draw((g) => {
    g.strokeStyle = P2.rgba(C.craneShade, 0.85); g.lineWidth = PXC * 0.9;
    g.beginPath(); g.moveTo(box.x0, box.y0 + box.h * 0.5); g.lineTo(box.x1, box.y0 + box.h * 0.5); g.stroke();
  });
}
/** A crane: two crossed cards; its own flying rig drives position and bank. */
function makeCrane(scale = 1) {
  const g = new T.Group();
  const a = makeCard(CRANE_WING[0], { paint: (P) => { paintCraneFold(P); CRANE_WING[1](P); }, paper: H.paper, thickness: 0.05, edgeWidth: 0.04, pxPerUnit: 40, seed: 71, folds: ['bottom'] });
  const b = makeCard(CRANE_BODY[0], { paint: (P) => { paintCraneFold(P); CRANE_BODY[1](P); }, paper: H.paper, thickness: 0.05, edgeWidth: 0.04, pxPerUnit: 40, seed: 72, folds: ['bottom'], back: 'mirror' });
  b.rotation.y = PI / 2;
  g.add(a, b);
  g.scale.setScalar(scale);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
  scene.add(g);
  return g;
}

/** Small petal card (one print for all of them). */
const PETAL = P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(C.bloomA); D2.ell(g, 0, 0.09, 0.11, 0.09);
  g.fillStyle = ink(C.bloomB); D2.ell(g, 0.02, 0.1, 0.06, 0.05);
}, { w: 0.26, h: 0.2, res: 40, finish: false });
const petalMat = H.printed(PETAL[0], PETAL[1], { res: 1 });

/** Butterfly: one small card, fluttering. */
const butterfly = (() => {
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.bloomW); D2.ell(g, -0.11, 0.16, 0.13, 0.11); D2.ell(g, 0.11, 0.16, 0.13, 0.11);
    g.fillStyle = ink(C.bloomC); D2.ell(g, -0.1, 0.2, 0.05, 0.04); D2.ell(g, 0.1, 0.2, 0.05, 0.04);
    g.fillStyle = ink(C.ink); D2.rect(g, -0.02, 0, 0.04, 0.24, 0.02);
  }, { w: 0.5, h: 0.34, res: 40 });
  const m = makeCard(pts, { paint, paper: H.paper, thickness: 0.04, edgeWidth: 0.03, pxPerUnit: 40, seed: 81, back: 'mirror' });
  const g = new T.Group();
  g.add(m);
  g.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  scene.add(g);
  return g;
})();

// -------------------------------------------------------------------------------------------------------
// 12. hill backdrop print
// -------------------------------------------------------------------------------------------------------
function paintHillCard({ seed = 12, lift = 0 } = {}) {
  return (P) => {
    const { box, r } = P;
    const base = P2.mix(C.grassDeep, C.grassPale, 0.18 + lift * 0.55);
    P.gradient(base, P2.shade(base, -0.12), 0.5); P.felt(0.95);
    P.layer((g) => blocks(g, [[box.x0, box.y0, box.x1, box.y0 + box.h * 0.14]]), P2.shade(base, -0.14), { lip: 0.5, shadow: 0.6, depth: 0.7 });
    P.layer((g) => {
      const o = [];
      for (let i = 0; i < 5; i += 1) {
        const x = box.x0 + box.w * (0.08 + i * 0.2);
        o.push([x, box.y1 - box.h * 0.2 - r() * box.h * 0.12, x + box.w * 0.14, box.y1 - box.h * 0.02]);
      }
      blocks(g, o);
    }, P2.mix(base, C.grassPale, 0.55), { lip: 0.6, shadow: 0.5, depth: 0.6, rim: 0.3 });
    P.draw((g) => {
      g.save(); g.globalAlpha = 0.3; g.fillStyle = P2.shade(base, -0.2);
      blocks(g, ditherRects(box.x0, box.y0 + box.h * 0.12, box.x1, box.y1 - box.h * 0.4)); g.restore();
      g.fillStyle = P2.rgba(C.bloomW, 0.5);
      for (let i = 0; i < 12; i += 1) g.fillRect(q(box.x0 + r() * box.w), q(box.y0 + r() * box.h * 0.6), PXC * 1.4, PXC * 1.4);
    });
    P.innerShade(P2.shade(base, -0.5), { alpha: 0.22, blurPx: 10 });
  };
}

// -------------------------------------------------------------------------------------------------------
// 13. build the village (every piece is a printed card or a folded volume from THIS world's design)
// -------------------------------------------------------------------------------------------------------
const rise = [];                                  // { h, z }: the pieces the clock raises and folds
const put = (h, z) => { rise.push({ h, z }); return h; };
const rng = P2.rng;

// --- the far side: three nested hill sails, pines, hedgerow
H.stack(6.5, -8.4, [
  { pts: shape.hill(rng(101), { w: 15.5, h: 3.0, bumps: 3 }), paint: paintHillCard({ seed: 101, lift: 0.1 }), d: 0 },
  { pts: shape.hill(rng(102), { w: 13.6, h: 2.3, bumps: 4 }), paint: paintHillCard({ seed: 102, lift: 0.5 }), d: 0.85 },
  { pts: shape.hill(rng(103), { w: 11.4, h: 1.6, bumps: 3 }), paint: paintHillCard({ seed: 103, lift: 0.9 }), d: 1.7 },
], { yaw: 0, parent: stage }).forEach((h, i) => put(h, -8.4 + i * 0.85));

put(H.popup(pinePts(rng(104), { w: 3.0, h: 5.0 }), paintPine({ seed: 104 }),
  { x: 1.65, z: -8.0, cross: true, sway: 0.03, parent: stage }), -8.0);
put(H.popup(pinePts(rng(105), { w: 3.3, h: 5.5 }), paintPine({ seed: 105 }),
  { x: 12.1, z: -8.3, cross: true, sway: 0.03, parent: stage }), -8.3);
for (const [bx, bz, bw, bh, sd] of [[4.6, -7.9, 2.6, 1.15, 106], [9.9, -8.0, 2.2, 1.0, 107], [6.9, -8.6, 2.0, 0.9, 108]]) {
  put(H.popup(shape.mound(rng(sd), { w: bw, h: bh, lobes: 7, depth: 0.22 }), paintBush({ seed: sd }),
    { x: bx, z: bz, sway: 0.035, parent: stage }), bz);
}

// --- the cottage: a half-timbered box fold with a terracotta roof and a chimney on the ridge
const COTT = { x: 8.1, z: -0.55, w: 6.5, d: 5.0, wallH: 3.05, roofH: 2.05, yaw: -0.1 };
const cottage = boxFold({
  w: COTT.w, d: COTT.d, wallH: COTT.wallH, roofH: COTT.roofH, overhang: 0.24,
  paper: H.paper, seed: 201,
  paints: { front: paintCottageFront({ seed: 202, windows: 2 }), gable: paintCottageGable({ wallH: COTT.wallH }), roof: paintRoofTiles({ seed: 203 }) },
  print: H.cardOpts(COTT.x, COTT.z, 1, stage, 1),
});
const chimney = makeCard([[-0.3, 0], [0.3, 0], [0.3, 1.0], [-0.3, 1.0]], {
  paint: paintChimney({ seed: 204 }), paper: H.paper, thickness: 0.08, edgeWidth: 0.05, pxPerUnit: 46, seed: 204, folds: [],
});
chimney.position.set(COTT.w * 0.22, 0, -COTT.d * 0.12);
cottage.userData.ridge.add(chimney);
put(H.popup(null, null, { node: cottage, x: COTT.x, z: COTT.z, yaw: COTT.yaw, height: COTT.wallH + COTT.roofH, parent: stage }), COTT.z);

// --- the garden shed
const SHED = { x: 2.85, z: -6.4, w: 2.9, d: 2.4, wallH: 1.8, roofH: 1.15, yaw: 0.2 };
put(H.popup(null, null, {
  node: boxFold({
    w: SHED.w, d: SHED.d, wallH: SHED.wallH, roofH: SHED.roofH, overhang: 0.16, paper: H.paper, seed: 211,
    paints: {
      front: paintCottageFront({ seed: 212, windows: 1 }),
      gable: paintCottageGable({ wallH: SHED.wallH }),
      roof: paintRoofTiles({ seed: 213, course: 0.34 }),
    },
    print: H.cardOpts(SHED.x, SHED.z, 1, stage, 1),
  }), x: SHED.x, z: SHED.z, yaw: SHED.yaw, height: SHED.wallH + SHED.roofH, parent: stage,
}), SHED.z);

// --- orchard trees
for (const [tx, tz, tw, th, sd] of [[3.9, -0.7, 4.4, 4.9, 221], [11.4, 1.3, 3.6, 4.0, 222]]) {
  put(H.popup(
    shape.radial(rng(sd), { cx: 0, cy: th * 0.63, rx: tw / 2, ry: th * 0.33, lobes: 6, depth: 0.17, stalk: { w: tw * 0.09, base: 0 } }),
    paintTree({ seed: sd, apples: 9 }), { x: tx, z: tz, cross: true, sway: 0.03, parent: stage }), tz);
}

// --- the picket fence behind the beds, with a gate gap where the path passes
for (const [fx, fw, sd] of [[3.55, 5.0, 231], [11.1, 3.2, 232]]) {
  put(H.popup(fencePts({ w: fw, h: 1.45, n: Math.round(fw / 0.58) }), paintFence({ seed: sd }),
    { x: fx, z: -5.3, sway: 0.012, parent: stage }), -5.3);
}
put(H.popup(fencePts({ w: 5.2, h: 1.3, n: 9 }), paintFence({ seed: 233 }),
  { x: 12.05, z: 3.4, yaw: 0.62, sway: 0.012, parent: stage }), 3.4);

// --- vegetable beds and their crops
BEDS.forEach(([bx, bz, bw, bd], i) => {
  put(H.popup(shape.rect(bw, 0.42), (P) => {
    const { box } = P;
    P.gradient(C.soil, C.soilDeep, 0.5); P.felt(0.85);
    P.layer((g) => blocks(g, [[box.x0, box.y0, box.x1, box.y0 + box.h * 0.3]]), P2.rgba(C.straw, 0.9),
      { lip: 0.6, shadow: 0.6, depth: 0.55 });
    P.draw((g) => {
      g.fillStyle = P2.rgba(C.soilDeep, 0.55);
      for (let k = 1; k < 7; k += 1) g.fillRect(box.x0, q(box.y0 + box.h * 0.3 + box.h * 0.68 * k / 7), box.w, PXC * 0.9);
      g.fillStyle = P2.rgba(C.straw, 0.5);
      const rr = P2.rng(240 + i);
      for (let k = 0; k < 12; k += 1) g.fillRect(q(box.x0 + rr() * box.w), q(box.y0 + box.h * 0.3 + rr() * box.h * 0.6), PXC * 2, PXC);
    });
  }, { x: bx, z: bz, parent: stage }), bz);
  for (let k = 0; k < 5; k += 1) {
    const cx = bx - bw / 2 + bw * (0.14 + k * 0.18) + (i % 2) * 0.1;
    const cz = bz + 0.18;
    const s = 0.85 + (k % 3) * 0.08;
    put(H.popup(shape.radial(rng(250 + i * 7 + k), { cx: 0, cy: 0.28 * s, rx: 0.34 * s, ry: 0.3 * s, lobes: 5, depth: 0.26 }),
      paintCrop({ seed: 250 + i * 7 + k }), { x: cx, z: cz, scale: s, parent: stage }), cz);
  }
  for (let k = 0; k < 4; k += 1) {
    const cx = bx - bw / 2 + bw * (0.2 + k * 0.2);
    const cz = bz - 0.36;
    put(H.popup(shape.radial(rng(270 + i * 5 + k), { cx: 0, cy: 0.2, rx: 0.18, ry: 0.22, lobes: 4, depth: 0.4, stalk: { w: 0.05, base: 0 } }),
      paintGrass({ seed: 270 + i * 5 + k }), { x: cx, z: cz, scale: 0.9, parent: stage }), cz);
  }
});

// --- the flower bed along the cottage's front
put(H.popup(shape.mound(rng(281), { w: 4.2, h: 1.0, lobes: 8, depth: 0.18 }), paintBush({ seed: 281, berry: C.bloomB }),
  { x: 9.5, z: 1.15, parent: stage }), 1.15);
for (let k = 0; k < 8; k += 1) {
  const fx = 7.8 + k * 0.52, fz = 1.05 + (k % 2) * 0.3, kk = k;
  const [fp, fpa] = P2.drawnPiece((g, ink) => {
    const s = 0.85 + (kk % 3) * 0.1;
    g.fillStyle = ink(C.leafB);
    for (let i = 0; i < 3; i += 1) {
      const x = -0.22 + i * 0.22;
      D2.rect(g, x - 0.025, 0, 0.05, 0.52 * s, 0.02);
      D2.ell(g, x - 0.1, 0.3 * s, 0.09, 0.05, 0.5);
      D2.ell(g, x + 0.1, 0.36 * s, 0.09, 0.05, -0.5);
    }
    g.fillStyle = ink([C.bloomA, C.bloomB, C.bloomC][kk % 3]);
    for (let i = 0; i < 3; i += 1) {
      const x = -0.22 + i * 0.22;
      D2.ell(g, x, (0.52 + (i % 2) * 0.08) * s, 0.1, 0.095);
    }
    g.fillStyle = ink(C.giltPale);
    for (let i = 0; i < 3; i += 1) D2.ell(g, -0.22 + i * 0.22, (0.52 + (i % 2) * 0.08) * s, 0.035, 0.035);
  }, { w: 0.8, h: 0.75, res: 48 });
  put(H.popup(fp, fpa, { x: fx, z: fz, scale: 1, sway: 0.06, parent: stage }), fz);
}

// --- props
put(H.popup(WHEELBARROW[0], WHEELBARROW[1], { x: 6.35, z: 3.9, yaw: 0.42, scale: 1.05, parent: stage }), 3.9);
put(H.popup(wheelPts, paintWheel, { x: 5.5, z: 3.35, cross: true, scale: 1.1, parent: stage }), 3.35);
put(H.popup(WELL[0], WELL[1], { x: 5.15, z: -3.0, cross: 'half', parent: stage }), -3.0);
put(H.popup(BIRDHOUSE[0], BIRDHOUSE[1], { x: 1.45, z: -1.3, parent: stage }), -1.3);
put(H.popup(WATERING[0], WATERING[1], { x: 1.75, z: 6.6, yaw: 0.3, parent: stage }), 6.6);
put(H.popup(BASKET[0], BASKET[1], { x: 11.2, z: 5.1, yaw: -0.4, parent: stage }), 5.1);
put(H.popup(POTS[0], POTS[1], { x: 10.3, z: 6.6, yaw: 0.2, parent: stage }), 6.6);
put(H.popup(POTS[0], POTS[1], { x: 10.75, z: 6.2, yaw: -0.5, scale: 0.8, parent: stage }), 6.2);

// --- ground cover: grass tufts (2 prints stamped many, so the build stays cheap)
const grassPts = shape.radial(rng(301), { cx: 0, cy: 0.26, rx: 0.3, ry: 0.3, lobes: 4, depth: 0.42, stalk: { w: 0.06, base: 0 } });
const grassMat = H.printed(grassPts, paintGrass({ seed: 301 }));
const grassMat2 = H.printed(grassPts, paintGrass({ seed: 302 }));
const GRASS_AT = [];
{
  const r = P2.rng(303);
  for (let i = 0; i < Math.round(26 * LIFEK); i += 1) {
    let x = 0, z = 0, tries = 0;
    do {
      x = 1.0 + r() * 11.2; z = -6.6 + r() * 15.4; tries += 1;
    } while (tries < 24 && (
      (z > 1.6 && x < 4.8 && x > 0.8)
      || (Math.hypot(x - 6.3, z - 3.9) < 1.5)
      || (x > 7.2 && x < 9.2 && z > -2.4)
      || (x > 8.4 && x < 11.0 && z > 0.4 && z < 1.8)
      || Math.hypot(x - COTT.x, z - (COTT.z - COTT.d / 2)) < 3.6
    ));
    GRASS_AT.push([x, z, 0.7 + r() * 0.6]);
  }
}
for (const [x, z, s] of GRASS_AT) {
  put(H.popup(grassPts, null, { x, z, scale: s, materials: (Math.round(x * 7 + z * 3) % 2) ? grassMat : grassMat2, sway: 0.07, parent: stage }), z);
}

// --- a second ring of low dressing: the page's near and right margins are in the sharp band, so they are planted
// --- too (a diorama, not props on a plain): low cards, cheap stamped prints
const ringAt = [[6.9, 8.1, 1.1], [8.3, 8.5, 0.9], [9.8, 8.2, 1.15], [11.3, 8.6, 0.95], [12.4, 7.4, 1.05],
  [12.6, 5.9, 0.9], [12.5, 2.2, 1.1], [12.7, -0.6, 0.95], [12.3, -2.9, 1.05], [1.2, 8.7, 1.0],
  [2.0, 9.0, 0.9], [4.4, 8.8, 1.05], [1.1, 4.0, 0.95], [1.15, 1.4, 1.0], [6.6, 7.0, 0.85], [10.1, 7.0, 0.9]];
ringAt.forEach(([x, z, sc], i) => {
  put(H.popup(grassPts, null, { x, z, scale: sc, materials: (i % 2) ? grassMat : grassMat2, sway: 0.08, parent: stage }), z);
});

// -------------------------------------------------------------------------------------------------------
// 14. the cranes: gliding on curves that start and end far outside the frame (never popping)
// -------------------------------------------------------------------------------------------------------
const CRANES = [
  { R: 4.4, h: 5.2, phase: 0.4, dir: 1, scale: 0.94 },
  { R: 6.4, h: 6.3, phase: 2.3, dir: 1, scale: 1.0 },
  { R: 3.6, h: 4.4, phase: 4.1, dir: -1, scale: 0.82 },
  { R: 5.6, h: 7.0, phase: 1.2, dir: 1, scale: 0.88 },
  { R: 7.6, h: 4.8, phase: 3.3, dir: 1, scale: 0.76 },
];
const craneObjs = CRANES.map((c) => makeCrane(c.scale));
function craneAt(cr, t) {
  const u = clamp((t - 8.0) / 9.7, 0, 1);
  const live = Math.sin(PI * u);
  const R = lerp(19, cr.R, live);
  const ang = cr.phase + cr.dir * (u * 4.4);
  const x = 6.0 + Math.cos(ang) * R;
  const z = -1.3 + Math.sin(ang) * R * 0.62;
  const y = cr.h + (1 - live) * 3.2 + Math.sin(u * PI * 3 + cr.phase) * 0.32 * live;
  return { x, y, z, live, ang };
}
function cranePose(i, t) {
  const cr = CRANES[i], a = craneAt(cr, t), b = craneAt(cr, t + 0.02);
  const g = craneObjs[i];
  g.position.set(a.x, a.y, a.z);
  const yaw = Math.atan2(b.x - a.x, b.z - a.z);
  g.rotation.set(0, yaw, -cr.dir * 0.28 * a.live);
  g.visible = a.live > 0.002;
}

// -------------------------------------------------------------------------------------------------------
// 15. petals and a butterfly (small, slow, never filling the air)
// -------------------------------------------------------------------------------------------------------
const petalObjs = [];
{
  const r = P2.rng(401);
  const n = Math.round(9 * LIFEK);
  for (let i = 0; i < n; i += 1) {
    const m = makeCard(PETAL[0], { materials: petalMat });
    m.castShadow = false; m.receiveShadow = false;
    scene.add(m);
    petalObjs.push({ m, x0: 1.2 + r() * 10.8, z0: -7.4 + r() * 15.0, phase: r(), sp: 0.55 + r() * 0.7, sw: 0.5 + r() * 0.9, tumble: 0.6 + r() * 1.6 });
  }
}
const bflyPts = null;
function butterflyAt(t) {
  const u = clamp((t - 9.2) / 1.6, 0, 1) * (1 - clamp((t - 17.6) / 1.6, 0, 1));
  const k = sstep(0, 1, u);
  const loop = [9.0 + Math.sin(t * 0.9) * 1.5, 1.55 + Math.sin(t * 1.7) * 0.35, 2.3 + Math.cos(t * 1.1) * 1.1];
  const off = [17.5, 1.2, 2.6];
  return { x: lerp(off[0], loop[0], k), y: lerp(off[1], loop[1], k), z: lerp(off[2], loop[2], k), k };
}

// -------------------------------------------------------------------------------------------------------
// 16. book + camera as pure functions of the clock (so restart() replays the same film)
// -------------------------------------------------------------------------------------------------------
const LOOP = 24;
const ramp = (t, t0, dur) => clamp((t - t0) / dur, 0, 1);
const easeOut = (u) => 1 - Math.pow(1 - clamp(u, 0, 1), 3.4);
const easeIn = (u) => Math.pow(clamp(u, 0, 1), 2.6);
const settle = (t, t0, dur, amps = 0.02, freq = 17) => {   // one small lift-off after a landing, never past the surface
  const s = t - (t0 + dur);
  return s <= 0 ? 0 : amps * Math.exp(-6.5 * s) * Math.abs(Math.sin(freq * s));
};
const COVER_Y0 = 1.20, COVER_Y1 = 0.24, LEAF_Y0 = 1.07, LEAF_Y1 = 0.37;
function poseBook(t) {
  const pc = clamp(easeOut(ramp(t, 1.9, 1.5)) - easeOut(ramp(t, 21.0, 1.35)), 0, 1);
  cover.rotation.z = PI * clamp(pc - settle(t, 1.9, 1.5, 0.018), 0, 1);
  cover.position.y = lerp(COVER_Y0, COVER_Y1, pc);
  const pl = clamp(easeOut(ramp(t, 4.45, 1.35)) - easeOut(ramp(t, 19.55, 1.25)), 0, 1);
  leaf.rotation.z = PI * clamp(pl - settle(t, 4.45, 1.35, 0.02), 0, 1);
  leaf.position.y = lerp(LEAF_Y0, LEAF_Y1, pl);
}

const CAM_KEYS = [
  [0.0, 43, 47.0, -0.10, 6.8, 1.6, 0.6],
  [2.2, 41, 46.4, -0.07, 6.6, 1.6, 0.5],
  [4.4, 38, 45.4, -0.03, 4.2, 1.8, 0.4],
  [6.6, 36.5, 45.0, 0.01, 2.2, 1.95, 0.7],
  [9.4, 35.5, 45.0, 0.04, 1.5, 2.0, 0.9],
  [13.6, 35, 44.6, 0.07, 1.4, 2.0, 1.0],
  [17.0, 35.5, 45.0, 0.04, 1.6, 2.0, 0.9],
  [19.6, 38, 45.4, 0.01, 2.6, 1.9, 0.7],
  [22.2, 41, 46.2, -0.06, 6.2, 1.7, 0.6],
  [24.0, 43, 47.0, -0.10, 6.8, 1.6, 0.6],
];
function camEval(t) {
  const tt = ((t % LOOP) + LOOP) % LOOP;
  let i = 0;
  while (i < CAM_KEYS.length - 2 && tt > CAM_KEYS[i + 1][0]) i += 1;
  const a = CAM_KEYS[i], b = CAM_KEYS[i + 1];
  const k = sstep(a[0], b[0], tt);
  let dist = lerp(a[1], b[1], k), pitch = lerp(a[2], b[2], k), azim = lerp(a[3], b[3], k);
  let tgt = [lerp(a[4], b[4], k), lerp(a[5], b[5], k), lerp(a[6], b[6], k)];
  // a phone frame turns the lens upright and looks closer onto the right page (formats.md section 8)
  const A = H.frame.aspect;
  const w = clamp((1.02 - A) / (1.02 - 0.563), 0, 1);
  tgt = [lerp(tgt[0], 6.6, w), lerp(tgt[1], 2.6, w), lerp(tgt[2], -2.2, w)];
  dist = dist * lerp(1, 0.82, w);
  pitch = pitch + w * 4.0;
  azim = azim * lerp(1, 1.3, w);
  // a slow tripod drift, periodic over the loop so the seam is invisible
  const ph = tt / LOOP * PI * 2;
  azim += 0.008 * Math.sin(ph * 3);
  pitch += 0.5 * Math.sin(ph * 2 + 1.1);
  dist *= 1 + 0.006 * Math.sin(ph * 2 + 0.4);
  const pr = pitch * PI / 180;
  const pos = [tgt[0] + Math.sin(azim) * Math.cos(pr) * dist, tgt[1] + Math.sin(pr) * dist, tgt[2] + Math.cos(azim) * Math.cos(pr) * dist];
  return { pos, tgt, dist, pitch, azim };
}
{
  const check = checkContinuity((t) => { const c = camEval(t); return { pos: c.pos, yaw: c.azim, dist: c.dist, pitchDeg: c.pitch }; },
    { duration: LOOP, fps: 60, loop: true });
  if (!check.ok) console.warn('storybook-village: the camera path jumps', check.issues.slice(0, 4));
}

// -------------------------------------------------------------------------------------------------------
// 17. run it
// -------------------------------------------------------------------------------------------------------
H.setCameraController((t, dt, ctx) => {
  const c = camEval(t);
  ctx.target.set(c.tgt[0], c.tgt[1], c.tgt[2]);
  ctx.camera.position.set(c.pos[0], c.pos[1], c.pos[2]);
  ctx.camera.lookAt(ctx.target);
  ctx.setFocus(c.tgt[0] + 0.5, c.tgt[1] - 0.5, c.tgt[2] + 0.5);
  ctx.fitShadow(ctx.lights, ctx.target);
});

H.onRestart(() => poseBook(0));
H.onStep((t) => {
  if (t >= LOOP - 1e-4) { window.__papercraft?.restart(); return; }   // the film loops: closed book to closed book
  poseBook(t);
  for (let i = 0; i < craneObjs.length; i += 1) cranePose(i, t);
  for (const p of petalObjs) {
    const cyc = ((t / LOOP) * 2 + p.phase) % 1;
    const y = 3.5 - 1.9 * cyc;
    const x = p.x0 + Math.sin(cyc * 6.283 + p.phase * 7) * p.sw * 0.7 + cyc * 0.9;
    const z = p.z0 + Math.cos(cyc * 5.1 + p.phase * 5) * p.sw * 0.5;
    p.m.position.set(x, y, z);
    p.m.rotation.set(-PI / 2 + Math.sin(cyc * 9 + p.phase) * 0.5, cyc * 6.283 * p.tumble, Math.sin(cyc * 7 + p.phase) * 0.7);
  }
  const b = butterflyAt(t);
  butterfly.position.set(b.x, b.y, b.z);
  butterfly.rotation.set(-PI / 2 + Math.sin(t * 12) * 0.2, Math.sin(t * 0.9) * 0.8, Math.sin(t * 23) * 0.5);
  butterfly.visible = b.k > 0.004;
});

// the village rises in a wave from the near edge of the page to the far edge, and folds back the other way
H.cue(6.55, () => rise.forEach(({ h, z }) => H.fold(h, true, clamp((9.7 - z) * 0.055, 0, 1.05))));
H.cue(17.15, () => rise.forEach(({ h, z }) => H.fold(h, false, clamp((z + 9.7) * 0.05, 0, 1.0))));

poseBook(0);
H.start();

// tap (not drag) replays the film: a phone's whole page is the control
{
  const el = H.renderer.domElement;
  let dx = 0, dy = 0, down = 0;
  el.addEventListener('pointerdown', (e) => { dx = e.clientX; dy = e.clientY; down = performance.now(); });
  el.addEventListener('pointerup', (e) => {
    if (performance.now() - down < 420 && Math.hypot(e.clientX - dx, e.clientY - dy) < 10) window.__papercraft?.restart();
  });
}

// debug hooks for headless review (harmless in production)
window.__dbg = { H, book, stage, cover, leaf, cottage, rise, camEval, THREE: T };
