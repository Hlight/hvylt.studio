# Peak / Forms

A responsive React + TypeScript gallery for pyramid art. The full-width hero automatically cycles through its independently configured images in `heroGallery.images`. Its gallery button opens those images followed by the videos configured under `heroGallery.videos`, which can show multiple pyramids. Hero images and videos can each have their own paradise layout URL; videos can also have a music link. The separate Gallery section between Paradise and the store lists reads mixed image/video entries from `gallerySection.items`. Regular pyramid galleries remain tied to one pyramid and use that pyramid's images and video. The page also has category filters, search, and global gallery likes.

## Run locally

```sh
npm install
npm run dev
```

## Edit the gallery

Update [`src/data/gallery.json`](src/data/gallery.json) to change the brand and page copy, pyramid titles, dates, categories, image paths, and YouTube URLs. Set `site.logoImage` to a square image path such as `/artwork/logo.webp`, then put that file under `public/artwork/`; the square logo will appear beside the first line of the hero title. Edit `heroGallery.images` independently to change the full-width hero slideshow; those images stay in `public/artwork/gallery/`. Each pyramid and accessory entry keeps four paths in `images`, a `youtubeUrl`, and a `musicUrl`; the video slide shows a link to that music alongside the **Add to cart** action. Configure hero videos separately in the top-level `heroGallery.videos` array. Each entry has a `title`, `youtubeUrl`, optional `thumbnail`, `musicUrl`, and its own `paradiseUrl`. The hero viewer shows its configured images followed by its videos; **Load paradise** opens that video's configured layout and the music link opens in a new tab. To create a video-specific layout, arrange the paradise section, copy its URL, then paste it into the matching `heroGallery.videos` entry's `paradiseUrl`. The starter pyramid entries use demo videos; replace each URL with your own YouTube link. Gallery images are organized by item under `public/artwork/pyramids/` and `public/artwork/accessories/`; see [`ARTWORK_ASSETS.md`](ARTWORK_ASSETS.md) for the folder list and file naming example. `coverArt` selects the sample color treatment used by the card artwork.

Each artwork card has a share control. It copies or shares a stable `/gallery/<slug>-<id>/` URL, and opening that URL opens the matching LightGallery. The build creates a separate HTML page for every pyramid with Open Graph and Twitter metadata. Set `site.siteUrl` to the exact public site origin in `src/data/gallery.json` before building for deployment (for example, `https://art.example.com`); social crawlers need that public base URL. The social preview image is the first configured image for that pyramid, so keep it the same image you want shown when its gallery opens. Use a publicly accessible JPG or PNG for the first image so Facebook can render it as a rich preview.

The accessories section is configured in the same JSON file under `accessories`. Each item uses four `images` paths and one `youtubeUrl`, and can have its own title, year, medium, and category. Put its selected images in that item's folder under `public/artwork/accessories/`; accessory share links use `/gallery/accessories/<slug>-<id>/`. The pyramid and accessory galleries sit alongside each other on wider screens (and stack on smaller screens). Both galleries show six entries per page.

Both galleries have **Add to cart** controls on their cards and inside the LightGallery viewer. The cart is saved in the visitor's browser and supports item removal. Each pyramid and accessory is marked `oneOfOne` and can only be added once. Add a numeric `priceUsd` to each item in `gallery.json` to show prices and calculate the subtotal. Checkout is intentionally unavailable until real prices and a payment provider are configured; no payment is collected by the current front end.

## Set up global gallery likes

Gallery likes use Supabase so the count is shared across visitors. Create a Supabase project, open its SQL Editor, and run [`supabase/migrations/20261203000000_gallery_likes.sql`](supabase/migrations/20261203000000_gallery_likes.sql). This creates a private likes table and the two RPC functions used by the site.

Copy the project URL and publishable key from the Supabase project API settings into a local `.env.local` file (use `.env.example` as the template) before running `npm run dev`. For GitHub Pages, add repository Actions variables named `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` under **Settings → Secrets and variables → Actions → Variables**. The publishable key is intended for the browser; do not use a service-role key here. Rebuild and deploy after setting the variables.

Each browser profile keeps a random visitor ID so a visitor can like or unlike each gallery and the database can maintain the shared total. Clearing that browser's site data creates a new visitor ID, so this is one like per browser profile rather than verified person.

Pagination appears automatically when a collection or filtered result contains more than six items. In the cart, click an item's thumbnail or title to reopen its gallery.

The **Pyramid paradise** section has three large and six small drop spaces. Drag pyramid thumbnails from the tray into a space, then use each space's image selector to choose one of that pyramid's configured images. Use **View paradise gallery** to preview the placed images in placeholder order. The current arrangement and image choices are stored in the `paradise` URL query parameter; use **Copy URL** to share that arrangement. Shared layouts use pyramids and images configured in `gallery.json`.

Add media to `gallerySection.items` in `gallery.json`. Image entries use `type: "image"`, `src`, `title`, and `paradiseUrl`. Video entries use `type: "video"`, `youtubeUrl`, `thumbnail`, `title`, `paradiseUrl`, and an optional `musicUrl`. The viewer shows a **Load paradise** action for each entry with a configured URL. Hero image entries use `src` and `paradiseUrl`; hero video entries already support `paradiseUrl` and optional `musicUrl`.

Selected Works includes lighting filters for **Blacklight**, **Sunlight**, and **Light stand**. Configure a per-pyramid `lightingImages` object to supply the still used as its card thumbnail in each filter. For example: `"lightingImages": { "blacklight": "/artwork/pyramids/25-untitled-pyramid/blacklight.jpg", "sunlight": "/artwork/pyramids/25-untitled-pyramid/sunlight.jpg", "lightStand": "/artwork/pyramids/25-untitled-pyramid/light-stand.jpg" }`. Only galleries with an image configured for the selected condition appear in that view; clicking a card still opens its regular gallery.

The crew section is configured in the top-level `crew` array in `gallery.json`. Each entry supports `name`, `subtitle`, `image`, and either `contactUrl` or `musicUrl`. Put portrait files under `public/` and set `image` to a root-relative path. `contactUrl` displays a contact link; otherwise `musicUrl` displays a listening link.

## Build

```sh
npm run build
```
