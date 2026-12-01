import { cn } from "@/lib/utils";
import styles from "./login-art.module.css";

/**
 * The illustration beside the sign-in form on large screens: the logo's T drawn
 * as a torrent's piece map, its pieces arriving in random order the way a
 * download fills in. Purely decorative: hidden from assistive technology and
 * still under reduced motion. Replace this file and login-art.module.css to
 * change the artwork; LoginScreen only places it.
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

const PIECES = (() => {
  const rand = random(7);
  const cx = (COLS * PITCH) / 2;
  const cy = (ROWS * PITCH) / 2;
  const pieces: { x: number; y: number; delay: number }[] = [];
  const twinkles: { x: number; y: number; delay: number; dur: number }[] = [];
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const x = col * PITCH;
      const y = row * PITCH;
      if (coverage(x - cx, y - cy) >= 0.5) pieces.push({ x, y, delay: rand() * 9 });
      else if (rand() < 0.05) twinkles.push({ x, y, delay: rand() * 7, dur: 5 + rand() * 5 });
    }
  }
  return { pieces, twinkles };
})();

function PiecesArt() {
  const cell = PITCH - 2;
  const rx = cell / 4;
  return (
    <svg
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
      {PIECES.twinkles.map((t) => (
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
      {PIECES.pieces.map((p) => (
        <rect
          key={`p${p.x}-${p.y}`}
          className={styles.piece}
          x={p.x}
          y={p.y}
          width={cell}
          height={cell}
          rx={rx}
          style={{ animationDelay: `${-p.delay}s` }}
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
