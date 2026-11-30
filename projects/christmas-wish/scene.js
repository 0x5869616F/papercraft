// papercraft / projects / christmas-wish / scene.js
// A girl wishing under a Christmas tree, on a snowy night — pop-up papercraft, authored for a phone first.
// harness.js is kept as shipped; everything below the spec is this scene.
//
// ---- PAPER SPEC (SKILL.md section 3) -------------------------------------------------------------------
// BRIEF      Christmas night in a small clearing: a decorated fir, wrapped gifts in the snow, a cottage with
//            lit windows, lanterns, snow falling; a girl kneels in front of the tree with her hands clasped.
//            Mood: quiet, warm, cold air. Mobile portrait first (9:16), 16:9 still works.
// SUBJECT    the tree and the girl under it; second read: the gifts, third: the lit cottage behind.
// STOCK      cardstock for cards, kraft backs; the page is watercolour snow paper.
// PALETTE    cold night blues #26324b / #33415e; snow #e9eef6 / #cdd8e8 / #aab8d0; pine #27402f / #33553c /
//            #4a7350; warm accent #ffce7a; berry #b23a3f; gold #e8b45a; cream #f6efdf; ink #221a14.
// LIGHT      moon key #cfe0ff from the upper left (azimuth -62, elevation 38), fill 0.22, shadows a cold
//            indigo #2c3a5c; the tree's bulbs, the lanterns and the cottage windows are warm practicals.
// LENS       fov 26, pitch 40, sharp band ~40 % of the frame, big blurry drift in front of the bottom edge.
// FORMAT     1080x1920 authored; ?size= reframes (16:9 is the same world wider).
// GROUND     printed snow: drifts, a trodden path of footprints from the bottom right to the tree, a stone
//            walk to the cottage, blue shadow pools under everything, glitter where the lanterns fall.
// LAYOUT     tree left of centre with the girl kneeling before it; gifts heaped at the base; cottage back left;
//            small firs and a fence back right; two lanterns framing the clearing.
// MOTION     hinges rise and settle; the tree sways a little; nothing walks (the girl is still, hands clasped).
// LIFE       snow falling, warm sparks drifting up from the tree, smoke from the cottage chimney, a mist band.
// TYPES      slotted cross (the fir, the small firs), layered cards (drifts, gifts), folded volume (cottage),
//            drawn cards (girl, lanterns, fence, snowman), the printed page.
// SOUND      harness flaps only.
// BANNED     gallery hexes as they are, grey shadows, sticker halos, horizon, gloss, a busy sky.
// QA         portrait 1080x1920 + phone 780x1688 + 16:9, measure.py --profile night.
// --------------------------------------------------------------------------------------------------------
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, layeredCard, clusterLayout, boxFold } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness, MOODS } from './harness.js';

const C = {
  beyond: '#26324b', ground: '#33415e',
  snow: '#e4ebf6', snowMid: '#cdd8e9', snowShade: '#a9b7d0', snowDeep: '#8d9cba', ice: '#bcd2e6',
  pine: '#33553c', pineDark: '#27402f', pineLight: '#4a7350',
  berry: '#b23a3f', berryDark: '#8d2b32', gold: '#e8b45a', cream: '#f6efdf', warm: '#ffce7a',
  wood: '#5a4030', woodDark: '#3f2c22', stone: '#9aa7bd', ink: '#221a14',
  cloak: '#a33b47', cloakDark: '#7e2b36', hat: '#f2e6d0', hair: '#4a3226', skin: '#f0d6b8',
  window: '#ffcf7a', ribbon: '#c8453f', ribbonGold: '#e8b45a', paperKraft: '#b58a4a',
};

const LITE = /[?&]lite=1/.test(location.search) || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || Math.min(innerWidth, innerHeight) < 620 || innerWidth / innerHeight < 0.62;
const FILL = LITE ? 1.3 : 1;

// where everything is: the clearing is small on purpose, the phone frame sees it whole
const TREE = { x: -2.6, z: -2.4 };
const GIRL = { x: -1.2, z: 1.9 };
const COTTAGE = { x: -12.5, z: -11.5, yaw: 0.42 };

const H = createHarness({
  ground: C.beyond,
  view: { pitch: 42, dist: 38, target: [TREE.x + 0.8, 2.8, TREE.z + 0.8], closer: LITE ? 1.34 : 1.28 },
  bounds: { x0: -26, x1: 26, z0: -24, z1: 18 },
  mood: 'night',
  // this world's night: a colder, dimmer moon than the stock mood, a lower practical strength and a wider
  // falloff at the corners, so the snow holds its value instead of blowing out
  moods: { night: { ...MOODS.night, ki: 1.5, fi: 0.7, si: 0.8, lamp: 4.0, glow: 1.2,
    post: { ...MOODS.night.post, exposure: 0.9, vignette: 0.3, saturation: 1.04 } } },
  play: false,
  heroHeight: 3.0,
  subject: [TREE.x, TREE.z],
});
const { flags } = H;
let RES = 1;
const popup = (pts, paint, o = {}) => H.popup(pts, paint, { res: RES, ...o });

// ---- the printed page: snow, drifts, the trodden path, the cottage walk, glitter -----------------------
const TREE_POOL = 3.6;
H.printGround(({ g, W, ppu, X, Z, rnd, washes, torn, band, ribbon, drifts }) => {
  washes([C.snowMid, C.snowMid, C.snow, C.snow, C.snowMid]);
  // the clearing: a paler trodden disc under the tree, its edge nibbled rather than round
  const disc = (cx, cz, r, k = 1) => Array.from({ length: 52 }, (_, i) => {
    const a = i / 52 * Math.PI * 2, w = 1 + 0.06 * Math.sin(a * 5 + 0.7) + 0.04 * Math.sin(a * 9);
    return [cx + Math.cos(a) * r * k * w, cz + Math.sin(a) * r * k * w];
  });
  torn(disc(TREE.x, TREE.z, TREE_POOL, 1.12), P2.rgba(C.snowShade, 0.55));
  torn(disc(TREE.x, TREE.z, TREE_POOL, 1.0), C.snow, 'rgba(255,255,255,0.25)');
  // the trodden way from the bottom right corner to the tree, and a stone walk to the cottage
  const wayX = (z) => TREE.x + 2.1 + (z - TREE.z) * 0.42 + Math.sin(z * 0.6) * 0.35;
  torn(band(wayX, () => 0.95), P2.rgba(C.snowShade, 0.5));
  for (let k = 0, n = 26; k < n; k++) {
    const z = TREE.z + 1.2 + k * 0.62, x = wayX(z) + (rnd() - 0.5) * 0.5;
    g.fillStyle = P2.rgba(C.snowDeep, 0.35);
    g.beginPath(); g.ellipse(X(x), Z(z), 0.12 * ppu, 0.24 * ppu, 0, 0, 7); g.fill();
  }
  ribbon((z) => TREE.x - 3.2 + (z - TREE.z) * -0.55, 0.5, P2.rgba(C.stone, 0.5), undefined, undefined, 0.3);
  for (let k = 0; k < 40; k++) {   // cobbles on the cottage walk
    const t = rnd(), z = TREE.z - 1.5 + t * 7.5, x = TREE.x - 3.2 + (z - TREE.z) * -0.55 + (rnd() - 0.5) * 0.34;
    g.fillStyle = P2.rgba(rnd() < 0.5 ? C.stone : C.snowShade, 0.5); g.beginPath(); g.ellipse(X(x), Z(z), 0.16 * ppu, 0.12 * ppu, rnd(), 0, 7); g.fill();
  }
  // snow drifts gathered along the edges of the clearing: torn paper, three stepped values
  for (const [cx, cz, r, k, col] of [[6.5, -6, 5.2, 1.0, C.snow], [-9, 3.5, 4.4, 1.0, C.snowMid], [8, 4, 3.8, 1.0, C.snowMid], [-13, -5, 5.0, 1.0, C.snowShade]]) {
    torn(disc(cx, cz, r, k), P2.rgba(col, 0.9), 'rgba(250,252,255,0.2)');
  }
  // blue shadow pools where the big pieces stand, and glitter under the lanterns
  for (const [cx, cz, r] of [[TREE.x, TREE.z, 2.6], [COTTAGE.x, COTTAGE.z, 2.4], [GIRL.x, GIRL.z, 0.9]]) {
    g.fillStyle = P2.rgba(C.snowDeep, 0.22); g.beginPath(); g.ellipse(X(cx), Z(cz), r * ppu, r * 0.55 * ppu, 0, 0, 7); g.fill();
  }
  for (let k = 0; k < 90; k++) {
    const a = rnd() * 6.283, r = 1.4 + rnd() * 3.4, x = TREE.x + Math.cos(a) * r, z = TREE.z + Math.sin(a) * r * 0.7;
    g.fillStyle = P2.rgba(rnd() < 0.6 ? C.warm : '#fff8e6', 0.5 + rnd() * 0.4);
    g.beginPath(); g.arc(X(x), Z(z), (0.02 + rnd() * 0.03) * ppu, 0, 7); g.fill();
  }
  // a snowflake ornament dusting over the whole page, very quiet
  for (let k = 0; k < 260; k++) {
    const x = H.bounds.x0 + rnd() * (H.bounds.x1 - H.bounds.x0), z = H.bounds.z0 + rnd() * (H.bounds.z1 - H.bounds.z0);
    g.strokeStyle = P2.rgba('#ffffff', 0.18 + rnd() * 0.12); g.lineWidth = 1.1;
    const px = X(x), pz = Z(z), s = 2 + rnd() * 3;
    for (let q = 0; q < 3; q++) { const a = q / 3 * Math.PI; g.beginPath(); g.moveTo(px - Math.cos(a) * s, pz - Math.sin(a) * s); g.lineTo(px + Math.cos(a) * s, pz + Math.sin(a) * s); g.stroke(); }
  }
  drifts((x, y) => {   // a few footprints and pine needles in the drifts, gathered not sprinkled
    if (rnd() < 0.55) { g.fillStyle = P2.rgba(C.snowDeep, 0.3); g.beginPath(); g.ellipse(x, y, 2.2, 3.4, rnd(), 0, 7); g.fill(); }
    else { g.strokeStyle = P2.rgba(C.pineDark, 0.5); g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4 + rnd() * 3, y - 1.5); g.stroke(); }
  });
});

// ---- the pieces -----------------------------------------------------------------------------------------
let rnd = P2.rng(31);
const between = (a, b) => a + rnd() * (b - a);
const D = P2.draw2, S = P2.shade;

// a fir: a tiered triangle with scalloped branch edges, a star on the apex, a trunk at the foot
function firPts(w, h, tiers) {
  const N = 90, right = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, y = h * (0.02 + t * 0.98);
    const half = w * 0.5 * Math.pow(1 - t, 0.8) * (1 + 0.055 * Math.sin(t * tiers * Math.PI * 2 + 0.6));
    right.push([half, y]);
  }
  const pts = [[0, h * 1.02]];
  for (let i = N; i >= 0; i--) pts.push([-right[i][0], right[i][1]]);   // left edge, top -> bottom
  for (let i = 0; i <= N; i++) pts.push([right[i][0], right[i][1]]);    // right edge, bottom -> top
  return P2.roughen(pts, rnd);
}
const paintFir = (P) => {
  const { box } = P, w = box.w, h = box.h, cx = box.x0 + w / 2;
  P.gradient(S(C.pine, 0.08), S(C.pineDark, -0.14), 0.62); P.felt(0.5);
  P.parts((g, ink) => {
    // five branch tiers, alternating two greens, each with a paler lit crest
    for (let t = 0; t < 5; t++) {
      const y = box.y0 + h * (0.2 + t * 0.16), ww = w * (0.94 - t * 0.16);
      g.fillStyle = ink(t % 2 ? S(C.pine, 0.12) : S(C.pine, -0.05));
      g.beginPath(); g.moveTo(cx - ww / 2, y); g.quadraticCurveTo(cx, y + h * 0.09, cx + ww / 2, y); g.lineTo(cx, y - h * 0.05); g.closePath(); g.fill();
      g.fillStyle = ink(S(C.pineLight, 0.05), 'print');
      g.beginPath(); g.moveTo(cx - ww / 2, y); g.quadraticCurveTo(cx, y + h * 0.09, cx + ww / 2, y); g.lineTo(cx + ww / 2, y + h * 0.012); g.quadraticCurveTo(cx, y + h * 0.1, cx - ww / 2, y + h * 0.01); g.closePath(); g.fill();
    }
    g.fillStyle = ink(C.wood); D.rect(g, cx - w * 0.045, box.y0, w * 0.09, h * 0.09, 0.02);
  });
  // the star on the apex: five points, gold, and it glows
  const R = w * 0.15, sy = box.y1 - R * 1.05;
  P.draw((g) => {
    g.fillStyle = C.gold; g.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + k * Math.PI / 5, r = (k % 2 ? 0.44 : 1) * R;
      const px = cx + Math.cos(a) * r, py = sy + Math.sin(a) * r;
      k ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    g.closePath(); g.fill();
  });
  // ornaments: three inks, big enough to count, the warm ones also go into the glow map
  const orn = [];
  for (let k = 0; k < 30; k++) {
    const t = 0.16 + rnd() * 0.74, y = box.y0 + h * t;
    const half = w * 0.5 * Math.pow(1 - t, 0.8) * 0.72;
    orn.push([cx + (rnd() * 2 - 1) * half, y, w * (0.022 + rnd() * 0.02), [C.berry, C.gold, C.cream][Math.floor(rnd() * 3)]]);
  }
  P.draw((g) => {
    for (const [x, y, r, c] of orn) { g.fillStyle = P2.rgba(c, 0.97); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(x - r * 0.3, y + r * 0.3, r * 0.3, 0, 7); g.fill(); }
  });
  P.innerShade(S(C.pineDark, -0.5), { alpha: 0.4, blurPx: 10 });
};
// a wrapped gift: a box in three values, a ribbon cross, a bow and a contrasting lid
const giftPiece = (w, h, paper, ribbon) => P2.drawnPiece((gg, ink) => {
  gg.fillStyle = ink(paper); D.rect(gg, -w / 2, 0, w, h, 0.03);
  gg.fillStyle = ink(S(paper, -0.22), 'print'); D.rect(gg, -w / 2, h * 0.72, w, h * 0.1);
  gg.fillStyle = ink(ribbon); D.rect(gg, -w * 0.07, 0, w * 0.14, h);
  gg.fillStyle = ink(S(paper, 0.12), 'print'); D.rect(gg, -w * 0.42, h * 0.12, w * 0.84, h * 0.05);
  gg.fillStyle = ink(ribbon); D.ell(gg, -w * 0.14, h + 0.02, w * 0.14, h * 0.09);
  D.ell(gg, w * 0.14, h + 0.02, w * 0.14, h * 0.09);
}, { w: w * 1.24, h: h + 0.3, name: 'gift' });
// a lantern on a hook: iron post, a warm pane, snow on its cap
const lanternPiece = () => P2.drawnPiece((gg, ink) => {
  gg.fillStyle = ink(C.woodDark); D.rect(gg, -0.05, 0, 0.1, 2.05, 0.02);
  D.rect(gg, -0.34, 2.02, 0.34, 0.07, 0.02);
  gg.fillStyle = ink(C.woodDark); D.rect(gg, -0.36, 1.62, 0.34, 0.38, 0.03);
  gg.fillStyle = ink(C.warm); D.rect(gg, -0.31, 1.68, 0.24, 0.26, 0.02);
  gg.fillStyle = ink(C.cream, 'print'); D.rect(gg, -0.31, 1.8, 0.24, 0.03);
  gg.fillStyle = ink(C.snow); D.rect(gg, -0.4, 1.98, 0.42, 0.05, 0.02);
}, { w: 0.9, h: 2.12, name: 'lantern' });
// a cottage: a folded volume with a snow roof, lit panes, a chimney; the walls are cream plaster
const paintPlaster = (P) => {
  P.fill(C.cream);
  P.parts((g, ink) => { g.fillStyle = ink(C.woodDark); D.rect(g, P.box.x0, P.box.y0, P.box.w, P.box.h * 0.08); });
  P.innerShade('#8a7a68', { alpha: 0.3, blurPx: 7 });
};
const paintRoofSnow = (P) => {
  P.gradient(C.snow, C.snowShade, 0.7); P.felt(0.4);
  P.marks('dot', { color: '#ffffff', alpha: 0.35, size: 0.03, density: 0.5 });
};
// the girl: kneeling in the snow, hands clasped, head bowed, a long cloak — one drawn card + a back side
const girlPiece = () => P2.drawnPiece((gg, ink) => {
  // the cloak, a wide bell that touches the snow
  gg.fillStyle = ink(C.cloak);
  gg.beginPath(); gg.moveTo(-0.62, 0); gg.quadraticCurveTo(-0.5, 0.55, -0.3, 0.78); gg.lineTo(0.3, 0.78); gg.quadraticCurveTo(0.5, 0.55, 0.62, 0); gg.closePath(); gg.fill();
  gg.fillStyle = ink(C.cloakDark, 'print'); D.rect(gg, -0.62, 0.04, 1.24, 0.06);
  // knees and the folded legs under the hem
  gg.fillStyle = ink(C.cloakDark); D.ell(gg, -0.3, 0.1, 0.2, 0.12); D.ell(gg, 0.28, 0.12, 0.18, 0.1);
  // the torso and the collar
  gg.fillStyle = ink(C.cloak); D.rect(gg, -0.24, 0.74, 0.48, 0.46, 0.1);
  gg.fillStyle = ink(C.hat); D.poly(gg, [[-0.16, 1.2], [0.16, 1.2], [0.06, 1.06], [-0.06, 1.06]]);
  // the hands, clasped in front of the chest
  gg.fillStyle = ink(C.skin); D.ell(gg, -0.03, 0.92, 0.075, 0.06); D.ell(gg, 0.05, 0.94, 0.07, 0.055);
  // the head, bowed a little, and the hood
  gg.fillStyle = ink(C.skin); D.ell(gg, 0.02, 1.3, 0.2, 0.21);
  gg.fillStyle = ink(C.hair, 'print'); D.rect(gg, -0.16, 1.4, 0.34, 0.1, 0.04);
  gg.fillStyle = ink('#2a1608', 'print'); D.ell(gg, -0.05, 1.27, 0.022, 0.028); D.ell(gg, 0.09, 1.27, 0.022, 0.028);
  gg.fillStyle = ink('#c9845a', 'print'); D.ell(gg, -0.11, 1.21, 0.012, 0.012); D.ell(gg, 0.15, 1.21, 0.012, 0.012);
  gg.fillStyle = ink('#8a3a22', 'print'); D.rect(gg, 0.0, 1.16, 0.07, 0.018, 0.008);
  // the hood collar and a snowflake on the shoulder
  gg.fillStyle = ink(S(C.cloak, -0.15)); D.ell(gg, 0.02, 1.44, 0.24, 0.09);
  gg.fillStyle = ink(C.hat, 'print'); D.ell(gg, 0.02, 1.46, 0.19, 0.055);
}, { w: 1.52, h: 1.78, name: 'girl' });
// a fence section and a small fir for the back
const fencePiece = () => P2.drawnPiece((gg, ink) => {
  gg.fillStyle = ink(C.woodDark);
  for (let k = 0; k < 5; k++) D.rect(gg, -0.9 + k * 0.42, 0, 0.13, 0.95, 0.03);
  D.rect(gg, -1.0, 0.3, 2.0, 0.1, 0.02); D.rect(gg, -1.0, 0.62, 2.0, 0.1, 0.02);
  gg.fillStyle = ink(C.snow); D.rect(gg, -1.0, 0.72, 2.0, 0.06, 0.03);
}, { w: 2.1, h: 1.0, name: 'fence' });
// a snowman: two balls, a bucket hat, a scarf, twig arms
const snowmanPiece = () => P2.drawnPiece((gg, ink) => {
  gg.fillStyle = ink(C.snow); D.ell(gg, 0, 0.44, 0.44, 0.42); D.ell(gg, 0, 1.04, 0.3, 0.29);
  gg.fillStyle = ink(C.snowShade, 'print'); D.ell(gg, -0.14, 0.4, 0.14, 0.1);
  gg.fillStyle = ink(C.berry); D.rect(gg, -0.28, 0.78, 0.56, 0.08, 0.03);
  gg.fillStyle = ink('#2a1608', 'print'); D.ell(gg, -0.09, 1.1, 0.03, 0.03); D.ell(gg, 0.09, 1.1, 0.03, 0.03);
  gg.fillStyle = ink(C.gold); D.poly(gg, [[0, 1.04], [0.14, 1.0], [0, 0.98]]);
  gg.fillStyle = ink('#7a5a3a'); D.rect(gg, -0.34, 1.26, 0.68, 0.1, 0.04); D.rect(gg, -0.24, 1.34, 0.48, 0.22, 0.04);
  gg.fillStyle = ink(C.woodDark); D.rect(gg, -0.58, 0.76, 0.2, 0.05, 0.02); D.rect(gg, 0.36, 0.8, 0.22, 0.05, 0.02);
}, { w: 1.5, h: 1.62, name: 'snowman' });
// a heap of snow shaped like a bench end / a mound for the mid ground
const driftPiece = (w, h, col) => [P2.roughen(P2.shape.mound(rnd, { w, h, lobes: 7, depth: 0.12 }), rnd), (P) => {
  P.gradient(S(col, 0.06), S(col, -0.16), 0.7); P.felt(0.5);
  P.parts((g, ink) => { g.fillStyle = ink(S(col, -0.2)); D.ell(g, P.box.x0 + P.box.w * 0.55, P.box.y0 + P.box.h * 0.32, P.box.w * 0.42, P.box.h * 0.3); });
  P.innerShade(S(col, -0.55), { alpha: 0.3, blurPx: 8 });
}];

// ---- build ----------------------------------------------------------------------------------------------
const LIFE = { chimney: null };
const marks = [];
const mark = (x, z, r) => marks.push([x, z, r]);
function buildWorld() {
  // the fir: a slotted cross, so it reads from every angle the phone can turn to
  popup(firPts(9.2, 10.4, 5), paintFir, { x: TREE.x, z: TREE.z, cross: true, sway: 0.35, solid: 1.6 });
  mark(TREE.x, TREE.z, 2.2);
  H.spots.tree = [TREE.x, TREE.z, 10.4];
  for (const [y, k, d, dx] of [[1.4, 1.5, 6.5, 0.4], [3.6, 1.15, 7, -0.5], [6.4, 0.85, 7.5, 0.6], [8.6, 0.6, 7, 0]]) H.lamp(TREE.x + dx, y, TREE.z + 0.5, k, d);
  // the gifts heaped at the base: four different wraps, one tall, one flat, all in the sharp band
  const wraps = [[1.6, 1.2, C.berry, C.ribbonGold], [1.1, 1.5, C.cream, C.berry], [2.0, 0.9, C.gold, C.ribbon], [0.9, 0.8, C.cream, C.pine]];
  [[2.2, 0.9, 0], [1.0, 1.6, 0.3], [3.1, 1.7, -0.2], [0.4, 0.4, 0.7], [2.6, 2.3, 0.1]].forEach(([dx, dz, yaw], i) => {
    const [w, h, paper, rib] = wraps[i % wraps.length];
    popup(...giftPiece(w, h, paper, rib), { x: TREE.x + dx, z: TREE.z + dz, yaw, scale: 1.0, solid: 0.4 });
  });
  mark(TREE.x + 1.8, TREE.z + 1.2, 2.0);
  // the girl, kneeling before the tree with her hands clasped (still: no stride, no hero)
  popup(...girlPiece(), { x: GIRL.x, z: GIRL.z, yaw: 0.42, scale: 1.05, sway: 0 });
  H.spots.girl = [GIRL.x, GIRL.z];
  H.lamp(GIRL.x + 0.3, 1.1, GIRL.z + 0.2, 0.55, 3.4);
  // two lanterns framing the clearing, their warm pools registered with the harness
  for (const [x, z] of [[TREE.x + 4.6, TREE.z + 3.2], [TREE.x - 4.4, TREE.z + 2.6]]) {
    popup(...lanternPiece(), { x, z, yaw: (rnd() - 0.5) * 0.3, scale: 1.0, sway: 0 });
    H.lamp(x + 0.1, 1.9, z, 1.15, 6.5); mark(x, z, 1.0);
  }
  // the cottage: a folded volume, its windows warm, snow on the roof, smoke from the chimney
  {
    const node = boxFold({ w: 5.2, d: 4.2, wallH: 3.2, roofH: 2.0, paper: H.paper, seed: 91,
      paints: { front: paintPlaster, gable: paintPlaster, roof: paintRoofSnow }, print: H.cardOpts(COTTAGE.x, COTTAGE.z) });
    node.name = 'cottage';
    popup(null, null, { node, height: 5.2, x: COTTAGE.x, z: COTTAGE.z, yaw: COTTAGE.yaw, solid: 2.6 });
    H.glowing(node);
    for (const [dx, y] of [[-1.4, 1.7], [1.5, 1.7]]) H.lamp(COTTAGE.x + dx, y, COTTAGE.z + 2.2, 0.7, 5.5);
    mark(COTTAGE.x, COTTAGE.z, 3.6);
    LIFE.chimney = [COTTAGE.x + 0.6, 5.6, COTTAGE.z + 0.4];
  }
  // small firs and a fence behind, a snowman and drifts around the edges
  for (const [x, z, s] of [[7.2, -8.5, 0.8], [10.5, -4.2, 0.62], [-17.5, -4.0, 0.66], [12.5, 1.5, 0.5]]) {
    popup(firPts(9.2 * s, 10.4 * s, 5), paintFir, { x, z, cross: true, sway: 0.3, solid: 1.2 * s });
  }
  { const x = 8.6, z = 3.4; popup(...fencePiece(), { x, z, yaw: 0.16, scale: 1.0 }); mark(x, z, 2.2); }
  { const x = -7.8, z = 2.6; popup(...snowmanPiece(), { x, z, yaw: -0.25, scale: 0.95 }); mark(x, z, 1.6); }
  // drifts: three stepped values at the front edge and in the clearings
  for (const [x, z, w, h, col] of [[-7.5, 5.5, 6.5, 1.3, C.snow], [4.5, 6.2, 7.5, 1.5, C.snowMid], [10, 6.5, 6, 1.2, C.snowShade], [-13, 1.5, 5, 1.0, C.snowMid]]) {
    popup(...driftPiece(w, h, col), { x, z, yaw: (rnd() - 0.5) * 0.4, scale: 1, sway: 0 });
  }
  // the fill: clumps of small firs and drift cards around the clearing, only where the lens sees
  rnd = P2.rng(404);
  const cellSeed = (gx, gz, salt) => (Math.imul(Math.round(gx * 10), 73856093) ^ Math.imul(Math.round(gz * 10), 19349663) ^ Math.imul(salt, 83492791)) >>> 0;
  const placed = [];
  const freeAt = (x, z, m = 0) => Math.hypot(x - TREE.x, z - TREE.z) > 3.5 + m && Math.hypot(x - COTTAGE.x, z - COTTAGE.z) > 4.0 + m && Math.hypot(x - GIRL.x, z - GIRL.z) > 1.7 + m && placed.every(([px, pz]) => Math.hypot(x - px, z - pz) > 1.9 + m);
  const fillGroups = (see) => { for (let gz = -20; gz <= 14; gz += 2.2 * FILL) for (let gx = -22; gx <= 22; gx += 2.2 * FILL) {
    rnd = P2.rng(cellSeed(gx, gz, 7));
    const x = gx + (rnd() - 0.5) * 2.2, z = gz + (rnd() - 0.5) * 2.2;
    if (!see(x, z, 0.12, 2) || !freeAt(x, z, 0.4)) continue;
    placed.push([x, z]);
    if (rnd() < 0.42) popup(firPts(9.2 * (0.4 + rnd() * 0.35), 10.4 * (0.4 + rnd() * 0.35), 5), paintFir, { x, z, cross: true, sway: 0.3 });
    else if (rnd() < 0.55) popup(...driftPiece(3 + rnd() * 2.4, 0.9 + rnd() * 0.7, [C.snow, C.snowMid, C.snowShade][Math.floor(rnd() * 3)]), { x, z, yaw: (rnd() - 0.5) * 0.6 });
    else popup(...snowmanPiece(), { x, z, yaw: (rnd() - 0.5) * 0.8, scale: 0.5 + rnd() * 0.25 });
  } };
  fillGroups(H.inFrame);
  // 16:9 sees further sideways: dress the ring the walking/rotating camera can bring in
  const ring = (x, z, m, y) => H.inReach(x, z, 0.02, y) && !H.inFrame(x, z, m, y);
  RES = 0.75; fillGroups(ring); RES = 1;
  // dark firs at the far corners: the night needs to fall off at the edges, and they give the clearing a frame
  for (const [x, z, s0] of [[-15, -14, 1.0], [16, -13, 0.9], [-20, -2, 0.8], [19, -1, 0.75]]) {
    popup(firPts(9.2 * s0, 10.4 * s0, 5), paintFir, { x, z, cross: true, sway: 0.25, solid: 1.2 * s0 });
  }
  // big blurred drifts over the bottom edge sell the miniature scale
  rnd = P2.rng(505);
  for (const [sx, dz, s] of [[-1.02, 3.6, 1.5], [0.15, 4.4, 1.7], [1.05, 3.9, 1.45]]) {
    const p = H.groundAt(sx, -1); if (!p) continue;
    popup(...driftPiece(5.5 * s, 1.6 * s, C.snow), { x: p.x, z: p.z + dz, yaw: rnd(), scale: 1 });
  }
}
// ---- test card -------------------------------------------------------------------------------------------
if (flags.TEST) {
  popup(firPts(9.2, 10.4, 5), paintFir, { x: 0, z: -2, cross: true });
  popup(...girlPiece(), { x: 2, z: 0, yaw: 0.3, scale: 1.05 });
  popup(...giftPiece(1.4, 1.1, C.berry, C.ribbonGold), { x: -1.6, z: 1.4, yaw: 0.2 });
} else buildWorld();

// ---- a living night --------------------------------------------------------------------------------------
if (!flags.TEST) {
  const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 17, wind: [0.5, 0.86] });
  life.fallers({ count: Math.round(150 * (LITE ? 0.6 : 1)), cut: 'disc', colors: ['#ffffff', '#eaf0fa', '#d7e2f2'], size: [0.12, 0.2], fall: [0.35, 0.7], sway: 0.8, land: 12 });
  life.motes({ count: Math.round(26 * (LITE ? 0.6 : 1)), colors: [C.warm, '#ffe6b0'], cut: 'disc', size: [0.05, 0.09], speed: [0.1, 0.25], height: [0.6, 6], rise: 0.12, glow: 1 });
  life.puffs({ at: LIFE.chimney ? [LIFE.chimney] : [], perEmitter: 2, life: 5, rise: 0.4, size: [0.18, 0.34], colors: ['#dfe6f2', '#cbd6e8'] });
  life.mist({ count: 4, size: [6, 9], y: 0.5, alpha: 0.06, color: '#c8d6ea' });
  life.setNight(1);
  life.reset(H.target);
  H.onStep((t, dt) => life.update(dt, H.target));
  H.onRestart(() => life.reset(H.target));
}

H.start();
