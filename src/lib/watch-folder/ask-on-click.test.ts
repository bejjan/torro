import assert from "node:assert/strict";
import { askOnFirstFreeClick } from "./ask-on-click";

/** A click target and a manual scheduler, so each click's "after handlers" step runs when the test says. */
function setup() {
  const target = new EventTarget();
  const queued: (() => void)[] = [];
  let asks = 0;
  let pickers = 0;
  const stop = askOnFirstFreeClick({
    target,
    ask: () => (asks += 1),
    pickerOpens: () => pickers,
    schedule: (run) => queued.push(run),
  });
  const click = (on: Partial<{ tagName: string; type: string }> = { tagName: "DIV" }) => {
    const event = new Event("click");
    Object.defineProperty(event, "target", { value: on });
    target.dispatchEvent(event);
  };
  const flush = () => queued.splice(0).forEach((run) => run());
  return {
    click,
    flush,
    stop,
    openPicker: () => (pickers += 1),
    get asks() {
      return asks;
    },
  };
}

// A plain click asks once, after its own handlers; later clicks do not ask again.
{
  const t = setup();
  t.click();
  assert.equal(t.asks, 0, "not before the click is handled");
  t.flush();
  assert.equal(t.asks, 1);
  t.click();
  t.flush();
  assert.equal(t.asks, 1);
}

// A click that opened the folder picker is skipped, and the next plain click asks.
{
  const t = setup();
  t.click({ tagName: "BUTTON" });
  t.openPicker();
  t.flush();
  assert.equal(t.asks, 0);
  t.click();
  t.flush();
  assert.equal(t.asks, 1);
}

// A click that opened a file input (Add file) is skipped too.
{
  const t = setup();
  t.click({ tagName: "BUTTON" });
  t.click({ tagName: "INPUT", type: "file" });
  t.flush();
  assert.equal(t.asks, 0);
  t.click();
  t.flush();
  assert.equal(t.asks, 1);
}

// Other inputs are ordinary clicks.
{
  const t = setup();
  t.click({ tagName: "INPUT", type: "text" });
  t.flush();
  assert.equal(t.asks, 1);
}

// Stopped (access came back, or the folder was removed): never asks.
{
  const t = setup();
  t.click();
  t.stop();
  t.flush();
  t.click();
  t.flush();
  assert.equal(t.asks, 0);
}

console.log("watch folder ask-on-click tests passed");
