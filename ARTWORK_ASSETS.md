# Web-ready gallery artwork

This folder mirrors the category/item layout of `artwork.source` while keeping only files selected for the public site.

## Where to put selected images

Use the matching item folder below. Add only web-ready still images that you want visitors to download. Keep full-resolution originals and `.mov` source videos in `artwork.source`; videos for the site should be edited in CapCut and uploaded to YouTube, then configured with the item’s `youtubeUrl` in `src/data/gallery.json`.

After adding images, update that item’s `images` array in `src/data/gallery.json`. For example, for The Long Shadow, use paths such as `/artwork/pyramids/1-the-long-shadow/01.jpg`.

The currently configured gallery images have been moved into their matching folders, and `gallery.json` now points to those files. Hero slideshow images remain in `/artwork/gallery/` because the hero gallery uses that independent location. Repeated demo photos were copied into each item folder so every gallery can be curated separately. Shared pyramid placeholder SVGs live in `public/artwork/pyramids/defaults/` and the matching source versions live in `artwork.source/pyramids/defaults/`; pyramid JSON entries use the shared public defaults until you replace them with selected gallery images.

## Pyramids

- `pyramids/1-the-long-shadow/` — The Long Shadow (gallery ID 1)
- `pyramids/2-quiet-geometry-1/` — Quiet Geometry 1 (gallery ID 2)
- `pyramids/3-dusk-monument-1/` — Dusk Monument 1 (gallery ID 3)
- `pyramids/4-desert-measure-1/` — Desert Measure 1 (gallery ID 4)
- `pyramids/5-a-place-apart-1/` — A Place Apart 1 (gallery ID 5)
- `pyramids/6-golden-ratio-1/` — Golden Ratio 1 (gallery ID 6)
- `pyramids/7-the-long-shadow-2/` — The Long Shadow 2 (gallery ID 7)
- `pyramids/8-quiet-geometry-2/` — Quiet Geometry 2 (gallery ID 8)
- `pyramids/9-dusk-monument-2/` — Dusk Monument 2 (gallery ID 9)
- `pyramids/10-desert-measure-2/` — Desert Measure 2 (gallery ID 10)
- `pyramids/11-a-place-apart-2/` — A Place Apart 2 (gallery ID 11)
- `pyramids/12-golden-ratio-2/` — Golden Ratio 2 (gallery ID 12)
- `pyramids/13-jade-stone/` — Jade Stone (gallery ID 13)
- `pyramids/14-rose-beacon/` — Rose Beacon (gallery ID 14)
- `pyramids/15-jade-vortex/` — Jade Vortex (gallery ID 1014)
- `pyramids/16-tidal-halo/` — Tidal Halo (gallery ID 16)
- `pyramids/17-aurora-pulse/` — Aurora Pulse (gallery ID 17)
- `pyramids/18-night-garden/` — Night Garden (gallery ID 18)
- `pyramids/19-glacial-echo/` — Glacial Echo (gallery ID 19)
- `pyramids/20-verdant-canopy/` — Verdant Canopy (gallery ID 20)
- `pyramids/21-midnight-grove/` — Midnight Grove (gallery ID 21)
- `pyramids/22-emerald-orbit/` — Emerald Orbit (gallery ID 22)
- `pyramids/23-indigo-current/` — Indigo Current (gallery ID 23)
- `pyramids/24-night-signal/` — Night Signal (gallery ID 24)
- `pyramids/25-untitled-pyramid/` — Untitled Pyramid (gallery ID 25)

## Accessories

- `accessories/101-coaster-stand-1/` — Coaster Stand 1 (gallery ID 101)
- `accessories/102-resin-tray-stand-1/` — Resin Tray Stand 1 (gallery ID 102)
- `accessories/103-pocket-companions-1/` — Pocket Companions 1 (gallery ID 103)
- `accessories/104-coaster-stand-2/` — Coaster Stand 2 (gallery ID 104)
- `accessories/105-resin-tray-stand-2/` — Resin Tray Stand 2 (gallery ID 105)
- `accessories/106-pocket-companions-2/` — Pocket Companions 2 (gallery ID 106)
- `accessories/107-coaster-stand-3/` — Coaster Stand 3 (gallery ID 107)
- `accessories/108-resin-tray-stand-3/` — Resin Tray Stand 3 (gallery ID 108)
- `accessories/109-pocket-companions-3/` — Pocket Companions 3 (gallery ID 109)
