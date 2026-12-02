import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const distRoot = path.join(projectRoot, 'dist')
const galleryConfig = JSON.parse(await readFile(path.join(projectRoot, 'src/data/gallery.json'), 'utf8'))
const template = (await readFile(path.join(distRoot, 'index.html'), 'utf8'))
  .replace(/^\s*<link rel="canonical"[^>]*\/?\s*>\s*$/gm, '')
  .replace(/^\s*<meta (?:property="og:[^"]+"|name="twitter:[^"]+")[^>]*\/?\s*>\s*$/gm, '')
const siteUrl = (process.env.SITE_URL || galleryConfig.site.siteUrl).replace(/\/+$/, '')

function escapeHtml(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

function gallerySlug(piece) {
  const title = piece.title.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return `${title}-${piece.id}`
}

function socialMetadata({ title, description, url, imageUrl, imageAlt, imageType, siteName }) {
  return [
    `<link rel="canonical" href="${escapeHtml(url)}" />`,
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
    '<meta property="og:type" content="website" />',
    `<meta property="og:url" content="${escapeHtml(url)}" />`,
    `<meta property="og:site_name" content="${escapeHtml(siteName)}" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
    `<meta property="og:image" content="${escapeHtml(imageUrl)}" />`,
    ...(imageType ? [`<meta property="og:image:type" content="${imageType}" />`] : []),
    `<meta property="og:image:alt" content="${escapeHtml(imageAlt)}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(imageUrl)}" />`,
  ].join('\n    ')
}

const homeTitle = `${galleryConfig.site.brand} ${galleryConfig.site.brandSuffix} — Pyramid Art`.replace(/\s+/g, ' ').trim()
const homeDescription = galleryConfig.site.heroIntro
const homeImage = galleryConfig.site.openGraphImage || galleryConfig.heroGallery?.images?.[0] || galleryConfig.pyramids[0]?.images[0]
const homeImageUrl = new URL(homeImage, `${siteUrl}/`).href
const homeImageType = ({ '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif' })[path.extname(new URL(homeImageUrl).pathname).toLowerCase()]
const homeMetadata = socialMetadata({
  title: homeTitle,
  description: homeDescription,
  url: `${siteUrl}/`,
  imageUrl: homeImageUrl,
  imageAlt: `${galleryConfig.site.brand} logo`,
  imageType: homeImageType,
  siteName: galleryConfig.site.brand,
})
const homeHtml = template
  .replace(/<title>.*?<\/title>/s, `<title>${escapeHtml(homeTitle)}</title>`)
  .replace(/<meta name="description"[^>]*\/?\s*>/i, `<meta name="description" content="${escapeHtml(homeDescription)}" />`)
  .replace('</head>', `    ${homeMetadata}\n  </head>`)
await writeFile(path.join(distRoot, 'index.html'), homeHtml)

const allGalleries = [
  ...galleryConfig.pyramids.map(piece => ({ ...piece, galleryGroup: 'pyramids' })),
  ...galleryConfig.accessories.map(piece => ({ ...piece, galleryGroup: 'accessories' })),
]

for (const piece of allGalleries) {
  const route = piece.galleryGroup === 'accessories'
    ? `/gallery/accessories/${gallerySlug(piece)}/`
    : `/gallery/${gallerySlug(piece)}/`
  const canonicalUrl = `${siteUrl}${route}`
  const imageUrl = new URL(piece.images[0], `${siteUrl}/`).href
  const title = `${piece.title} — ${galleryConfig.site.brand}`
  const description = `${piece.title} (${piece.year}) · ${piece.medium}. View this gallery.`
  const imageAlt = `${piece.title} — featured artwork`
  const imageType = ({ '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif' })[path.extname(new URL(imageUrl).pathname).toLowerCase()]
  const metadata = socialMetadata({ title, description, url: canonicalUrl, imageUrl, imageAlt, imageType, siteName: galleryConfig.site.brand })

  const html = template
    .replace(/<title>.*?<\/title>/s, `<title>${escapeHtml(title)}</title>`)
    .replace(/<meta name="description"[^>]*\/?\s*>/i, `<meta name="description" content="${escapeHtml(description)}" />`)
    .replace('</head>', `    ${metadata}\n  </head>`)

  const output = path.join(distRoot, route, 'index.html')
  await mkdir(path.dirname(output), { recursive: true })
  await writeFile(output, html)
}

console.log(`Generated ${allGalleries.length} shareable gallery pages using ${siteUrl}`)
