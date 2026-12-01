"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import styles from "./browser-integrations-art.module.css";

/**
 * Illustrations for the browser-integrations wizard: small scenes drawn with the
 * theme's own tokens (card, border, muted, primary), so they follow light and
 * dark. Decorative only; the step's title and text carry the meaning.
 */

const VIEW_BOX = "0 0 360 168";

/** lucide's magnet, as paths for a 24-unit box. */
function MagnetGlyph({ x, y, size, className }: { x: number; y: number; size: number; className?: string }) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(${size / 24})`}
      className={cn("fill-none", className)}
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m6 15-4-4 6.75-6.77a7.79 7.79 0 0 1 11 11L13 22l-4-4 6.39-6.36a2.14 2.14 0 0 0-3-3L6 15" />
      <path d="m5 8 4 4" />
      <path d="m12 15 4 4" />
    </g>
  );
}

/** lucide's folder-input. */
function FolderGlyph({ x, y, size, className }: { x: number; y: number; size: number; className?: string }) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(${size / 24})`}
      className={cn("fill-none", className)}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2 9V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-1" />
      <path d="M2 13h10" />
      <path d="m9 16 3-3-3-3" />
    </g>
  );
}

/** lucide's file. */
function FileGlyph({ x, y, size, className }: { x: number; y: number; size: number; className?: string }) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(${size / 24})`}
      className={cn("fill-none", className)}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" />
      <path d="M14 2v5a1 1 0 0 0 1 1h5" />
    </g>
  );
}

/** torro's mark: the red tile and white T from /logo.svg. */
function TorroMark({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 64})`}>
      <rect width="64" height="64" rx="16" fill="#FF0020" />
      <path fill="#fff" d="M13 16 20 22h24l7-6v12H35v19q0 3-3 3t-3-3V28H13Z" />
    </g>
  );
}

/** A soft panel the scene sits on. */
export function ArtPanel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      aria-hidden
      data-slot="integrations-art"
      className={cn(
        "relative overflow-hidden rounded-lg border bg-muted/50 dark:bg-muted/30",
        "bg-[radial-gradient(120%_90%_at_50%_0%,color-mix(in_oklch,var(--primary)_14%,transparent),transparent_70%)]",
        className
      )}
    >
      {children}
    </div>
  );
}

const SVG_CLASS = "block h-auto w-full select-none font-sans";

/** A web page with a magnet link; the pointer clicks it; it lands in torro's Add dialog. */
export function MagnetArt() {
  return (
    <svg viewBox={VIEW_BOX} className={SVG_CLASS} role="presentation">
      {/* The web page. */}
      <g>
        <rect x="18" y="26" width="156" height="118" rx="10" className="fill-card stroke-border" />
        <circle cx="31" cy="38" r="2.5" className="fill-muted-foreground/30" />
        <circle cx="39" cy="38" r="2.5" className="fill-muted-foreground/30" />
        <circle cx="47" cy="38" r="2.5" className="fill-muted-foreground/30" />
        <rect x="58" y="33" width="104" height="10" rx="5" className="fill-muted" />
        <line x1="18" x2="174" y1="50" y2="50" className="stroke-border" />
        <rect x="30" y="60" width="92" height="6" rx="3" className="fill-foreground/15" />
        <rect x="30" y="72" width="128" height="5" rx="2.5" className="fill-muted" />
        <rect x="30" y="81" width="110" height="5" rx="2.5" className="fill-muted" />
        <rect x="30" y="94" width="122" height="22" rx="6" className="fill-primary/10 stroke-primary/40" />
        <rect x="30" y="94" width="122" height="22" rx="6" className={cn("fill-primary/20", styles.press)} />
        <MagnetGlyph x={37} y={99} size={12} className="stroke-primary" />
        <text x="54" y="108.5" className="fill-primary font-mono" fontSize="8.5">
          magnet:?xt=urn:btih:…
        </text>
        <rect x="30" y="124" width="72" height="5" rx="2.5" className="fill-muted" />
        {/* The pointer. */}
        <g className={styles.pointer}>
          <path
            d="M118 104 L118 122 L122.5 117.5 L126 125 L129 123.6 L125.6 116.4 L131.5 116.2 Z"
            className="fill-foreground stroke-card"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </g>
      </g>

      {/* From the page to torro. */}
      <path d="M180 100 C 190 100, 192 86, 202 86" className={cn("fill-none stroke-primary", styles.flow)} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M198 82 L203 86 L198 90" className="fill-none stroke-primary" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />

      {/* torro's Add dialog. */}
      <g>
        <rect x="208" y="18" width="134" height="132" rx="10" className="fill-card stroke-border" />
        <TorroMark x={218} y={28} size={14} />
        <text x="238" y="38.5" className="fill-foreground" fontSize="9" fontWeight="600">
          Add torrents
        </text>
        <line x1="208" x2="342" y1="50" y2="50" className="stroke-border" />
        <g className={styles.arrive}>
          <rect x="216" y="58" width="118" height="28" rx="6" className="fill-primary/10" />
          <rect x="222" y="67" width="10" height="10" rx="2.5" className="fill-primary" />
          <path d="M224.5 72 L226.5 74 L229.8 70" className="fill-none stroke-primary-foreground" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="238" y="64" width="70" height="6" rx="3" className="fill-foreground/60" />
          <MagnetGlyph x={238} y={74} size={7} className="stroke-muted-foreground" />
          <rect x="248" y="75.5" width="34" height="4" rx="2" className="fill-muted-foreground/40" />
        </g>
        <rect x="216" y="96" width="118" height="16" rx="4" className="fill-none stroke-border" />
        <rect x="222" y="102" width="58" height="4" rx="2" className="fill-muted-foreground/40" />
        <rect x="248" y="124" width="40" height="16" rx="5" className="fill-none stroke-border" />
        <rect x="294" y="124" width="40" height="16" rx="5" className="fill-primary" />
        <text x="314" y="134.8" textAnchor="middle" className="fill-primary-foreground" fontSize="8" fontWeight="600">
          Add
        </text>
      </g>
    </svg>
  );
}

/** .torrent files drop into a folder; torro's sidebar shows the folder with a blue dot. */
export function FolderArt() {
  const folderFront = "fill-[color-mix(in_oklch,var(--primary)_24%,var(--card))] stroke-primary/50";
  return (
    <svg viewBox={VIEW_BOX} className={SVG_CLASS} role="presentation">
      {/* The folder: back, files, the falling file, then the front flap over them. */}
      <g>
        <path
          d="M34 52 a6 6 0 0 1 6 -6 h26 a6 6 0 0 1 4.6 2.2 l5 6 h72.4 a6 6 0 0 1 6 6 v70 a6 6 0 0 1 -6 6 h-108 a6 6 0 0 1 -6 -6 z"
          className="fill-[color-mix(in_oklch,var(--primary)_14%,var(--card))] stroke-primary/40"
        />
        <TorrentCard x={50} y={50} rotate={-7} />
        <TorrentCard x={108} y={48} rotate={6} />
        <g className={styles.drop}>
          <TorrentCard x={79} y={36} rotate={-1} accent />
        </g>
        <rect x="34" y="76" width="120" height="60" rx="6" className={folderFront} />
        <text x="94" y="111" textAnchor="middle" className="fill-primary" fontSize="10" fontWeight="600">
          Downloads
        </text>
      </g>

      {/* From the folder to the sidebar. */}
      <path d="M164 96 C 180 96, 186 76, 200 76" className={cn("fill-none stroke-primary", styles.flow)} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M196 72 L201 76 L196 80" className="fill-none stroke-primary" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />

      {/* torro's sidebar. */}
      <g>
        <rect x="206" y="28" width="136" height="110" rx="10" className="fill-card stroke-border" />
        <TorroMark x={216} y={38} size={12} />
        <text x="233" y="47.5" className="fill-foreground" fontSize="9" fontWeight="600">
          torro
        </text>
        <rect x="214" y="62" width="120" height="22" rx="6" className="fill-muted" />
        <FolderGlyph x={221} y={67.5} size={11} className="stroke-muted-foreground" />
        <text x="238" y="76.5" className="fill-foreground" fontSize="9">
          Downloads
        </text>
        <text x="314" y="76.5" textAnchor="end" className="fill-muted-foreground" fontSize="8.5">
          2
        </text>
        <circle cx="323" cy="73.5" r="3" className={cn("fill-primary", styles.ping)} />
        <circle cx="323" cy="73.5" r="3" className="fill-primary" />
        <FileGlyph x={221} y={95.5} size={11} className="stroke-muted-foreground" />
        <rect x="238" y="99" width="44" height="5" rx="2.5" className="fill-muted-foreground/35" />
        <MagnetGlyph x={221} y={117.5} size={11} className="stroke-muted-foreground" />
        <rect x="238" y="121" width="56" height="5" rx="2.5" className="fill-muted-foreground/35" />
      </g>
    </svg>
  );
}

/** A .torrent file card, with a folded corner and a magnet-blue band. */
function TorrentCard({ x, y, rotate, accent }: { x: number; y: number; rotate: number; accent?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate} 15 20)`}>
      <path d="M0 4 a4 4 0 0 1 4 -4 h17 l9 9 v27 a4 4 0 0 1 -4 4 h-22 a4 4 0 0 1 -4 -4 z" className="fill-card stroke-border" />
      <path d="M21 0 v6 a3 3 0 0 0 3 3 h6" className="fill-none stroke-border" />
      <rect x="5" y="24" width="20" height="7" rx="2" className={accent ? "fill-primary" : "fill-primary/30"} />
      <rect x="5" y="14" width="14" height="3" rx="1.5" className="fill-muted-foreground/30" />
    </g>
  );
}
