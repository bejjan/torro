/**
 * Asking for the watched folder again without a "Resume watching" click.
 * Browsers only let a page ask for folder access from a user gesture, so the
 * closest torro can get to asking on load is asking on the first click.
 *
 * The ask waits until the click has been handled, and is skipped for a click
 * that opened a picker itself (a folder picker, or a file input for adding
 * torrents): two native prompts at once would fight, and the picker matters
 * more. Such a click does not use up the ask; the next one tries again.
 */

type ClickTarget = Pick<EventTarget, "addEventListener" | "removeEventListener">;

function isFileInput(target: EventTarget | null): boolean {
  const input = target as { tagName?: string; type?: string } | null;
  return input?.tagName === "INPUT" && input.type === "file";
}

/**
 * Calls `ask` once, after the first click that opened no picker. `pickerOpens`
 * counts the folder pickers opened so far. Returns a function that stops listening.
 */
export function askOnFirstFreeClick({
  target,
  ask,
  pickerOpens,
  schedule = (run) => void setTimeout(run, 0),
}: {
  target: ClickTarget;
  ask: () => void;
  pickerOpens: () => number;
  /** Runs `run` once the click's own handlers are done; the user gesture lasts a few seconds. */
  schedule?: (run: () => void) => void;
}): () => void {
  let done = false;
  let fileInputClicked = false;

  const stop = () => {
    done = true;
    target.removeEventListener("click", onClick, true);
  };

  function onClick(event: Event) {
    if (done) return;
    // A file input's click arrives inside the click that triggered it.
    if (isFileInput(event.target)) {
      fileInputClicked = true;
      return;
    }
    fileInputClicked = false;
    const before = pickerOpens();
    schedule(() => {
      if (done || fileInputClicked || pickerOpens() !== before) return;
      stop();
      ask();
    });
  }

  target.addEventListener("click", onClick, true);
  return stop;
}
