import assert from "node:assert/strict";
import { resolveTransmissionTarget } from "./proxy";

// A demo session must reach the demo backend even when a server URL is sent or saved.
{
  const req = (headers: Record<string, string>) => ({ headers: new Headers(headers) }) as never;
  const real = resolveTransmissionTarget(req({ "x-transmission-url": "http://192.168.1.10:9091" }));
  assert.equal(real.demo, false);
  assert.notEqual(real.target, "");
  const demo = resolveTransmissionTarget(req({ "x-transmission-url": "http://192.168.1.10:9091", "x-torro-demo": "1" }));
  assert.deepEqual(demo, { target: "", demo: true });
  const loadTest = resolveTransmissionTarget(
    req({ "x-transmission-url": "http://192.168.1.10:9091", "x-torro-admin-demo": JSON.stringify({ enabled: true, count: 5 }) })
  );
  assert.deepEqual(loadTest, { target: "", demo: true });
  // Only the exact marker counts.
  assert.equal(resolveTransmissionTarget(req({ "x-transmission-url": "http://192.168.1.10:9091", "x-torro-demo": "0" })).demo, false);
}

console.log("transmission proxy tests passed");
