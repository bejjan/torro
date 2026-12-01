"use client";

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

/** Very quick: the pane should feel like it snaps into place, not like a transition to wait for. */
export const PANE_ANIMATION_MS = 160;

/** Expo-out: most of the distance in the first few frames, then it settles. */
export const PANE_EASING = "cubic-bezier(0.16, 1, 0.3, 1)";

export type PaneEdge = "right" | "bottom";

/** No animation for reduced motion, or in a hidden tab (whose animations do not advance). */
function reducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return document.hidden || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Off-screen past the edge the pane is docked to. */
function hiddenTransform(edge: PaneEdge): string {
  return edge === "right" ? "translateX(100%)" : "translateY(100%)";
}

/** Slide `element` out past `edge`; `done` runs when it is gone (or soon after, if animations stall). */
function slideOut(element: HTMLElement, edge: PaneEdge, done: () => void): () => void {
  const animation = element.animate([{ transform: "none" }, { transform: hiddenTransform(edge) }], {
    duration: PANE_ANIMATION_MS,
    easing: PANE_EASING,
    fill: "forwards",
  });
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    done();
  };
  animation.onfinish = finish;
  // Finish even if the animation never does (the tab is hidden mid-way).
  const fallback = window.setTimeout(finish, PANE_ANIMATION_MS + 100);
  return () => {
    window.clearTimeout(fallback);
    animation.cancel();
  };
}

/**
 * Slides a docked pane in from the edge it is docked to when it opens, out again
 * when it closes, and out and back in when it moves to the other edge. Returns
 * the id to render (`id` while open, the last id while closing, null once closed)
 * and the edge to lay the pane out at, which lags `edge` while the pane slides
 * out of its old place.
 *
 * Only a transform is animated, never the pane's size, so nothing inside it
 * re-lays out mid-animation (no text reflowing). Web Animations rather than a CSS
 * transition, so dragging the pane's edge is not animated too.
 */
export function usePanePresence(
  id: string | null,
  ref: RefObject<HTMLElement | null>,
  edge: PaneEdge
): { id: string | null; edge: PaneEdge } {
  const [previousId, setPreviousId] = useState(id);
  const [closingId, setClosingId] = useState<string | null>(null);
  const [shownEdge, setShownEdge] = useState(edge);
  const [redocking, setRedocking] = useState(false);

  // Derived from the previous render, during render (no effect round trip).
  if (id !== previousId) {
    setPreviousId(id);
    if (id == null && previousId != null && !reducedMotion()) setClosingId(previousId);
    else if (id != null && closingId != null) setClosingId(null);
  }
  if (edge !== shownEdge && !redocking) {
    // Open: slide out of the old edge first. Closed or reduced motion: just move.
    if (id != null && !reducedMotion()) setRedocking(true);
    else setShownEdge(edge);
  }
  const shownId = id ?? closingId;

  // The latest wanted edge, for the moment the slide-out ends.
  const edgeRef = useRef(edge);
  useEffect(() => {
    edgeRef.current = edge;
  });

  // Slide in when the pane opens, and when it reappears at its new edge.
  const wasOpen = useRef(false);
  const lastEdge = useRef(shownEdge);
  const open = id != null && !redocking;
  useLayoutEffect(() => {
    const entering = open && (!wasOpen.current || lastEdge.current !== shownEdge);
    wasOpen.current = open;
    lastEdge.current = shownEdge;
    const element = ref.current;
    if (!entering || !element || reducedMotion()) return;
    const animation = element.animate([{ transform: hiddenTransform(shownEdge) }, { transform: "none" }], {
      duration: PANE_ANIMATION_MS,
      easing: PANE_EASING,
    });
    // A page whose animations do not advance (hidden or offscreen) must not keep the pane away.
    const fallback = window.setTimeout(() => animation.cancel(), PANE_ANIMATION_MS + 100);
    animation.onfinish = () => window.clearTimeout(fallback);
  }, [open, shownEdge, ref]);

  // Close: slide out, then unmount.
  useEffect(() => {
    if (closingId == null) return;
    const element = ref.current;
    if (!element) {
      setClosingId(null);
      return;
    }
    return slideOut(element, shownEdge, () => setClosingId(null));
  }, [closingId, shownEdge, ref]);

  // Move to the other edge: slide out of the old one, then lay out at the new one (which slides in).
  useEffect(() => {
    if (!redocking) return;
    const element = ref.current;
    const move = () => {
      setShownEdge(edgeRef.current);
      setRedocking(false);
    };
    if (!element) {
      move();
      return;
    }
    return slideOut(element, shownEdge, move);
  }, [redocking, shownEdge, ref]);

  return { id: shownId, edge: shownEdge };
}
