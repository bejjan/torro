"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import styles from "./login-art.module.css";

/**
 * The illustration beside the sign-in form on large screens: a grid of rounded
 * cells, like a torrent's piece map, that shows a slideshow of logos (torro,
 * then each client torro speaks to) in the brand red alone: darker parts of a
 * logo become more solid red, light parts and edges more transparent. Between
 * slides every cell that changes flips over in place, in a loose diagonal
 * wave. A few empty cells twinkle slowly throughout.
 *
 * Drawn on two canvases: the static grid once per size or theme change, and the
 * logo cells and twinkles each frame, so the page never restyles or
 * re-lays-out while it plays. Purely decorative: hidden from assistive
 * technology. Replace this file and login-art.module.css to change the artwork;
 * LoginScreen only places it.
 */

/**
 * Whether the system's reduced-motion setting stills the art (the first slide,
 * no twinkle). Off for now: it plays for everyone. Set to true to honour it.
 */
const HONOR_REDUCED_MOTION = false;

/** How dark each character of a hand-drawn slide is, from empty to solid red. */
const SHADE_SCALE = " .-:=+*%#";

/**
 * Transmission's icon is photographic (glossy handle, metal strap, shaded
 * arrow), so sampling it gives mush. This is its mark drawn on the grid
 * instead, without the page behind it: the handle, the strap in a lighter
 * shade where it wraps the handle, and the arrow.
 */
const TRANSMISSION = [
  "      .::::::::::::::.      ",
  "    =%#####::::::#####%=    ",
  "  .%#######::::::#######%.  ",
  "  %########::::::########%  ",
  " :#########::::::#########: ",
  " =#########::::::#########= ",
  " -#########::::::#########- ",
  "  =########::::::########=  ",
  "   :%######::::::######%:   ",
  "     -=****::::::****=-     ",
  "           ::::::           ",
  "           ::::::           ",
  "           ::::::           ",
  "           ::::::           ",
  "           ::::::           ",
  "           ######           ",
  "           ######           ",
  "           ######           ",
  "           ######           ",
  "           ######           ",
  "       =***######***=       ",
  "        %##########%        ",
  "        .%########%.        ",
  "         .%######%.         ",
  "          .%####%.          ",
  "           -####-           ",
  "            -##-            ",
  "             ::             ",
] as const;

/**
 * The slides, in order: an image path is sampled down to one shade of red per
 * cell; a list of rows is a slide drawn on the grid with SHADE_SCALE.
 */
const SLIDES: readonly (string | readonly string[])[] = [
  "/logo.svg",
  "/clients/deluge.png",
  TRANSMISSION,
  "/clients/qbittorrent.png",
];

/*
 * Art units: the origin is the centre of the logo, and the area VIEW_W by
 * VIEW_H around it always fits the panel. The grid runs on to fill the rest.
 */
const PITCH = 8;
const CELL = PITCH - 2;
const RADIUS = CELL / 4;
const VIEW_W = 320;
const VIEW_H = 370;
/** The logo is LOGO_CELLS by LOGO_CELLS cells, centred on the origin. */
const LOGO_CELLS = 28;
const LOGO_HALF = (LOGO_CELLS / 2) * PITCH;

/* Timing, in seconds. */
const HOLD = 2.6;
const TRANSITION = 1.1;
const FLIP = 0.36;
const PERIOD = HOLD + TRANSITION;

type Rgb = [number, number, number];
const BRAND = "#ff0020";
/** Steps of red opacity a cell can take; 0 is an empty cell. */
const SHADES = 8;
/** One red opacity (0 to 1, in 1/SHADES steps) per logo cell, row by row. */
type Slide = number[];

/** A slide drawn on the grid, centred if smaller than the logo square. */
function fromRows(rows: readonly string[]): Slide {
  const slide: Slide = new Array(LOGO_CELLS * LOGO_CELLS).fill(0);
  const top = Math.floor((LOGO_CELLS - rows.length) / 2);
  rows.forEach((line, r) => {
    const left = Math.floor((LOGO_CELLS - line.length) / 2);
    [...line].forEach((ch, c) => {
      const shade = Math.max(0, SHADE_SCALE.indexOf(ch)) / (SHADE_SCALE.length - 1);
      slide[(top + r) * LOGO_CELLS + left + c] = Math.round(shade * SHADES) / SHADES;
    });
  });
  return slide;
}

/** Small integer hash, for per-cell randomness that differs per transition. */
function hash(a: number, b: number) {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  return (h >>> 0) / 4294967296;
}

/** Small seeded PRNG so the twinkles are the same on every visit. */
function random(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Twinkle = { x: number; y: number; phase: number; period: number };

/** Empty cells outside the logo that blink now and then. */
const TWINKLES: Twinkle[] = (() => {
  const rand = random(7);
  const out: Twinkle[] = [];
  // Wide enough for any panel shape the layout produces.
  for (let row = -90; row < 90; row++) {
    for (let col = -70; col < 70; col++) {
      const x = col * PITCH;
      const y = row * PITCH;
      const inLogo = Math.abs(x + PITCH / 2) < LOGO_HALF && Math.abs(y + PITCH / 2) < LOGO_HALF;
      if (rand() < 0.11 && !inLogo) out.push({ x, y, phase: rand(), period: 6 + rand() * 7 });
    }
  }
  return out;
})();

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

/**
 * Samples an image down to the logo grid, trimmed to its visible part and
 * centred, as red opacities: the logo's darkest colour is solid, its lightest
 * is empty, and its own transparent edges stay soft.
 */
function sample(image: HTMLImageElement): Slide {
  const size = 128;
  const work = document.createElement("canvas");
  work.width = size;
  work.height = size;
  const wctx = work.getContext("2d", { willReadFrequently: true })!;
  wctx.drawImage(image, 0, 0, size, size);
  const full = wctx.getImageData(0, 0, size, size).data;
  let left = size;
  let top = size;
  let right = 0;
  let bottom = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (full[(y * size + x) * 4 + 3] < 40) continue;
      left = Math.min(left, x);
      right = Math.max(right, x + 1);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y + 1);
    }
  }
  if (right <= left) return new Array(LOGO_CELLS * LOGO_CELLS).fill(0);

  const out = document.createElement("canvas");
  out.width = LOGO_CELLS;
  out.height = LOGO_CELLS;
  const octx = out.getContext("2d", { willReadFrequently: true })!;
  octx.imageSmoothingQuality = "high";
  const w = right - left;
  const h = bottom - top;
  const fit = LOGO_CELLS / Math.max(w, h);
  octx.drawImage(
    work,
    left,
    top,
    w,
    h,
    (LOGO_CELLS - w * fit) / 2,
    (LOGO_CELLS - h * fit) / 2,
    w * fit,
    h * fit
  );
  const cells = octx.getImageData(0, 0, LOGO_CELLS, LOGO_CELLS).data;
  const count = LOGO_CELLS * LOGO_CELLS;
  const lightness = (p: number) =>
    (0.2126 * cells[p] + 0.7152 * cells[p + 1] + 0.0722 * cells[p + 2]) / 255;
  let darkest = 1;
  let lightest = 0;
  for (let i = 0; i < count; i++) {
    if (cells[i * 4 + 3] < 128) continue;
    darkest = Math.min(darkest, lightness(i * 4));
    lightest = Math.max(lightest, lightness(i * 4));
  }
  const range = Math.max(lightest - darkest, 0.01);
  const slide: Slide = [];
  for (let i = 0; i < count; i++) {
    const p = i * 4;
    const ink = 1 - (lightness(p) - darkest) / range;
    // Push mid-tones toward solid so shapes read clearly, then snap to a shade.
    const shade = Math.min(1, Math.max(0, (ink - 0.12) / 0.7)) * (cells[p + 3] / 255);
    slide.push(Math.round(shade * SHADES) / SHADES);
  }
  return slide;
}

type Palette = {
  ink: Rgb;
  /** Opacity of an empty cell. */
  cell: number;
  /** Extra opacity a twinkle adds at its peak. */
  twinkle: number;
};

const LIGHT: Palette = { ink: [32, 24, 24], cell: 0.05, twinkle: 0.15 };
const DARK: Palette = { ink: [246, 238, 238], cell: 0.065, twinkle: 0.18 };

function rgb([r, g, b]: Rgb) {
  return `rgb(${r} ${g} ${b})`;
}

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

/** A rounded cell at (x, y), squashed vertically by flip (1 = flat on the grid). */
function cellPath(ctx: CanvasRenderingContext2D, x: number, y: number, flip = 1) {
  const h = CELL * flip;
  const top = y + (CELL - h) / 2;
  if (ctx.roundRect) ctx.roundRect(x, top, CELL, h, Math.min(RADIUS, h / 2));
  else ctx.rect(x, top, CELL, h);
}

function useSlideshow(
  grid: React.RefObject<HTMLCanvasElement | null>,
  motion: React.RefObject<HTMLCanvasElement | null>
) {
  useEffect(() => {
    const gridCanvas = grid.current;
    const motionCanvas = motion.current;
    const gridCtx = gridCanvas?.getContext("2d");
    const ctx = motionCanvas?.getContext("2d");
    if (!gridCanvas || !motionCanvas || !gridCtx || !ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const empty: Slide = new Array(LOGO_CELLS * LOGO_CELLS).fill(0);
    let slides: Slide[] = [];
    let palette = LIGHT;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let scale = 1;
    let visibleTwinkles: Twinkle[] = [];
    let frame = 0;
    let started = 0;
    let lastDrawn = 0;
    let disposed = false;

    /** Maps art units to device pixels, origin at the centre of the logo. */
    function place(target: CanvasRenderingContext2D) {
      target.setTransform(dpr * scale, 0, 0, dpr * scale, (dpr * width) / 2, (dpr * height) / 2);
    }

    /** Every empty cell; the logo's red cells are drawn over them each frame. */
    function drawGrid() {
      gridCtx!.setTransform(1, 0, 0, 1, 0, 0);
      gridCtx!.clearRect(0, 0, gridCanvas!.width, gridCanvas!.height);
      place(gridCtx!);
      const halfW = width / 2 / scale + PITCH;
      const halfH = height / 2 / scale + PITCH;
      gridCtx!.globalAlpha = palette.cell;
      gridCtx!.fillStyle = rgb(palette.ink);
      gridCtx!.beginPath();
      for (let y = -Math.ceil(halfH / PITCH) * PITCH; y < halfH; y += PITCH) {
        for (let x = -Math.ceil(halfW / PITCH) * PITCH; x < halfW; x += PITCH) {
          cellPath(gridCtx!, x, y);
        }
      }
      gridCtx!.fill();
      gridCtx!.globalAlpha = 1;
      visibleTwinkles = TWINKLES.filter((tw) => Math.abs(tw.x) < halfW && Math.abs(tw.y) < halfH);
    }

    function drawFrame(seconds: number, still: boolean) {
      ctx!.setTransform(1, 0, 0, 1, 0, 0);
      ctx!.clearRect(0, 0, motionCanvas!.width, motionCanvas!.height);
      place(ctx!);
      const ink = rgb(palette.ink);

      if (!still) {
        ctx!.fillStyle = ink;
        for (const tw of visibleTwinkles) {
          // A slow, soft blink once per period.
          const boost = Math.sin(((seconds / tw.period + tw.phase) % 1) * Math.PI) ** 8;
          if (boost < 0.02) continue;
          ctx!.globalAlpha = boost * palette.twinkle;
          ctx!.beginPath();
          cellPath(ctx!, tw.x, tw.y);
          ctx!.fill();
        }
      }

      if (slides.length === 0) return;
      const round = Math.floor(seconds / PERIOD);
      const local = still ? TRANSITION : seconds - round * PERIOD;
      const to = slides[round % slides.length];
      const from = round === 0 ? empty : slides[(round - 1) % slides.length];

      ctx!.fillStyle = BRAND;
      for (let row = 0; row < LOGO_CELLS; row++) {
        for (let col = 0; col < LOGO_CELLS; col++) {
          const i = row * LOGO_CELLS + col;
          const a = from[i];
          const b = to[i];
          let shade = b;
          let flip = 1;
          if (a !== b) {
            // A loose diagonal wave, shuffled a little differently each time.
            const diagonal = (col + row) / (2 * LOGO_CELLS - 2);
            const delay = (TRANSITION - FLIP) * (0.6 * diagonal + 0.4 * hash(i, round));
            const p = clamp01((local - delay) / FLIP);
            shade = p < 0.5 ? a : b;
            flip = Math.abs(Math.cos(p * Math.PI));
          }
          if (shade === 0 || flip < 0.02) continue;
          ctx!.globalAlpha = shade;
          ctx!.beginPath();
          cellPath(ctx!, col * PITCH - LOGO_HALF, row * PITCH - LOGO_HALF, flip);
          ctx!.fill();
        }
      }
      ctx!.globalAlpha = 1;
    }

    function tick(now: number) {
      if (!started) started = now;
      const seconds = (now - started) / 1000;
      // Between transitions only the slow twinkles move: 30 frames a second is plenty.
      const flipping = seconds % PERIOD < TRANSITION + 0.05;
      if (flipping || now - lastDrawn >= 32) {
        drawFrame(seconds, false);
        lastDrawn = now;
      }
      frame = requestAnimationFrame(tick);
    }

    function start() {
      cancelAnimationFrame(frame);
      frame = 0;
      if (disposed || width === 0 || height === 0) return;
      if (HONOR_REDUCED_MOTION && reduce.matches) {
        drawFrame(0, true);
        return;
      }
      frame = requestAnimationFrame(tick);
    }

    function readTheme() {
      palette = document.documentElement.classList.contains("dark") ? DARK : LIGHT;
    }

    function resize() {
      const box = motionCanvas!.getBoundingClientRect();
      width = box.width;
      height = box.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      scale = Math.min(width / VIEW_W, height / VIEW_H) || 1;
      for (const canvas of [gridCanvas!, motionCanvas!]) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }
      drawGrid();
      start();
    }

    readTheme();
    resize();
    // Hidden below lg (display: none) gives a zero size, which stops the loop.
    const sizeObserver = new ResizeObserver(resize);
    sizeObserver.observe(motionCanvas);
    const themeObserver = new MutationObserver(() => {
      readTheme();
      drawGrid();
      start();
    });
    themeObserver.observe(document.documentElement, { attributeFilter: ["class"] });
    reduce.addEventListener("change", start);

    // The slideshow starts once its images are in; one that fails is left out.
    void Promise.allSettled(
      SLIDES.map((source) =>
        typeof source === "string" ? loadImage(source).then(sample) : Promise.resolve(fromRows(source))
      )
    ).then((results) => {
      if (disposed) return;
      slides = results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
      started = 0;
      start();
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      sizeObserver.disconnect();
      themeObserver.disconnect();
      reduce.removeEventListener("change", start);
    };
  }, [grid, motion]);
}

export function LoginArt({ className }: { className?: string }) {
  const grid = useRef<HTMLCanvasElement>(null);
  const motion = useRef<HTMLCanvasElement>(null);
  useSlideshow(grid, motion);
  return (
    <div className={cn(styles.root, className)} aria-hidden="true">
      <canvas ref={grid} className={styles.canvas} />
      <canvas ref={motion} className={styles.canvas} />
    </div>
  );
}
