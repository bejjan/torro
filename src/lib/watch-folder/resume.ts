/**
 * Asking the browser to let torro read the watched folder again, after a reload
 * or a restart. Kept apart from the React provider so every way it can go is
 * testable with a fake folder.
 */

import type { WatchDirectoryHandle } from "./handle-store";

/**
 * - `granted`: allowed, and the folder was read to prove it.
 * - `denied` / `prompt`: the browser refused, or answered without asking.
 * - `unreadable`: the browser said yes, but reading the folder still failed.
 * - `failed`: the request itself threw (no user activation, a detached handle).
 */
export type ResumeOutcome = "granted" | "denied" | "prompt" | "unreadable" | "failed";

export type ResumableHandle = Pick<WatchDirectoryHandle, "values" | "requestPermission">;

/** How long the browser may take to answer before torro offers the folder picker as well. */
export const RESUME_SLOW_MS = 5000;

/** Read the folder's first entry: the cheapest proof that it can be read. */
async function listFirstEntry(handle: ResumableHandle) {
  const entries = handle.values()[Symbol.asyncIterator]();
  await entries.next();
  await entries.return?.();
}

/**
 * Must be called from a click: the browser only asks with a user gesture.
 * `onSlow` runs if the browser has not answered after `slowMs`, which is what
 * a prompt that never showed looks like from here.
 */
export async function resumeWatchPermission(
  handle: ResumableHandle,
  { onSlow, slowMs = RESUME_SLOW_MS }: { onSlow?: () => void; slowMs?: number } = {}
): Promise<{ outcome: ResumeOutcome; error?: unknown }> {
  const timer = onSlow ? setTimeout(onSlow, slowMs) : null;
  let state: PermissionState;
  try {
    state = (await handle.requestPermission?.({ mode: "read" })) ?? "granted";
  } catch (error) {
    return { outcome: "failed", error };
  } finally {
    if (timer) clearTimeout(timer);
  }
  if (state !== "granted") return { outcome: state };
  try {
    await listFirstEntry(handle);
  } catch (error) {
    return { outcome: "unreadable", error };
  }
  return { outcome: "granted" };
}

/** What the toast says when resuming did not work; every case offers choosing the folder again. */
export function resumeFailureHint(outcome: Exclude<ResumeOutcome, "granted"> | "slow"): string {
  switch (outcome) {
    case "denied":
      return "The browser didn’t allow it. Choose the folder again to allow it.";
    case "unreadable":
      return "The browser allowed it, but the folder still can’t be read. Choose it again.";
    case "slow":
      return "If the browser didn’t show a prompt, choose the folder again to allow it.";
    default:
      return "The browser didn’t ask. Choose the folder again to allow it.";
  }
}
