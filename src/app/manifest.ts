import type { MetadataRoute } from "next";

/**
 * Makes torro installable as an app. Installed, it opens .torrent files (from
 * Finder or the browser's download list) and magnet links: both reach the
 * open torro window through the launch queue (`launch-queue.ts`).
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "torro",
    short_name: "torro",
    description: "Web UI for Deluge, Transmission and qBittorrent",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#0a0a0a",
    icons: [
      { src: "/icons/torro-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/torro-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/torro-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    file_handlers: [{ action: "/", accept: { "application/x-bittorrent": [".torrent"] } }],
    protocol_handlers: [{ protocol: "magnet", url: "/?magnet=%s" }],
    // Files and links opened while torro is already open go to that window.
    launch_handler: { client_mode: ["focus-existing", "auto"] },
  };
}
