"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import styles from "./login-art.module.css";

/**
 * The illustration beside the sign-in form on large screens: the logo's T drawn
 * as a torrent's piece map. On a loop, pieces fly in from around the grid in
 * random order until the T is complete, a shine runs across it, and it clears
 * for the next round. Purely decorative: hidden from assistive technology, and
 * a still, complete T under reduced motion. Replace this file and
 * login-art.module.css to change the artwork; LoginScreen only places it.
 */

/** Small seeded PRNG so the layout is identical on server and client. */
function random(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Whether a point in logo units falls inside the T of public/logo.svg. */
function insideLogoT(u: number, v: number) {
  if (u >= 29 && u <= 35 && v >= 28 && v <= 49) return true;
  if (u < 13 || u > 51 || v > 28) return false;
  const top = u < 20 ? 16 + ((u - 13) * 6) / 7 : u > 44 ? 22 - ((u - 44) * 6) / 7 : 22;
  return v >= top;
}

const PITCH = 8;
const COLS = 40;
const ROWS = 50;
/** Screen units per logo unit. */
const T_SCALE = 5.4;

/** Share of a grid cell (offset from the grid's centre) that the T covers. */
function coverage(dx: number, dy: number) {
  const steps = 4;
  let hits = 0;
  for (let i = 0; i < steps; i++) {
    for (let j = 0; j < steps; j++) {
      const u = (dx + ((i + 0.5) / steps) * PITCH) / T_SCALE + 32;
      const v = (dy + ((j + 0.5) / steps) * PITCH) / T_SCALE + 33;
      if (insideLogoT(u, v)) hits++;
    }
  }
  return hits / (steps * steps);
}

/* Timeline of one round, in seconds. */
const ROUND = 13;
const FIRST_ARRIVAL = 0.4;
const LAST_ARRIVAL = 6.4;
const FLIGHT = 1.5;
const SHINE_AT = 8.2;
const CLEAR_AT = 10.6;

type Piece = {
  x: number;
  y: number;
  /** Where the piece flies in from, relative to its slot. */
  fromX: number;
  fromY: number;
  /** When it leaves for its slot. */
  at: number;
  /** When it fades out at the end of the round. */
  clearAt: number;
};

const ART = (() => {
  const rand = random(7);
  const cx = (COLS * PITCH) / 2;
  const cy = (ROWS * PITCH) / 2;
  const slots: { x: number; y: number }[] = [];
  const empty: { x: number; y: number }[] = [];
  const twinkles: { x: number; y: number; delay: number; dur: number }[] = [];
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const x = col * PITCH;
      const y = row * PITCH;
      if (coverage(x - cx, y - cy) >= 0.5) {
        slots.push({ x, y });
        continue;
      }
      empty.push({ x, y });
      if (rand() < 0.05) twinkles.push({ x, y, delay: rand() * 7, dur: 5 + rand() * 5 });
    }
  }
  const pieces: Piece[] = slots.map((slot) => {
    // Pieces come from anywhere on the grid, but not from right next door.
    let from = empty[Math.floor(rand() * empty.length)];
    for (let tries = 0; tries < 8 && Math.hypot(from.x - slot.x, from.y - slot.y) < 60; tries++) {
      from = empty[Math.floor(rand() * empty.length)];
    }
    // Arrivals bunch up in the middle of the round, like a download's speed curve.
    const u = rand();
    const eased = u * u * (3 - 2 * u);
    return {
      ...slot,
      fromX: from.x - slot.x,
      fromY: from.y - slot.y,
      at: FIRST_ARRIVAL + eased * (LAST_ARRIVAL - FIRST_ARRIVAL),
      clearAt: CLEAR_AT + rand() * 0.8,
    };
  });
  return { slots, pieces, twinkles, cx, cy };
})();

function pieceKeyframes(piece: Piece): Keyframe[] {
  const t = (seconds: number) => Math.min(1, seconds / ROUND);
  const away = `translate(${piece.fromX}px, ${piece.fromY}px) scale(0.5)`;
  const home = "translate(0px, 0px) scale(1)";
  return [
    { offset: 0, opacity: 0, transform: away },
    { offset: t(piece.at), opacity: 0, transform: away },
    {
      offset: t(piece.at + 0.2),
      opacity: 1,
      transform: `translate(${piece.fromX * 0.92}px, ${piece.fromY * 0.92}px) scale(0.7)`,
      easing: "cubic-bezier(0.45, 0.05, 0.2, 1)",
    },
    { offset: t(piece.at + FLIGHT), opacity: 1, transform: "translate(0px, 0px) scale(1.2)" },
    { offset: t(piece.at + FLIGHT + 0.25), opacity: 1, transform: home },
    { offset: t(piece.clearAt), opacity: 1, transform: home },
    { offset: t(piece.clearAt + 0.6), opacity: 0, transform: "translate(0px, 0px) scale(0.6)" },
    { offset: 1, opacity: 0, transform: away },
  ];
}

/** A highlight that sweeps diagonally across the finished T. */
function shineKeyframes(piece: Piece): Keyframe[] {
  const t = (seconds: number) => Math.min(1, seconds / ROUND);
  const diagonal = (piece.x - ART.cx + piece.y - ART.cy) / (COLS * PITCH);
  const start = SHINE_AT + (diagonal + 0.5) * 0.9;
  const brand = "var(--art-brand)";
  const bright = "var(--art-shine)";
  return [
    { offset: 0, fill: brand },
    { offset: t(start), fill: brand },
    { offset: t(start + 0.18), fill: bright },
    { offset: t(start + 0.6), fill: brand },
    { offset: 1, fill: brand },
  ];
}

function usePieceAnimation(svg: React.RefObject<SVGSVGElement | null>) {
  useEffect(() => {
    const root = svg.current;
    if (!root || typeof root.animate !== "function") return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let running: Animation[] = [];

    function stop() {
      for (const animation of running) animation.cancel();
      running = [];
    }

    function start() {
      stop();
      if (reduce.matches || !root) return;
      const timing = { duration: ROUND * 1000, iterations: Infinity };
      root.querySelectorAll<SVGRectElement>("[data-piece]").forEach((element, index) => {
        const piece = ART.pieces[index];
        if (!piece) return;
        running.push(element.animate(pieceKeyframes(piece), timing));
        running.push(element.animate(shineKeyframes(piece), timing));
      });
    }

    start();
    reduce.addEventListener("change", start);
    return () => {
      reduce.removeEventListener("change", start);
      stop();
    };
  }, [svg]);
}

function PiecesArt() {
  const svg = useRef<SVGSVGElement>(null);
  usePieceAnimation(svg);
  const cell = PITCH - 2;
  const rx = cell / 4;
  return (
    <svg
      ref={svg}
      className={styles.svg}
      viewBox={`0 0 ${COLS * PITCH} ${ROWS * PITCH}`}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern id="login-art-cells" width={PITCH} height={PITCH} patternUnits="userSpaceOnUse">
          <rect className={styles.cell} width={cell} height={cell} rx={rx} />
        </pattern>
      </defs>
      <rect width={COLS * PITCH} height={ROWS * PITCH} fill="url(#login-art-cells)" />
      {ART.twinkles.map((t) => (
        <rect
          key={`t${t.x}-${t.y}`}
          className={styles.twinkle}
          x={t.x}
          y={t.y}
          width={cell}
          height={cell}
          rx={rx}
          style={{ animationDelay: `${-t.delay}s`, animationDuration: `${t.dur}s` }}
        />
      ))}
      {ART.slots.map((s) => (
        <rect
          key={`s${s.x}-${s.y}`}
          className={styles.slot}
          x={s.x}
          y={s.y}
          width={cell}
          height={cell}
          rx={rx}
        />
      ))}
      {ART.pieces.map((p) => (
        <rect
          key={`p${p.x}-${p.y}`}
          data-piece=""
          className={styles.piece}
          x={p.x}
          y={p.y}
          width={cell}
          height={cell}
          rx={rx}
        />
      ))}
    </svg>
  );
}

export function LoginArt({ className }: { className?: string }) {
  return (
    <div className={cn(styles.root, className)} aria-hidden="true">
      <PiecesArt />
    </div>
  );
}
