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

async function getImageDimensions(imageUrl) {
  const pathname = decodeURIComponent(new URL(imageUrl).pathname).replace(/^\/+/, '')
  const publicDir = path.resolve(projectRoot, 'public')
  const imagePath = path.resolve(publicDir, pathname)
  if (!imagePath.startsWith(`${publicDir}${path.sep}`)) return {}

  try {
    const imageData = await readFile(imagePath)
    const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    if (imageData.subarray(0, 8).equals(pngSignature)) {
      return { imageWidth: imageData.readUInt32BE(16), imageHeight: imageData.readUInt32BE(20) }
    }
  } catch {
    // External or unsupported image files can still use the base Open Graph tags.
  }

  return {}
}

function gallerySlug(piece) {
  const title = piece.title.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return `${title}-${piece.id}`
}

function shareImage(piece) {
  return piece.openGraphImage
    || piece.images?.find(image => !/\.svg(?:[?#].*)?$/i.test(image))
    || piece.images?.[0]
    || galleryConfig.site.openGraphImage
    || '/HVYLT-LOGO-square1b.webp'
}

function socialMetadata({ title, description, url, imageUrl, imageAlt, imageType, imageWidth, imageHeight, siteName }) {
  return [
    `<link rel="canonical" href="${escapeHtml(url)}" />`,
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
    '<meta property="og:type" content="website" />',
    `<meta property="og:url" content="${escapeHtml(url)}" />`,
    `<meta property="og:site_name" content="${escapeHtml(siteName)}" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
    `<meta property="og:image" content="${escapeHtml(imageUrl)}" />`,
    `<meta property="og:image:secure_url" content="${escapeHtml(imageUrl)}" />`,
    ...(imageType ? [`<meta property="og:image:type" content="${imageType}" />`] : []),
    ...(imageWidth ? [`<meta property="og:image:width" content="${imageWidth}" />`] : []),
    ...(imageHeight ? [`<meta property="og:image:height" content="${imageHeight}" />`] : []),
    `<meta property="og:image:alt" content="${escapeHtml(imageAlt)}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(imageUrl)}" />`,
  ].join('\n    ')
}

const homeTitle = `${galleryConfig.site.brand} ${galleryConfig.site.brandSuffix} — Pyramid Art`.replace(/\s+/g, ' ').trim()
const homeDescription = galleryConfig.site.heroIntro
const homeImage = galleryConfig.site.openGraphImage || galleryConfig.heroGallery?.images?.[0]?.openGraphImage || galleryConfig.heroGallery?.images?.[0]?.src || galleryConfig.pyramids[0]?.openGraphImage || galleryConfig.pyramids[0]?.images[0]
const homeImageUrl = new URL(homeImage, `${siteUrl}/`).href
const homeImageType = ({ '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/png', '.gif': 'image/gif' })[path.extname(new URL(homeImageUrl).pathname).toLowerCase()]
const homeImageDimensions = await getImageDimensions(homeImageUrl)
const homeMetadata = socialMetadata({
  title: homeTitle,
  description: homeDescription,
  url: `${siteUrl}/`,
  imageUrl: homeImageUrl,
  imageAlt: `${galleryConfig.site.brand} logo`,
  imageType: homeImageType,
  ...homeImageDimensions,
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
  const imageUrl = new URL(shareImage(piece), `${siteUrl}/`).href
  const title = `${piece.title} — ${galleryConfig.site.brand}`
  const description = `${piece.title} (${piece.year}) · ${piece.medium}. View this gallery.`
  const imageAlt = `${piece.title} — featured artwork`
  const imageType = ({ '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/png', '.gif': 'image/gif' })[path.extname(new URL(imageUrl).pathname).toLowerCase()]
  const imageDimensions = await getImageDimensions(imageUrl)
  const metadata = socialMetadata({ title, description, url: canonicalUrl, imageUrl, imageAlt, imageType, ...imageDimensions, siteName: galleryConfig.site.brand })

  const html = template
    .replace(/<title>.*?<\/title>/s, `<title>${escapeHtml(title)}</title>`)
    .replace(/<meta name="description"[^>]*\/?\s*>/i, `<meta name="description" content="${escapeHtml(description)}" />`)
    .replace('</head>', `    ${metadata}\n  </head>`)

  const output = path.join(distRoot, route, 'index.html')
  await mkdir(path.dirname(output), { recursive: true })
  await writeFile(output, html)
}

console.log(`Generated ${allGalleries.length} shareable gallery pages using ${siteUrl}`)

const paradiseGalleries = (galleryConfig.gallerySection?.items ?? [])
  .map((item, index) => ({ item, index }))
  .filter(({ item }) => item.type === 'video' ? Boolean(item.youtubeUrl) : Boolean(item.src || item.images?.length))

for (const { item, index } of paradiseGalleries) {
  const id = item.id || `${item.title.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${index + 1}`
  const route = `/gallery/paradise/${encodeURIComponent(id)}/`
  const canonicalUrl = `${siteUrl}${route}`
  const previewImage = item.openGraphImage || (item.type === 'video' ? item.thumbnail || homeImage : item.thumbnail || item.images?.[0] || item.src || homeImage)
  const imageUrl = new URL(previewImage, `${siteUrl}/`).href
  const title = `${item.title} — ${galleryConfig.site.brand}`
  const description = `${item.title} — a multi-item Pyramid Paradise gallery.`
  const imageAlt = `${item.title} — paradise gallery preview`
  const imageType = ({ '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/png', '.gif': 'image/gif', '.webp': 'image/webp' })[path.extname(new URL(imageUrl).pathname).toLowerCase()]
  const imageDimensions = await getImageDimensions(imageUrl)
  const metadata = socialMetadata({ title, description, url: canonicalUrl, imageUrl, imageAlt, imageType, ...imageDimensions, siteName: galleryConfig.site.brand })

  const html = template
    .replace(/<title>.*?<\/title>/s, `<title>${escapeHtml(title)}</title>`)
    .replace(/<meta name="description"[^>]*\/?\s*>/i, `<meta name="description" content="${escapeHtml(description)}" />`)
    .replace('</head>', `    ${metadata}\n  </head>`)

  const output = path.join(distRoot, route, 'index.html')
  await mkdir(path.dirname(output), { recursive: true })
  await writeFile(output, html)
}

console.log(`Generated ${paradiseGalleries.length} paradise gallery pages with unique share previews`)
