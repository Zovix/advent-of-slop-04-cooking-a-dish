// Christmas cookies — Day 4 of Advent of AI Slop.
//
// An interactive cookie kitchen, drawn entirely with Canvas 2D:
//   intro -> pick a cutter -> stamp the dough -> decorate -> bake -> serve.
// No assets, no libraries: every cookie, cutter, oven and sprinkle is code.

const W = 960;
const H = 640;

const app = document.querySelector<HTMLElement>('#app');
if (app === null) throw new Error('Missing #app in index.html');

const canvas = document.createElement('canvas');
app.append(canvas);
const maybeCtx = canvas.getContext('2d');
if (maybeCtx === null) throw new Error('Canvas 2D is not available');
const ctx: CanvasRenderingContext2D = maybeCtx;

// ---------------------------------------------------------------- palette

const PAL = {
  wallTop: '#3a2418',
  wallBottom: '#59331f',
  counter: '#7a4a28',
  counterEdge: '#5d371d',
  dough: '#eed3a0',
  doughEdge: '#d8b273',
  crust: '#c99a55',
  board: '#a86e3f',
  boardEdge: '#7d4f2a',
  ink: '#fff3dd',
  inkDim: '#d9bfa0',
  accent: '#e2ab2f',
  red: '#c0392b',
  green: '#2e7d4f',
  panel: '#2c1b10',
  panelEdge: '#1c110a',
};

const ICING_COLORS = ['#d64545', '#3f9963', '#f2c14e', '#fff6ea', '#7fb2e5', '#c77dab'];
const SPRINKLE_COLORS = ['#d64545', '#3f9963', '#f2c14e', '#7fb2e5', '#c77dab', '#fff6ea'];

// ---------------------------------------------------------------- shapes

type Shape = 'star' | 'tree' | 'heart' | 'gingerbread' | 'bell' | 'round';

const SHAPES: { id: Shape; label: string }[] = [
  { id: 'star', label: 'Star' },
  { id: 'tree', label: 'Tree' },
  { id: 'gingerbread', label: 'Gingerbread' },
  { id: 'heart', label: 'Heart' },
  { id: 'bell', label: 'Bell' },
  { id: 'round', label: 'Snowball' },
];

// Every shape is a list of sub-paths drawn twice: once stroked thick with the
// crust colour, once filled with the dough colour. The overlapping strokes and
// fills union into one silhouette with a piped-looking edge, which is how a
// gingerbread man or a tree gets an outline without any outline maths.

type Part =
  | { kind: 'poly'; pts: [number, number][]; close?: boolean }
  | { kind: 'circle'; x: number; y: number; r: number }
  | { kind: 'ellipse'; x: number; y: number; rx: number; ry: number }
  | { kind: 'limb'; x1: number; y1: number; x2: number; y2: number; w: number }
  | { kind: 'curve'; fn: (c: CanvasRenderingContext2D) => void };

function starPts(cx: number, cy: number, r: number, points = 5, inner = 0.5): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i < points * 2; i++) {
    const a = (Math.PI * i) / points - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * inner;
    pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
  }
  return pts;
}

function shapeParts(shape: Shape, r: number): Part[] {
  switch (shape) {
    case 'star':
      return [{ kind: 'poly', pts: starPts(0, 0, r) }];
    case 'tree':
      return [
        { kind: 'poly', pts: [[0, -r], [-r * 0.55, -r * 0.25], [r * 0.55, -r * 0.25]] },
        { kind: 'poly', pts: [[0, -r * 0.6], [-r * 0.75, r * 0.35], [r * 0.75, r * 0.35]] },
        { kind: 'poly', pts: [[0, -r * 0.15], [-r * 0.9, r], [r * 0.9, r]] },
        { kind: 'poly', pts: [[-r * 0.18, r], [r * 0.18, r], [r * 0.18, r * 1.05], [-r * 0.18, r * 1.05]] },
      ];
    case 'heart':
      return [
        {
          kind: 'curve',
          fn: (c) => {
            c.moveTo(0, r * 0.9);
            c.bezierCurveTo(-r * 1.4, -r * 0.1, -r * 0.7, -r * 1.1, 0, -r * 0.35);
            c.bezierCurveTo(r * 0.7, -r * 1.1, r * 1.4, -r * 0.1, 0, r * 0.9);
          },
        },
      ];
    case 'gingerbread':
      return [
        // head
        { kind: 'circle', x: 0, y: -r * 0.6, r: r * 0.38 },
        // torso
        { kind: 'limb', x1: 0, y1: -r * 0.3, x2: 0, y2: r * 0.32, w: r * 0.52 },
        // arms, angled slightly down from the shoulders
        { kind: 'limb', x1: 0, y1: -r * 0.18, x2: -r * 0.8, y2: r * 0.02, w: r * 0.24 },
        { kind: 'limb', x1: 0, y1: -r * 0.18, x2: r * 0.8, y2: r * 0.02, w: r * 0.24 },
        // legs, splayed apart from the hips
        { kind: 'limb', x1: 0, y1: r * 0.25, x2: -r * 0.42, y2: r * 0.92, w: r * 0.28 },
        { kind: 'limb', x1: 0, y1: r * 0.25, x2: r * 0.42, y2: r * 0.92, w: r * 0.28 },
      ];
    case 'bell':
      return [
        {
          kind: 'curve',
          fn: (c) => {
            c.moveTo(-r * 0.85, r * 0.45);
            c.bezierCurveTo(-r * 0.75, -r * 0.2, -r * 0.5, -r * 0.9, 0, -r * 0.9);
            c.bezierCurveTo(r * 0.5, -r * 0.9, r * 0.75, -r * 0.2, r * 0.85, r * 0.45);
            c.lineTo(-r * 0.85, r * 0.45);
          },
        },
        { kind: 'circle', x: 0, y: r * 0.62, r: r * 0.22 },
      ];
    case 'round':
      return [{ kind: 'circle', x: 0, y: 0, r: r * 0.9 }];
  }
}

function tracePart(c: CanvasRenderingContext2D, p: Part): void {
  switch (p.kind) {
    case 'poly': {
      const [first, ...rest] = p.pts;
      if (first === undefined) return;
      c.moveTo(first[0], first[1]);
      for (const [x, y] of rest) c.lineTo(x, y);
      if (p.close !== false) c.closePath();
      break;
    }
    case 'circle':
      c.moveTo(p.x + p.r, p.y);
      c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      break;
    case 'ellipse':
      c.moveTo(p.x + p.rx, p.y);
      c.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
      break;
    case 'limb':
      c.moveTo(p.x1, p.y1);
      c.lineTo(p.x2, p.y2);
      break;
    case 'curve':
      p.fn(c);
      break;
  }
}

function shapeRadius(shape: Shape, r: number): number {
  // A rough bounding radius, for hit tests and layout.
  switch (shape) {
    case 'tree':
      return r * 1.15;
    case 'gingerbread':
      return r * 1.2;
    case 'bell':
      return r * 1.1;
    default:
      return r;
  }
}

// ---------------------------------------------------------------- cookies & decorations

type DecoKind = 'dots' | 'drizzle' | 'sprinkles' | 'face';
type DecoTool = DecoKind | null;

interface Deco {
  kind: DecoKind;
  color: string;
  x: number; // normalised, in units of the cookie radius
  y: number;
  seed: number;
}

interface Cookie {
  shape: Shape;
  x: number;
  y: number;
  r: number;
  decos: Deco[];
  stampT: number; // seconds since stamped, for the squash animation
}

// ---------------------------------------------------------------- game state

type Phase = 'intro' | 'cutter' | 'cut' | 'decorate' | 'bake' | 'serve';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  grav: number;
}

interface Button {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

const state = {
  phase: 'intro' as Phase,
  time: 0,
  fade: 0, // 1 right after a transition, fades to 0
  shape: 'star' as Shape,
  cookies: [] as Cookie[],
  icing: ICING_COLORS[0] as string,
  tool: 'dots' as DecoKind,
  bake: 0, // 0 raw .. 1+ burnt
  pulling: false,
  outcome: null as null | { rating: number; lines: string[] },
  pointer: { x: -100, y: -100, down: false },
  hover: null as string | null,
};

const particles: Particle[] = [];
let buttons: Button[] = [];

const BAKE_RATE = 1 / 7.5; // full burn in ~7.5 s if left alone
const SWEET_LOW = 0.68;
const SWEET_HIGH = 0.86;

// ---------------------------------------------------------------- small helpers

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

function hexRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixHex(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexRgb(a);
  const [r2, g2, b2] = hexRgb(b);
  return `rgb(${Math.round(lerp(r1, r2, t))},${Math.round(lerp(g1, g2, t))},${Math.round(lerp(b1, b2, t))})`;
}

function seeded(seed: number, i: number): number {
  // deterministic pseudo-random in [0,1) from two numbers
  const x = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}

function text(
  str: string,
  x: number,
  y: number,
  size: number,
  color: string,
  align: CanvasTextAlign = 'center',
  weight = '700',
): void {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function addParticles(n: number, x: number, y: number, color: string, opts: Partial<Particle> = {}): void {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 20 + Math.random() * 80;
    particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 30,
      life: 0,
      max: 0.5 + Math.random() * 0.6,
      size: 2 + Math.random() * 3,
      color,
      grav: 160,
      ...opts,
    });
  }
}

// ---------------------------------------------------------------- drawing: cookie

function drawCookie(
  c: CanvasRenderingContext2D,
  shape: Shape,
  r: number,
  fill: string,
  edge: string,
  decos: Deco[] = [],
  bake = 0,
): void {
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const parts = shapeParts(shape, r);
  // crust pass: thick stroke in the edge colour
  c.beginPath();
  for (const p of parts) tracePart(c, p);
  c.strokeStyle = edge;
  for (const p of parts) {
    c.lineWidth = p.kind === 'limb' ? (p.w + r * 0.16) : r * 0.16;
    if (p.kind === 'limb') {
      c.beginPath();
      tracePart(c, p);
      c.stroke();
    } else {
      c.stroke();
    }
  }
  // dough pass
  for (const p of parts) {
    if (p.kind === 'limb') {
      c.beginPath();
      c.moveTo(p.x1, p.y1);
      c.lineTo(p.x2, p.y2);
      c.lineWidth = p.w;
      c.strokeStyle = fill;
      c.stroke();
    } else {
      c.beginPath();
      tracePart(c, p);
      c.fillStyle = fill;
      c.strokeStyle = fill;
      c.lineWidth = r * 0.04;
      c.fill();
      c.stroke();
    }
  }
  // baked speckles
  if (bake > 0.25) {
    c.fillStyle = `rgba(120,70,20,${clamp((bake - 0.25) * 0.5, 0, 0.35)})`;
    for (let i = 0; i < 10; i++) {
      const a = seeded(shape.length, i) * Math.PI * 2;
      const d = seeded(i, shape.length) * r * 0.7;
      c.beginPath();
      c.arc(Math.cos(a) * d, Math.sin(a) * d, r * 0.05, 0, Math.PI * 2);
      c.fill();
    }
  }
  // decorations
  for (const d of decos) drawDeco(c, d, r);
  c.restore();
}

function drawDeco(c: CanvasRenderingContext2D, d: Deco, r: number): void {
  const x = d.x * r;
  const y = d.y * r;
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  switch (d.kind) {
    case 'dots':
      c.fillStyle = d.color;
      c.beginPath();
      c.arc(x, y, r * 0.09, 0, Math.PI * 2);
      c.fill();
      break;
    case 'drizzle': {
      c.strokeStyle = d.color;
      c.lineWidth = r * 0.07;
      c.beginPath();
      const w = r * 0.75;
      const n = 6;
      for (let i = 0; i <= n; i++) {
        const px = x - w / 2 + (w * i) / n;
        const py = y + (i % 2 === 0 ? -r * 0.09 : r * 0.09);
        if (i === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.stroke();
      break;
    }
    case 'sprinkles':
      for (let i = 0; i < 6; i++) {
        const a = seeded(d.seed, i) * Math.PI * 2;
        const dist = seeded(d.seed, i + 40) * r * 0.32;
        const rot = seeded(d.seed, i + 80) * Math.PI;
        c.save();
        c.translate(x + Math.cos(a) * dist, y + Math.sin(a) * dist);
        c.rotate(rot);
        c.strokeStyle = SPRINKLE_COLORS[i % SPRINKLE_COLORS.length] as string;
        c.lineWidth = r * 0.06;
        c.beginPath();
        c.moveTo(-r * 0.08, 0);
        c.lineTo(r * 0.08, 0);
        c.stroke();
        c.restore();
      }
      break;
    case 'face': {
      c.fillStyle = d.color;
      c.strokeStyle = d.color;
      c.lineWidth = r * 0.06;
      c.beginPath();
      c.arc(x - r * 0.18, y - r * 0.08, r * 0.055, 0, Math.PI * 2);
      c.arc(x + r * 0.18, y - r * 0.08, r * 0.055, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.arc(x, y + r * 0.05, r * 0.2, Math.PI * 0.15, Math.PI * 0.85);
      c.stroke();
      break;
    }
  }
  c.restore();
}

// ---------------------------------------------------------------- drawing: chrome

function drawButton(id: string, label: string, cx: number, cy: number, enabled = true): void {
  ctx.font = '700 20px system-ui, sans-serif';
  const w = Math.max(180, ctx.measureText(label).width + 90);
  const h = 52;
  const x = cx - w / 2;
  const y = cy - h / 2;
  const hot = enabled && (state.hover === `btn:${id}` || state.pointer.down);
  ctx.save();
  roundRect(ctx, x, y + (hot ? 2 : 4), w, h, 14);
  ctx.fillStyle = PAL.panelEdge;
  ctx.fill();
  roundRect(ctx, x, y + (hot ? 0 : 2), w, h, 14);
  ctx.fillStyle = enabled ? (hot ? '#f0b93a' : PAL.accent) : '#6b5b45';
  ctx.fill();
  text(label, cx, cy + (hot ? 1 : 3), 20, '#3a2408');
  ctx.restore();
  if (enabled) buttons.push({ id: `btn:${id}`, x, y, w, h });
}

function drawBackground(): void {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, PAL.wallTop);
  g.addColorStop(1, PAL.wallBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // counter
  ctx.fillStyle = PAL.counter;
  ctx.fillRect(0, H - 130, W, 130);
  ctx.fillStyle = PAL.counterEdge;
  ctx.fillRect(0, H - 130, W, 8);
  // soft vignette
  const v = ctx.createRadialGradient(W / 2, H / 2, H / 3, W / 2, H / 2, H);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}

function drawHeading(title: string, hint: string): void {
  text(title, W / 2, 64, 34, PAL.ink);
  text(hint, W / 2, 102, 17, PAL.inkDim, 'center', '400');
}

// ---------------------------------------------------------------- phase: intro

function updateIntro(_dt: number): void {}

function drawIntro(): void {
  drawBackground();
  text('Christmas cookies', W / 2, 170, 58, PAL.ink);
  text('An interactive cookie kitchen', W / 2, 222, 20, PAL.inkDim, 'center', '400');

  // a row of cookies gently bobbing
  const shapes: Shape[] = ['star', 'tree', 'gingerbread', 'heart', 'bell', 'round'];
  shapes.forEach((s, i) => {
    const x = W / 2 + (i - 2.5) * 120;
    const y = 340 + Math.sin(state.time * 2 + i) * 8;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(state.time * 1.3 + i * 1.7) * 0.12);
    drawCookie(ctx, s, 42, PAL.dough, PAL.doughEdge);
    ctx.restore();
  });

  drawButton('start', 'Start baking', W / 2, 480);
}

// ---------------------------------------------------------------- phase: cutter

function cutterLayout(): { id: Shape; x: number; y: number }[] {
  return SHAPES.map((s, i) => ({
    id: s.id,
    x: W / 2 + (i - (SHAPES.length - 1) / 2) * 145,
    y: 320,
  }));
}

function updateCutter(_dt: number): void {
  let hover: string | null = null;
  for (const c of cutterLayout()) {
    const dx = state.pointer.x - c.x;
    const dy = state.pointer.y - c.y;
    if (dx * dx + dy * dy < 60 * 60) hover = `shape:${c.id}`;
  }
  state.hover = hover;
}

function drawCutter(): void {
  drawBackground();
  drawHeading('Pick a cookie cutter', 'Click one to stamp its shape into the dough.');
  for (const c of cutterLayout()) {
    const sel = SHAPES.find((s) => s.id === c.id);
    const hot = state.hover === `shape:${c.id}`;
    ctx.save();
    ctx.translate(c.x, c.y);
    // plate under the cutter
    ctx.beginPath();
    ctx.arc(0, 0, 58, 0, Math.PI * 2);
    ctx.fillStyle = hot ? '#4a2d1a' : PAL.panel;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = hot ? PAL.accent : PAL.panelEdge;
    ctx.stroke();
    // cutter: metal outline of the shape
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (const p of shapeParts(c.id, 34)) tracePart(ctx, p);
    ctx.strokeStyle = hot ? '#ffe9b0' : '#c9cdd4';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.restore();
    if (sel !== undefined) text(sel.label, c.x, c.y + 88, 15, hot ? PAL.accent : PAL.inkDim, 'center', hot ? '700' : '400');
    buttons.push({ id: `shape:${c.id}`, x: c.x - 58, y: c.y - 58, w: 116, h: 116 });
  }
}

// ---------------------------------------------------------------- phase: cut

const DOUGH = { x: W / 2, y: 350, w: 560, h: 300 };
const COOKIE_R = 48;
const MIN_COOKIES = 3;
const MAX_COOKIES = 6;

function updateCut(dt: number): void {
  for (const c of state.cookies) c.stampT += dt;
}

function stampCookie(x: number, y: number): void {
  if (state.cookies.length >= MAX_COOKIES) return;
  const inside =
    Math.abs(x - DOUGH.x) < DOUGH.w / 2 - 30 && Math.abs(y - DOUGH.y) < DOUGH.h / 2 - 30;
  if (!inside) return;
  for (const c of state.cookies) {
    const dx = c.x - x;
    const dy = c.y - y;
    if (dx * dx + dy * dy < (COOKIE_R * 1.7) ** 2) {
      addParticles(4, x, y, '#c0392b');
      return; // too close to another cookie
    }
  }
  state.cookies.push({ shape: state.shape, x, y, r: COOKIE_R, decos: [], stampT: 0 });
  addParticles(10, x, y, '#f4e6c8', { grav: 60, size: 1.5 });
}

function drawCut(): void {
  drawBackground();
  const n = state.cookies.length;
  const hint =
    n >= MIN_COOKIES
      ? `Click the dough to stamp more (${n}/${MAX_COOKIES}) — or swap the cutter on the right for a different shape.`
      : `Click the dough to stamp ${MIN_COOKIES}–${MAX_COOKIES} cookies; the cutter on the right swaps shapes.`;
  drawHeading('Roll out the dough', hint);

  // board
  roundRect(ctx, DOUGH.x - DOUGH.w / 2 - 40, DOUGH.y - DOUGH.h / 2 - 30, DOUGH.w + 80, DOUGH.h + 60, 26);
  ctx.fillStyle = PAL.board;
  ctx.fill();
  ctx.strokeStyle = PAL.boardEdge;
  ctx.lineWidth = 6;
  ctx.stroke();

  // dough
  roundRect(ctx, DOUGH.x - DOUGH.w / 2, DOUGH.y - DOUGH.h / 2, DOUGH.w, DOUGH.h, 60);
  ctx.fillStyle = PAL.dough;
  ctx.fill();
  ctx.strokeStyle = PAL.doughEdge;
  ctx.lineWidth = 5;
  ctx.stroke();
  // flour speckles
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  for (let i = 0; i < 40; i++) {
    const x = DOUGH.x - DOUGH.w / 2 + seeded(1, i) * DOUGH.w;
    const y = DOUGH.y - DOUGH.h / 2 + seeded(2, i) * DOUGH.h;
    ctx.beginPath();
    ctx.arc(x, y, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // stamped cookies
  for (const c of state.cookies) {
    const s = c.stampT < 0.25 ? 1 + (1 - c.stampT / 0.25) * 0.25 : 1;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(s, 2 - s);
    drawCookie(ctx, c.shape, c.r, PAL.dough, PAL.doughEdge);
    ctx.restore();
  }

  // cutter ghost follows the pointer
  if (n < MAX_COOKIES && state.pointer.y > 0) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.translate(state.pointer.x, state.pointer.y);
    ctx.beginPath();
    for (const p of shapeParts(state.shape, COOKIE_R)) tracePart(ctx, p);
    ctx.strokeStyle = '#e8edf5';
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
  }

  if (n >= MIN_COOKIES) drawButton('toDecorate', 'To the icing →', W / 2, H - 62);

  drawCutterPicker();
}

// The cutter palette shown during the cut phase: switching here stamps a
// different shape into the same batch.
function drawCutterPicker(): void {
  const px = 880;
  text('Cutter', px, 152, 15, PAL.inkDim);
  SHAPES.forEach((s, i) => {
    const y = 198 + i * 62;
    const sel = state.shape === s.id;
    const dx = state.pointer.x - px;
    const dy = state.pointer.y - y;
    const hot = dx * dx + dy * dy < 27 * 27;
    ctx.beginPath();
    ctx.arc(px, y, 27, 0, Math.PI * 2);
    ctx.fillStyle = hot ? '#4a2d1a' : PAL.panel;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = sel ? PAL.accent : PAL.panelEdge;
    ctx.stroke();
    ctx.save();
    ctx.translate(px, y);
    ctx.beginPath();
    for (const p of shapeParts(s.id, 16)) tracePart(ctx, p);
    ctx.strokeStyle = sel ? '#ffe9b0' : hot ? '#e8edf5' : '#c9cdd4';
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
    buttons.push({ id: `shape:${s.id}`, x: px - 27, y: y - 27, w: 54, h: 54 });
  });
  const sel = SHAPES.find((s) => s.id === state.shape);
  if (sel !== undefined) text(sel.label, px, 545, 14, PAL.accent);
}

// ---------------------------------------------------------------- phase: decorate

const DECO_TOOLS: { id: DecoKind; label: string }[] = [
  { id: 'dots', label: 'Dots' },
  { id: 'drizzle', label: 'Zigzag' },
  { id: 'sprinkles', label: 'Sprinkles' },
  { id: 'face', label: 'Face' },
];

function decorateSlots(): { x: number; y: number }[] {
  const slots: { x: number; y: number }[] = [];
  const n = state.cookies.length;
  const perRow = Math.min(3, n);
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / perRow);
    const col = i % perRow;
    const rowCount = Math.min(perRow, n - row * perRow);
    slots.push({
      x: 60 + 240 + (col - (rowCount - 1) / 2) * 170,
      y: 220 + row * 190,
    });
  }
  return slots;
}

function cookieIndexAt(x: number, y: number): number {
  const slots = decorateSlots();
  for (let i = 0; i < state.cookies.length; i++) {
    const c = state.cookies[i];
    const s = slots[i];
    if (c === undefined || s === undefined) continue;
    const dx = x - s.x;
    const dy = y - s.y;
    if (dx * dx + dy * dy < (c.r * 1.3) ** 2) return i;
  }
  return -1;
}

function updateDecorate(dt: number): void {
  void dt;
  const hover = cookieIndexAt(state.pointer.x, state.pointer.y);
  state.hover = hover >= 0 ? `cookie:${hover}` : null;
}

function applyDeco(c: Cookie, x: number, y: number): void {
  const nx = clamp((x - 0) / c.r, -0.7, 0.7);
  const ny = clamp(y / c.r, -0.7, 0.7);
  c.decos.push({
    kind: state.tool,
    color: state.icing,
    x: nx,
    y: ny,
    seed: Math.random() * 1000,
  });
  addParticles(5, c.x, c.y, state.icing, { grav: 80 });
}

function drawDecorate(): void {
  drawBackground();
  const done = state.cookies.filter((c) => c.decos.length >= 2).length;
  drawHeading(
    'Pipe the icing',
    `Pick a colour and a tool, then click a cookie. ${done}/${state.cookies.length} cookies decorated (2 each).`,
  );

  // tray
  roundRect(ctx, 40, 140, 580, 420, 24);
  ctx.fillStyle = '#4a2d1a';
  ctx.fill();
  ctx.strokeStyle = PAL.boardEdge;
  ctx.lineWidth = 5;
  ctx.stroke();

  const slots = decorateSlots();
  state.cookies.forEach((c, i) => {
    const s = slots[i];
    if (s === undefined) return;
    ctx.save();
    ctx.translate(s.x, s.y);
    const ready = c.decos.length >= 2;
    ctx.beginPath();
    ctx.arc(0, 0, c.r * 1.18, 0, Math.PI * 2);
    ctx.fillStyle = ready ? 'rgba(63,153,99,0.18)' : 'rgba(255,243,221,0.06)';
    ctx.fill();
    if (ready) {
      ctx.strokeStyle = PAL.green;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    drawCookie(ctx, c.shape, c.r, PAL.dough, PAL.doughEdge, c.decos);
    ctx.restore();
  });

  // palette panel
  roundRect(ctx, 650, 140, 270, 420, 24);
  ctx.fillStyle = PAL.panel;
  ctx.fill();
  ctx.strokeStyle = PAL.panelEdge;
  ctx.lineWidth = 5;
  ctx.stroke();

  text('Icing', 785, 176, 18, PAL.ink);
  ICING_COLORS.forEach((col, i) => {
    const x = 785 + ((i % 3) - 1) * 64;
    const y = 226 + Math.floor(i / 3) * 64;
    const sel = state.icing === col;
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    if (sel) {
      ctx.lineWidth = 4;
      ctx.strokeStyle = PAL.ink;
      ctx.stroke();
    }
    buttons.push({ id: `icing:${i}`, x: x - 26, y: y - 26, w: 52, h: 52 });
  });

  text('Tool', 785, 340, 18, PAL.ink);
  DECO_TOOLS.forEach((t, i) => {
    const y = 386 + i * 46;
    const sel = state.tool === t.id;
    roundRect(ctx, 676, y - 18, 218, 36, 10);
    ctx.fillStyle = sel ? PAL.accent : PAL.panelEdge;
    ctx.fill();
    text(t.label, 785, y, 15, sel ? '#3a2408' : PAL.inkDim);
    buttons.push({ id: `tool:${t.id}`, x: 676, y: y - 18, w: 218, h: 36 });
  });

  if (done === state.cookies.length) drawButton('toBake', 'Into the oven →', W / 2, H - 62);
}

// ---------------------------------------------------------------- phase: bake

function updateBake(dt: number): void {
  if (!state.pulling) {
    state.bake = clamp(state.bake + dt * BAKE_RATE, 0, 1.35);
    if (state.bake > 0.92 && Math.random() < dt * 14) {
      addParticles(1, 480 + Math.random() * 120 - 60, 300, 'rgba(90,90,90,0.5)', {
        grav: -60,
        size: 6 + Math.random() * 8,
        max: 1.4,
      });
    }
  }
}

function bakeColor(): { fill: string; edge: string } {
  const b = state.bake;
  const fill =
    b < 0.5 ? mixHex(PAL.dough, '#e0a95e', b / 0.5) : mixHex('#e0a95e', '#7a4a1e', clamp((b - 0.5) / 0.45, 0, 1));
  const edge = b < 0.5
    ? mixHex(PAL.doughEdge, '#c98f45', b / 0.5)
    : mixHex('#c98f45', '#3c2410', clamp((b - 0.5) / 0.5, 0, 1));
  return { fill, edge };
}

function drawBake(): void {
  drawBackground();
  drawHeading('Bake', 'Watch the colour. Pull them out in the golden zone — not a second later.');

  // oven
  const ox = 280, oy = 150, ow = 400, oh = 300;
  roundRect(ctx, ox - 20, oy - 20, ow + 40, oh + 40, 20);
  ctx.fillStyle = '#31404d';
  ctx.fill();
  ctx.strokeStyle = '#1d2830';
  ctx.lineWidth = 8;
  ctx.stroke();
  // interior glow
  const glow = ctx.createRadialGradient(ox + ow / 2, oy + oh * 0.75, 20, ox + ow / 2, oy + oh * 0.75, ow * 0.7);
  glow.addColorStop(0, `rgba(255,${Math.round(150 - state.bake * 90)},40,0.85)`);
  glow.addColorStop(1, 'rgba(120,40,10,0.9)');
  roundRect(ctx, ox, oy, ow, oh, 10);
  ctx.fillStyle = glow;
  ctx.fill();
  // rack
  ctx.strokeStyle = 'rgba(20,20,20,0.8)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(ox + 12, oy + oh - 40);
  ctx.lineTo(ox + ow - 12, oy + oh - 40);
  ctx.stroke();
  // cookies on the tray
  const { fill, edge } = bakeColor();
  const n = state.cookies.length;
  state.cookies.forEach((c, i) => {
    const x = ox + ow / 2 + ((i % 3) - 1) * 110;
    const y = oy + oh - 80 - Math.floor(i / 3) * 90;
    ctx.save();
    ctx.translate(x, y);
    drawCookie(ctx, c.shape, 42, fill, edge, c.decos, state.bake);
    ctx.restore();
  });

  // meter
  const mx = 180, mw = 600, my = 520;
  roundRect(ctx, mx - 10, my - 16, mw + 20, 32, 16);
  ctx.fillStyle = PAL.panel;
  ctx.fill();
  const meter = ctx.createLinearGradient(mx, 0, mx + mw, 0);
  meter.addColorStop(0, '#e8d3a8');
  meter.addColorStop(0.6, '#e0a95e');
  meter.addColorStop(SWEET_LOW, '#f2c14e');
  meter.addColorStop(SWEET_HIGH, '#e0a95e');
  meter.addColorStop(0.95, '#7a4a1e');
  meter.addColorStop(1, '#241a12');
  roundRect(ctx, mx, my - 9, mw, 18, 9);
  ctx.fillStyle = meter;
  ctx.fill();
  // sweet zone brackets
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(mx + mw * SWEET_LOW, my - 14, mw * (SWEET_HIGH - SWEET_LOW), 28);
  // marker
  const px = mx + mw * clamp(state.bake / 1.35, 0, 1);
  ctx.beginPath();
  ctx.moveTo(px, my - 22);
  ctx.lineTo(px - 8, my - 34);
  ctx.lineTo(px + 8, my - 34);
  ctx.closePath();
  ctx.fillStyle = PAL.ink;
  ctx.fill();

  drawButton('pull', 'Pull them out!', W / 2, H - 50);
}

// ---------------------------------------------------------------- phase: serve

function judge(): void {
  const b = state.bake;
  const lines: string[] = [];
  let score = 0;

  let bakeScore = 0;
  if (b >= SWEET_LOW && b <= SWEET_HIGH) {
    bakeScore = 2;
    lines.push('Baked to golden perfection.');
  } else if (b < SWEET_LOW) {
    bakeScore = 1;
    lines.push(b < 0.35 ? 'Barely baked — the dough is still pale.' : 'A little underbaked, but edible.');
  } else if (b <= 1.05) {
    bakeScore = 1;
    lines.push('A shade too dark, but that is flavour to some.');
  } else {
    lines.push('These are charcoal. The smoke alarm is proud.');
  }
  score += bakeScore;

  const total = state.cookies.reduce((s, c) => s + c.decos.length, 0);
  const colors = new Set(state.cookies.flatMap((c) => c.decos.map((d) => d.color))).size;
  const variety = colors >= 3 && total >= state.cookies.length * 2;
  if (variety) {
    score += 2;
    lines.push('A beautiful, festive decoration spread.');
  } else {
    score += 1;
    lines.push(total < state.cookies.length * 2 ? 'Barely decorated — minimalism, it is called.' : 'Could use more colours.');
  }

  const rating = clamp(Math.round((score / 4) * 5), 1, 5);
  state.outcome = { rating, lines };
}

function updateServe(dt: number): void {
  void dt;
  if (Math.random() < dt * 6) {
    addParticles(1, 200 + Math.random() * 560, 300 + Math.random() * 120, PAL.accent, {
      grav: -20,
      size: 2 + Math.random() * 2,
      max: 1.2,
    });
  }
}

function drawServe(): void {
  drawBackground();
  const oc = state.outcome;
  drawHeading('Serve', oc?.lines[0] ?? '');
  if (oc !== null && oc.lines[1] !== undefined) text(oc.lines[1], W / 2, 130, 15, PAL.inkDim, 'center', '400');

  // plate
  ctx.save();
  ctx.translate(W / 2, 330);
  ctx.beginPath();
  ctx.ellipse(0, 20, 300, 110, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#f4ede0';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, 14, 260, 90, 0, 0, Math.PI * 2);
  ctx.strokeStyle = '#d8cdbb';
  ctx.lineWidth = 4;
  ctx.stroke();

  const fill = mixHex(PAL.dough, '#e0a95e', clamp(state.bake, 0, 0.9));
  const edge = PAL.doughEdge;
  const n = state.cookies.length;
  state.cookies.forEach((c, i) => {
    const perRow = Math.min(4, n);
    const col = i % perRow;
    const row = Math.floor(i / perRow);
    const x = (col - (Math.min(perRow, n - row * perRow) - 1) / 2) * 130;
    const y = row * 70 - 30;
    ctx.save();
    ctx.translate(x, y);
    drawCookie(ctx, c.shape, 46, fill, edge, c.decos, state.bake);
    ctx.restore();
  });
  ctx.restore();

  // stars
  if (oc !== null) {
    const stars = '★'.repeat(oc.rating) + '☆'.repeat(5 - oc.rating);
    text(stars, W / 2, 480, 42, PAL.accent);
    text(
      oc.rating >= 5 ? 'Master baker!' : oc.rating >= 4 ? 'Festive and delicious.' : oc.rating >= 3 ? 'Homely and warm.' : 'The dog ate them anyway.',
      W / 2,
      522,
      20,
      PAL.ink,
    );
  }

  drawButton('again', 'Bake another batch', W / 2, H - 58);
}

// ---------------------------------------------------------------- christmas lights

const LIGHT_COLORS = ['#e5484d', '#3f9963', '#f2c14e', '#7fb2e5', '#c77dab'];

interface Swag {
  x0: number;
  y0: number;
  cx: number;
  cy: number;
  x1: number;
  y1: number;
}

interface Bulb {
  x: number;
  y: number;
  nx: number; // inward direction: bulbs hang toward the middle of the screen
  ny: number;
  rgb: [number, number, number];
  phase: number;
}

const swags: Swag[] = [];
const bulbs: Bulb[] = [];

function buildLights(): void {
  const inset = 14; // where the wire attaches to the wall
  const span = 82; // attachment spacing along each edge
  const sag = 26; // how far the middle of a swag dips inward
  // top, right, bottom, left — each traversed so the corners meet
  const edges = [
    { ax: inset, ay: inset, bx: W - inset, by: inset, ix: 0, iy: 1 },
    { ax: W - inset, ay: inset, bx: W - inset, by: H - inset, ix: -1, iy: 0 },
    { ax: W - inset, ay: H - inset, bx: inset, by: H - inset, ix: 0, iy: -1 },
    { ax: inset, ay: H - inset, bx: inset, by: inset, ix: 1, iy: 0 },
  ];
  let ci = 0;
  for (const e of edges) {
    const len = Math.hypot(e.bx - e.ax, e.by - e.ay);
    const n = Math.max(1, Math.round(len / span));
    for (let i = 0; i < n; i++) {
      const t0 = i / n;
      const t1 = (i + 1) / n;
      const tm = (t0 + t1) / 2;
      const px = (t: number) => e.ax + (e.bx - e.ax) * t;
      const py = (t: number) => e.ay + (e.by - e.ay) * t;
      const mx = px(tm) + e.ix * sag;
      const my = py(tm) + e.iy * sag;
      swags.push({ x0: px(t0), y0: py(t0), cx: mx, cy: my, x1: px(t1), y1: py(t1) });
      for (const u of [0.3, 0.7]) {
        // point on the quadratic curve
        const qx = (1 - u) * (1 - u) * px(t0) + 2 * (1 - u) * u * mx + u * u * px(t1);
        const qy = (1 - u) * (1 - u) * py(t0) + 2 * (1 - u) * u * my + u * u * py(t1);
        const hex = LIGHT_COLORS[ci++ % LIGHT_COLORS.length] as string;
        bulbs.push({ x: qx, y: qy, nx: e.ix, ny: e.iy, rgb: hexRgb(hex), phase: ci * 1.7 });
      }
    }
  }
}
buildLights();

function drawLights(): void {
  // wire
  ctx.strokeStyle = '#1c3a26';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (const s of swags) {
    ctx.moveTo(s.x0, s.y0);
    ctx.quadraticCurveTo(s.cx, s.cy, s.x1, s.y1);
  }
  ctx.stroke();

  for (const b of bulbs) {
    const tw = 0.68 + 0.32 * Math.sin(state.time * 2.1 + b.phase);
    const [r, g, bl] = b.rgb;
    const bx = b.x + b.nx * 11;
    const by = b.y + b.ny * 11;
    // glow, added over the scene
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(bx, by, 0, bx, by, 16);
    glow.addColorStop(0, `rgba(${r},${g},${bl},${0.4 * tw})`);
    glow.addColorStop(1, `rgba(${r},${g},${bl},0)`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(bx, by, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    // socket
    ctx.fillStyle = '#1c3a26';
    ctx.beginPath();
    ctx.arc(b.x + b.nx * 4, b.y + b.ny * 4, 3.4, 0, Math.PI * 2);
    ctx.fill();
    // bulb
    const lit = mixHex(`#${[r, g, bl].map((v) => v.toString(16).padStart(2, '0')).join('')}`, '#ffffff', 0.25 + 0.3 * tw);
    ctx.fillStyle = lit;
    ctx.beginPath();
    ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
    ctx.fill();
    // highlight
    ctx.fillStyle = `rgba(255,255,255,${0.5 * tw})`;
    ctx.beginPath();
    ctx.arc(bx - 1.6, by - 1.8, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------------------------------------------------------------- input

function toCanvas(e: PointerEvent): { x: number; y: number } {
  const r = canvas.getBoundingClientRect();
  const scale = Math.min(r.width / W, r.height / H);
  const ox = (r.width - W * scale) / 2;
  const oy = (r.height - H * scale) / 2;
  return { x: (e.clientX - r.left - ox) / scale, y: (e.clientY - r.top - oy) / scale };
}

function hitButton(x: number, y: number): string | null {
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (b !== undefined && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.id;
  }
  return null;
}

function resetBatch(): void {
  state.cookies = [];
  state.bake = 0;
  state.outcome = null;
  state.pulling = false;
}

function onClick(id: string): void {
  if (id === 'btn:start') {
    state.phase = 'cutter';
    state.fade = 1;
  } else if (id === 'btn:toDecorate') {
    state.phase = 'decorate';
    state.fade = 1;
  } else if (id === 'btn:toBake') {
    state.phase = 'bake';
    state.fade = 1;
  } else if (id === 'btn:pull') {
    state.pulling = true;
    judge();
    state.phase = 'serve';
    state.fade = 1;
  } else if (id === 'btn:again') {
    resetBatch();
    state.phase = 'cutter';
    state.fade = 1;
  } else if (id.startsWith('shape:')) {
    const s = SHAPES.find((sh) => id === `shape:${sh.id}`);
    if (s !== undefined) {
      state.shape = s.id;
      if (state.phase === 'cutter') {
        state.phase = 'cut';
        state.fade = 1;
      }
    }
  } else if (id.startsWith('icing:')) {
    const i = Number(id.slice(6));
    const c = ICING_COLORS[i];
    if (c !== undefined) state.icing = c;
  } else if (id.startsWith('tool:')) {
    const t = DECO_TOOLS.find((tl) => id === `tool:${tl.id}`);
    if (t !== undefined) state.tool = t.id;
  }
}

canvas.addEventListener('pointerdown', (e) => {
  const p = toCanvas(e);
  state.pointer.x = p.x;
  state.pointer.y = p.y;
  state.pointer.down = true;
  const id = hitButton(p.x, p.y);
  if (id !== null) {
    onClick(id);
    return;
  }
  if (state.phase === 'cut') stampCookie(p.x, p.y);
  else if (state.phase === 'decorate') {
    const i = cookieIndexAt(p.x, p.y);
    const c = state.cookies[i];
    const s = decorateSlots()[i];
    if (c !== undefined && s !== undefined) applyDeco(c, p.x - s.x, p.y - s.y);
  }
});

canvas.addEventListener('pointermove', (e) => {
  const p = toCanvas(e);
  state.pointer.x = p.x;
  state.pointer.y = p.y;
});

canvas.addEventListener('pointerup', () => {
  state.pointer.down = false;
});

// ---------------------------------------------------------------- loop & resize

function resize(): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.round(window.innerWidth * dpr);
  const h = Math.round(window.innerHeight * dpr);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
}

let last = performance.now();

function frame(now: number): void {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  state.time += dt;
  state.fade = Math.max(0, state.fade - dt * 3);

  resize();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = PAL.wallTop;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);

  buttons = [];
  switch (state.phase) {
    case 'intro':
      updateIntro(dt);
      drawIntro();
      break;
    case 'cutter':
      updateCutter(dt);
      drawCutter();
      break;
    case 'cut':
      updateCut(dt);
      drawCut();
      break;
    case 'decorate':
      updateDecorate(dt);
      drawDecorate();
      break;
    case 'bake':
      updateBake(dt);
      drawBake();
      break;
    case 'serve':
      updateServe(dt);
      drawServe();
      break;
  }

  drawLights();

  // particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    if (p === undefined) continue;
    p.life += dt;
    if (p.life >= p.max) {
      particles.splice(i, 1);
      continue;
    }
    p.vy += p.grav * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const a = 1 - p.life / p.max;
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // hover cursor state for buttons drawn this frame
  const hot = state.phase !== 'cut' && hitButton(state.pointer.x, state.pointer.y) !== null;
  canvas.style.cursor = hot || state.phase === 'cut' ? 'pointer' : 'default';

  // phase fade-in
  if (state.fade > 0) {
    ctx.globalAlpha = state.fade;
    ctx.fillStyle = PAL.wallTop;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }

  requestAnimationFrame(frame);
}

// ?debug exposes the game state for poking from the console or a headless driver.
if (new URLSearchParams(location.search).has('debug')) {
  (window as unknown as Record<string, unknown>).__cookies = state;
}

requestAnimationFrame(frame);