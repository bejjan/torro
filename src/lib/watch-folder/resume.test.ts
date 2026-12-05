import assert from "node:assert/strict";
import { resumeFailureHint, resumeWatchPermission, type ResumableHandle } from "./resume";

/** A fake saved folder: what the browser answers, and whether reading it works afterwards. */
function fakeFolder({
  answer,
  readable = true,
  delayMs = 0,
}: {
  answer: PermissionState | Error | undefined;
  readable?: boolean;
  delayMs?: number;
}) {
  const calls = { requests: 0, reads: 0, closed: 0 };
  const handle: ResumableHandle = {
    values() {
      return {
        [Symbol.asyncIterator]() {
          return {
            async next() {
              calls.reads += 1;
              if (!readable) throw Object.assign(new Error("not allowed"), { name: "NotAllowedError" });
              return { done: false, value: { kind: "file" as const, name: "a.torrent", getFile: async () => new File([], "a.torrent") } };
            },
            async return() {
              calls.closed += 1;
              return { done: true as const, value: undefined };
            },
          };
        },
      };
    },
    requestPermission:
      answer === undefined
        ? undefined
        : async () => {
            calls.requests += 1;
            if (delayMs) await new Promise((resolve) => setTimeout(resolve, delayMs));
            if (answer instanceof Error) throw answer;
            return answer;
          },
  };
  return { handle, calls };
}

async function main() {
  // Allowed, and the folder reads: granted. Reading stops after the first entry.
  {
    const { handle, calls } = fakeFolder({ answer: "granted" });
    assert.deepEqual(await resumeWatchPermission(handle), { outcome: "granted" });
    assert.equal(calls.requests, 1);
    assert.equal(calls.reads, 1);
    assert.equal(calls.closed, 1);
  }

  // Allowed, but the read still fails: unreadable, not a silent success.
  {
    const { handle } = fakeFolder({ answer: "granted", readable: false });
    const result = await resumeWatchPermission(handle);
    assert.equal(result.outcome, "unreadable");
    assert.equal((result.error as Error).name, "NotAllowedError");
  }

  // Refused, or answered without asking: the folder is not read at all.
  for (const answer of ["denied", "prompt"] as const) {
    const { handle, calls } = fakeFolder({ answer });
    assert.deepEqual(await resumeWatchPermission(handle), { outcome: answer });
    assert.equal(calls.reads, 0);
  }

  // The request throws (no user gesture, say): failed, with the error.
  {
    const gesture = Object.assign(new Error("User activation is required"), { name: "SecurityError" });
    const { handle } = fakeFolder({ answer: gesture });
    assert.deepEqual(await resumeWatchPermission(handle), { outcome: "failed", error: gesture });
  }

  // A browser without requestPermission is trusted, but the read still proves it.
  {
    const { handle, calls } = fakeFolder({ answer: undefined });
    assert.deepEqual(await resumeWatchPermission(handle), { outcome: "granted" });
    assert.equal(calls.reads, 1);
  }

  // A slow answer calls onSlow once, while still waiting; a quick one never does.
  {
    let slow = 0;
    const { handle } = fakeFolder({ answer: "granted", delayMs: 40 });
    assert.deepEqual(await resumeWatchPermission(handle, { slowMs: 10, onSlow: () => (slow += 1) }), {
      outcome: "granted",
    });
    assert.equal(slow, 1);

    let quick = 0;
    const fast = fakeFolder({ answer: "denied" });
    await resumeWatchPermission(fast.handle, { slowMs: 10, onSlow: () => (quick += 1) });
    await new Promise((resolve) => setTimeout(resolve, 30));
    assert.equal(quick, 0, "the timer is cleared once the browser answers");
  }

  // Every hint offers choosing the folder again.
  for (const outcome of ["denied", "prompt", "unreadable", "failed", "slow"] as const) {
    assert.match(resumeFailureHint(outcome), /[Cc]hoose (the folder|it) again/, outcome);
  }
}

main().then(
  () => console.log("watch folder resume tests passed"),
  (err) => {
    console.error(err);
    process.exitCode = 1;
  }
);
