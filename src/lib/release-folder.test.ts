import assert from "node:assert/strict";
import {
  releaseFolderCompletion,
  releaseFolderName,
  sharedReleaseFolder,
  withReleaseFolder,
} from "./release-folder";

// Series: the title stops at the season marker.
assert.equal(
  releaseFolderName("House.of.the.Dragon.S03.1080p.AMZN.WEB-DL.DDPA5.1.H.264-NTb.[BTN].torrent"),
  "House Of The Dragon"
);
assert.equal(releaseFolderName("House.of.the.Dragon.S03.1080p.AMZN.WEB-DL.DDPA5.1.H.264-NTb"), "House Of The Dragon");
assert.equal(releaseFolderName("The.Bear.S02E05.720p.HDTV.x264"), "The Bear");
assert.equal(releaseFolderName("Severance.S01-S02.2160p.ATVP.WEB-DL"), "Severance");
assert.equal(releaseFolderName("Show_Name_3x07_HDTV"), "Show Name");
assert.equal(releaseFolderName("The Office Season 2 Complete"), "The Office");
assert.equal(releaseFolderName("[SubsPlease] Frieren S02E03 [1080p]"), "Frieren");
assert.equal(releaseFolderName("Doctor.Who.2005.S14.1080p.WEB"), "Doctor Who (2005)", "a series year disambiguates");
assert.equal(releaseFolderName("Spider-Man.Into.the.Spider-Verse.S01"), "Spider-Man Into The Spider-Verse");

// Films: the last year before the release details.
assert.equal(
  releaseFolderName("Just.Play.Dead.2026.2160p.AMZN.WEB-DL.DTS-HD.MA.5.1.HDR10P.H.265-TooDeadToCare.torrent"),
  "Just Play Dead (2026)"
);
assert.equal(releaseFolderName("Blade.Runner.2049.2017.1080p.BluRay.x264"), "Blade Runner 2049 (2017)");
assert.equal(releaseFolderName("2001.A.Space.Odyssey.1968.2160p.UHD.BluRay"), "2001 A Space Odyssey (1968)");
assert.equal(releaseFolderName("Heat (1995) 1080p BluRay"), "Heat (1995)");
assert.equal(releaseFolderName("Alien 1979 Directors Cut"), "Alien (1979)");
assert.equal(releaseFolderName("iCarly.2021.S01.WEB"), "iCarly (2021)", "mixed case is kept");

// Nothing to go on.
assert.equal(releaseFolderName("ubuntu-24.04-desktop-amd64.iso"), null);
assert.equal(releaseFolderName("Some Random Folder"), null);
assert.equal(releaseFolderName("1080p.WEB-DL"), null);
assert.equal(releaseFolderName(""), null);
assert.equal(releaseFolderName(null), null);
assert.equal(releaseFolderName("S01E01.1080p"), null, "a marker with no title before it");

// Completion: the part after the last separator matches the folder's start.
assert.equal(releaseFolderCompletion("/film/Ju", "Just Play Dead (2026)"), "/film/Just Play Dead (2026)");
assert.equal(releaseFolderCompletion("/tv/Hou", "House Of The Dragon"), "/tv/House Of The Dragon");
assert.equal(releaseFolderCompletion("/tv/hou", "House Of The Dragon"), "/tv/House Of The Dragon", "ignores case");
assert.equal(releaseFolderCompletion("/tv/", "House Of The Dragon"), "/tv/House Of The Dragon");
assert.equal(releaseFolderCompletion("/mnt/media/tv/House of", "House Of The Dragon"), "/mnt/media/tv/House Of The Dragon");
assert.equal(releaseFolderCompletion("D:\\TV\\Ho", "House Of The Dragon"), "D:\\TV\\House Of The Dragon");
assert.equal(releaseFolderCompletion("/tv/Bar", "House Of The Dragon"), null);
assert.equal(releaseFolderCompletion("/tv/House Of The Dragon", "House Of The Dragon"), null, "already typed out");
assert.equal(releaseFolderCompletion("/tv/house of the dragon", "House Of The Dragon"), null);
assert.equal(releaseFolderCompletion("tv", "House Of The Dragon"), null, "no folder typed yet");
assert.equal(releaseFolderCompletion("/tv/Ho", null), null);

// Several torrents: only when they all name the same folder.
assert.equal(
  sharedReleaseFolder(["House.of.the.Dragon.S03E01.1080p", "House.of.the.Dragon.S03E02.1080p"]),
  "House Of The Dragon"
);
assert.equal(sharedReleaseFolder(["House.of.the.Dragon.S03E01", "The.Bear.S02E05"]), null);
assert.equal(sharedReleaseFolder(["House.of.the.Dragon.S03E01", "ubuntu.iso"]), null);
assert.equal(sharedReleaseFolder([]), null);

// The list: the completion first, once.
assert.deepEqual(withReleaseFolder(["/tv", "/film"], "/tv/The Bear"), ["/tv/The Bear", "/tv", "/film"]);
assert.deepEqual(withReleaseFolder(["/tv/The Bear", "/tv"], "/tv/The Bear"), ["/tv/The Bear", "/tv"]);
assert.deepEqual(withReleaseFolder(["/tv"], null), ["/tv"]);

console.log("release-folder tests passed");
