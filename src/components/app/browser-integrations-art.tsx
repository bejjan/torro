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

/**
 * The installed app: a .torrent in the browser's download list is clicked and
 * opens in torro's own window (no address bar), which sits in the Dock.
 */
export function AppArt() {
  return (
    <svg viewBox={VIEW_BOX} className={SVG_CLASS} role="presentation">
      {/* The browser's download list. */}
      <g>
        <rect x="18" y="30" width="152" height="104" rx="10" className="fill-card stroke-border" />
        <text x="30" y="47" className="fill-muted-foreground" fontSize="8.5" fontWeight="600">
          Recent downloads
        </text>
        <line x1="18" x2="170" y1="55" y2="55" className="stroke-border" />
        <rect x="24" y="61" width="140" height="30" rx="6" className="fill-primary/10" />
        <rect x="24" y="61" width="140" height="30" rx="6" className={cn("fill-primary/15", styles.press)} />
        <FileGlyph x={31} y={69} size={14} className="stroke-primary" />
        <text x="51" y="74" className="fill-foreground" fontSize="8.5" fontWeight="500">
          ubuntu-24.04.torrent
        </text>
        <text x="51" y="84.5" className="fill-muted-foreground" fontSize="7">
          82 KB · Done
        </text>
        <FileGlyph x={31} y={102} size={14} className="stroke-muted-foreground/60" />
        <rect x="51" y="104" width="70" height="5" rx="2.5" className="fill-muted-foreground/30" />
        <rect x="51" y="113" width="40" height="4" rx="2" className="fill-muted-foreground/20" />
        <g className={styles.pointer}>
          <path
            d="M132 72 L132 90 L136.5 85.5 L140 93 L143 91.6 L139.6 84.4 L145.5 84.2 Z"
            className="fill-foreground stroke-card"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </g>
      </g>

      {/* Into torro. */}
      <path d="M176 82 C 186 82, 190 68, 201 68" className={cn("fill-none stroke-primary", styles.flow)} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M197 64 L202 68 L197 72" className="fill-none stroke-primary" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />

      {/* torro's own window: traffic lights and a title, no address bar. */}
      <g>
        <rect x="208" y="12" width="134" height="112" rx="10" className="fill-card stroke-border" />
        <circle cx="219" cy="23" r="2.6" fill="#ff5f57" />
        <circle cx="227" cy="23" r="2.6" fill="#febc2e" />
        <circle cx="235" cy="23" r="2.6" fill="#28c840" />
        <TorroMark x={262} y={17.5} size={11} />
        <text x="277" y="26" className="fill-foreground" fontSize="8.5" fontWeight="600">
          torro
        </text>
        <line x1="208" x2="342" y1="33" y2="33" className="stroke-border" />
        <text x="217" y="47" className="fill-foreground" fontSize="8" fontWeight="600">
          Add torrents
        </text>
        <g className={styles.arrive}>
          <rect x="216" y="53" width="118" height="26" rx="6" className="fill-primary/10" />
          <rect x="222" y="61" width="10" height="10" rx="2.5" className="fill-primary" />
          <path d="M224.5 66 L226.5 68 L229.8 64" className="fill-none stroke-primary-foreground" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          <text x="238" y="65" className="fill-foreground" fontSize="7.5" fontWeight="500">
            ubuntu-24.04
          </text>
          <rect x="238" y="69.5" width="36" height="4" rx="2" className="fill-muted-foreground/40" />
        </g>
        <rect x="216" y="86" width="118" height="12" rx="4" className="fill-none stroke-border" />
        <rect x="294" y="104" width="40" height="14" rx="5" className="fill-primary" />
        <text x="314" y="113.6" textAnchor="middle" className="fill-primary-foreground" fontSize="7.5" fontWeight="600">
          Add
        </text>
      </g>

      {/* The Dock, with torro running. */}
      <g>
        <rect x="224" y="132" width="102" height="28" rx="9" className="fill-card/80 stroke-border" />
        <rect x="232" y="137" width="16" height="16" rx="4.5" className="fill-muted-foreground/25" />
        <rect x="254" y="137" width="16" height="16" rx="4.5" className="fill-muted-foreground/25" />
        <TorroMark x={276} y={137} size={16} />
        <circle cx="284" cy="156.5" r="1.3" className="fill-foreground/60" />
        <rect x="298" y="137" width="16" height="16" rx="4.5" className="fill-muted-foreground/25" />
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
          Torrents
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
          Watch folder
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
