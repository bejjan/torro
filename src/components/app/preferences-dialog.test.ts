import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, "preferences-dialog.tsx"), "utf8");
const prefUi = readFileSync(join(dir, "pref-ui.tsx"), "utf8");

assert.match(source, /CORE_NAV_GROUPS/);
assert.match(source, /PrefNavIcon/);
assert.match(source, /LARGE_DIALOG_CLASS/);
assert.match(source, /PREF_DIALOG_NAV_CLASS/);
assert.match(source, /PREF_DIALOG_SPLIT_CLASS/);
assert.match(source, /dirtyConfig/);
assert.match(source, /core\.set_config/);
assert.match(source, /web\.set_config/);
assert.match(prefUi, /@min-\[32rem\]:justify-between/);
assert.match(prefUi, /max-w-28/);
assert.match(prefUi, /PREF_DIALOG_NAV_CLASS/);
assert.match(prefUi, /flex-col overflow-hidden sm:flex-row/);
assert.match(prefUi, /checked=\{checked === true\}/);
assert.match(source, /ENC_POLICY_SELECT_ITEMS/);
assert.match(source, /ENC_LEVEL_SELECT_ITEMS/);
assert.match(source, /compact_allocation/);
assert.match(source, /outgoing_ports/);
assert.match(source, /enc_in_policy/);
assert.match(source, /enc_out_policy/);
assert.match(source, /enc_level/);
assert.match(source, /peer_tos/);
assert.match(source, /max_connections_per_second/);
assert.match(source, /share_ratio_limit/);
assert.match(source, /proxy_hostnames/);
assert.match(source, /anonymous_mode/);
assert.match(source, /announce_ip/);
assert.match(source, /WEB_LANGUAGE_METHODS/);
assert.match(source, /LabelPrefPage/);
assert.match(source, /LtConfigPage/);
assert.match(source, /PluginStubPage/);
assert.match(source, /show_session_speed/);
assert.match(source, /show_sidebar/);
assert.match(source, /TransmissionPreferences/);
assert.match(source, /QBittorrentPreferences/);
assert.doesNotMatch(source, /lorem ipsum/i);
assert.match(source, /NotifyTestButton/);
assert.match(source, /Test notification/);
assert.match(source, /title="Browser notifications"/);
assert.match(source, /PrefFieldset[\s\S]*title="Browser"/);

// Save saves, then closes the dialog, in every client's Settings; a failed save stays open.
for (const file of ["preferences-dialog.tsx", "transmission-preferences.tsx", "qbittorrent-preferences.tsx"]) {
  const settings = readFileSync(join(dir, file), "utf8");
  assert.match(
    settings,
    /toast\.success\("Settings saved"\);\s*\/\/[^\n]*\n\s*onOpenChange\(false\);\s*\} catch \(err\) \{\s*toast\.error/,
    file
  );
}

console.log("preferences-dialog tests passed");
