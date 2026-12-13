import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const projectRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const publicRoot = path.join(projectRoot, 'public')
const artworkRoot = path.join(publicRoot, 'artwork')
const configPath = path.join(projectRoot, 'src/data/gallery.json')
const config = JSON.parse(await readFile(configPath, 'utf8'))
const rasterPattern = /\.(?:jpe?g|png|webp|avif|tiff?)$/i
const assetCache = new Map()
const socialImages = new Set()
const warned = new Set()

function sourceFileFor(url) {
  if (typeof url !== 'string' || !url.startsWith('/artwork/')) return null
  const pathname = decodeURIComponent(new URL(url, 'https://local.invalid').pathname).replace(/^\/+/, '')
  const sourceFile = path.resolve(publicRoot, pathname)
  if (!sourceFile.startsWith(`${artworkRoot}${path.sep}`)) return null
  return sourceFile
}

function outputPathFor(sourceFile, kind, extension) {
  const relative = path.relative(artworkRoot, sourceFile)
  const parsed = path.parse(relative)
  return path.join(artworkRoot, 'optimized', kind, parsed.dir, `${parsed.name}.${extension}`)
}

function publicUrlFor(filePath) {
  return `/${path.relative(publicRoot, filePath).split(path.sep).join('/')}`
}

function outputUrlFor(sourceUrl, kind, extension) {
  const sourceFile = sourceFileFor(sourceUrl)
  return sourceFile ? publicUrlFor(outputPathFor(sourceFile, kind, extension)) : sourceUrl
}

async function isFresh(output, input) {
  try {
    const [outputInfo, inputInfo] = await Promise.all([stat(output), stat(input)])
    return outputInfo.mtimeMs >= inputInfo.mtimeMs
  } catch {
    return false
  }
}

async function ensureVariant(sourceFile, kind) {
  const extension = kind === 'social' ? 'jpg' : 'webp'
  const output = outputPathFor(sourceFile, kind, extension)
  if (!(await isFresh(output, sourceFile))) {
    await mkdir(path.dirname(output), { recursive: true })
    const image = sharp(sourceFile, { failOn: 'none' }).rotate()
    if (kind === 'slides') {
      await image.resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82, effort: 5 }).toFile(output)
    } else if (kind === 'thumbnails') {
      await image.resize({ width: 480, height: 480, fit: 'inside', withoutEnlargement: true }).webp({ quality: 76, effort: 5 }).toFile(output)
    } else {
      await image.resize({ width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true }).flatten({ background: '#fff' }).jpeg({ quality: 86, mozjpeg: true }).toFile(output)
    }
  }
  return publicUrlFor(output)
}

async function variantsFor(url) {
  if (assetCache.has(url)) return assetCache.get(url)
  const sourceFile = sourceFileFor(url)
  if (!sourceFile || !rasterPattern.test(sourceFile)) {
    const fallback = { slide: url, thumbnail: url, social: url }
    assetCache.set(url, fallback)
    return fallback
  }
  try {
    await stat(sourceFile)
    const result = {
      slide: await ensureVariant(sourceFile, 'slides'),
      thumbnail: await ensureVariant(sourceFile, 'thumbnails'),
      social: socialImages.has(url) ? await ensureVariant(sourceFile, 'social') : url,
    }
    assetCache.set(url, result)
    return result
  } catch (error) {
    if (!warned.has(url)) {
      warned.add(url)
      console.warn(`Skipping missing image ${url}: ${error.message}`)
    }
    const fallback = { slide: url, thumbnail: url, social: url }
    assetCache.set(url, fallback)
    return fallback
  }
}

function firstRaster(images = []) {
  return images.find(url => typeof url === 'string' && rasterPattern.test(url))
}

function originalImagesFor(item) {
  const current = item.images ?? []
  const previous = item.sourceImages
  if (!previous?.length) return current
  return current.map(url => previous.find(source => outputUrlFor(source, 'slides', 'webp') === url) ?? url)
}

function originalLightingFor(item) {
  const current = item.lightingImages ?? {}
  const previous = item.sourceLightingImages
  if (!previous) return current
  return Object.fromEntries(Object.entries(current).map(([key, url]) => {
    const source = previous[key]
    return [key, source && outputUrlFor(source, 'slides', 'webp') === url ? source : url]
  }))
}

const references = new Set()
function addReference(url, social = false) {
  if (!url) return
  references.add(url)
  if (social) socialImages.add(url)
}

for (const piece of [...(config.pyramids ?? []), ...(config.accessories ?? [])]) {
  for (const image of originalImagesFor(piece)) addReference(image)
  for (const image of Object.values(originalLightingFor(piece))) addReference(image)
  const preview = firstRaster(originalImagesFor(piece))
  if (preview) addReference(preview, true)
}
for (const image of config.heroGallery?.images ?? []) addReference(typeof image === 'string' ? image : image.originalSrc ?? image.src)
for (const video of config.heroGallery?.videos ?? []) addReference(video.sourceThumbnail ?? video.thumbnail)
for (const item of config.gallerySection?.items ?? []) {
  for (const image of originalImagesFor(item)) addReference(image)
  addReference(item.originalSrc ?? item.src)
  addReference(item.sourceThumbnail ?? item.thumbnail)
  const preview = firstRaster(originalImagesFor(item).length ? originalImagesFor(item) : [item.originalSrc ?? item.src, item.sourceThumbnail ?? item.thumbnail])
  if (preview) addReference(preview, true)
}
for (const image of references) await variantsFor(image)

async function applyImageVariants(item, field = 'images') {
  const originals = originalImagesFor(item)
  item.sourceImages = originals
  const variants = await Promise.all(originals.map(variantsFor))
  delete item.webImages
  delete item.webLightingImages
  delete item.optimizedImages
  delete item.optimizedLightingImages
  item.images = variants.map(variant => variant.slide)
  item.thumbnailImages = variants.map(variant => variant.thumbnail)
  const preview = firstRaster(originals)
  if (preview) item.openGraphImage = (await variantsFor(preview)).social

  const lightingOriginals = originalLightingFor(item)
  item.sourceLightingImages = lightingOriginals
  const lighting = Object.entries(lightingOriginals)
  if (lighting.length) {
    const lightingVariants = await Promise.all(lighting.map(([, url]) => variantsFor(url)))
    item.lightingImages = Object.fromEntries(lighting.map(([key], index) => [key, lightingVariants[index].slide]))
    item.thumbnailLightingImages = Object.fromEntries(lighting.map(([key], index) => [key, lightingVariants[index].thumbnail]))
  } else {
    delete item.sourceLightingImages
    delete item.lightingImages
    delete item.thumbnailLightingImages
  }
}

for (const piece of [...(config.pyramids ?? []), ...(config.accessories ?? [])]) {
  await applyImageVariants(piece)
}
for (const image of config.heroGallery?.images ?? []) {
  if (typeof image === 'string') continue
  const originalSrc = image.originalSrc && outputUrlFor(image.originalSrc, 'slides', 'webp') === image.src ? image.originalSrc : image.src
  image.originalSrc = originalSrc
  delete image.webSrc
  delete image.optimizedSrc
  const variants = await variantsFor(originalSrc)
  image.src = variants.slide
  image.thumbnailSrc = variants.thumbnail
}
for (const video of config.heroGallery?.videos ?? []) {
  const originalThumbnail = video.sourceThumbnail && outputUrlFor(video.sourceThumbnail, 'thumbnails', 'webp') === video.thumbnail ? video.sourceThumbnail : video.thumbnail
  if (!originalThumbnail) continue
  video.sourceThumbnail = originalThumbnail
  const variants = await variantsFor(originalThumbnail)
  video.thumbnail = variants.thumbnail
  delete video.webThumbnail
  video.thumbnailSrc = variants.thumbnail
}
for (const item of config.gallerySection?.items ?? []) {
  const originalSrc = item.originalSrc && outputUrlFor(item.originalSrc, 'slides', 'webp') === item.src ? item.originalSrc : item.src
  if (originalSrc) item.originalSrc = originalSrc
  const originalImages = originalImagesFor(item)
  if (originalImages.length) {
    item.sourceImages = originalImages
    const variants = await Promise.all(originalImages.map(variantsFor))
    item.images = variants.map(variant => variant.slide)
    item.thumbnailImages = variants.map(variant => variant.thumbnail)
    if (originalSrc) item.src = variants[originalImages.indexOf(originalSrc)]?.slide ?? variants[0]?.slide
    const preview = firstRaster(originalImages)
    if (preview) item.openGraphImage = (await variantsFor(preview)).social
  }
  const sourceThumbnail = item.sourceThumbnail && outputUrlFor(item.sourceThumbnail, 'thumbnails', 'webp') === item.thumbnail ? item.sourceThumbnail : item.thumbnail
  if (sourceThumbnail) {
    item.sourceThumbnail = sourceThumbnail
    const variants = await variantsFor(sourceThumbnail)
    item.thumbnail = variants.thumbnail
    item.thumbnailSrc = variants.thumbnail
    item.openGraphImage ??= variants.social
  } else if (item.thumbnailImages?.length) {
    item.thumbnail = item.thumbnailImages[0]
  }
  delete item.optimizedImages
  delete item.optimizedSrc
  delete item.webThumbnail
  delete item.thumbnailSrc
}

await writeFile(configPath, `${JSON.stringify(config, null, 2)}\n`)
const processed = [...assetCache.values()].filter(asset => asset.slide !== asset.thumbnail || /\/optimized\//.test(asset.slide)).length
console.log(`Optimized configured gallery images (${processed} raster files checked).`)
