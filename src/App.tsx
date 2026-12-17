import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Check, Copy, Heart, Minus, Music2, Play, Plus, Search, Share2, ShoppingBag, Trash2, X } from 'lucide-react'
import { LightGallery } from '@lightgallery/react'
import Video from '@lightgallery/react/plugins/video'
import Thumbnail from '@lightgallery/react/plugins/thumbnail'
import 'lightgallery/css/lightgallery.css'
import 'lightgallery/css/lg-video.css'
import 'lightgallery/css/lg-thumbnail.css'
import galleryConfig from './data/gallery.json'

type LightingCondition = 'blacklight' | 'sunlight' | 'lightStand'
type LightingFilter = 'all' | LightingCondition
type Piece = { id: number; title: string; year: string; medium: string; category: string; art: ReactNode; image?: string; images: string[]; sourceImages?: string[]; thumbnailImages?: string[]; openGraphImage?: string; youtubeUrl?: string; musicUrl?: string; description?: string; coverArt?: number; lightingImages?: Partial<Record<LightingCondition, string>>; sourceLightingImages?: Partial<Record<LightingCondition, string>>; thumbnailLightingImages?: Partial<Record<LightingCondition, string>>; galleryGroup: 'pyramids' | 'accessories'; priceUsd?: number | null; oneOfOne?: boolean }
type HeroGalleryImage = { src: string; originalSrc?: string; thumbnailSrc?: string; title?: string; alt?: string; paradiseUrl: string }
type GallerySectionItem = { id?: string; type: 'image' | 'video'; title: string; alt?: string; src?: string; originalSrc?: string; images?: string[]; sourceImages?: string[]; thumbnailImages?: string[]; openGraphImage?: string; youtubeUrl?: string; thumbnail?: string; sourceThumbnail?: string; thumbnailSrc?: string; musicUrl?: string; paradiseUrl: string }
type CartLine = { key: string; quantity: number }
type PlaysetSlot = { key: string | null; imageIndex: number }

const palettes = [
  { sky: '#e8c6a6', a: '#d6754b', b: '#a7442e', c: '#692f2b', ground: '#e9a665' },
  { sky: '#b4c7bd', a: '#f0d581', b: '#b9a56f', c: '#71796a', ground: '#d5d0ad' },
  { sky: '#c9b8ce', a: '#ef9e66', b: '#bd5d53', c: '#704453', ground: '#e6b998' },
  { sky: '#9eb1b5', a: '#d9d1b9', b: '#8d9d99', c: '#4d6669', ground: '#bcc5b4' },
  { sky: '#d8b5a4', a: '#6e8f8c', b: '#416c6c', c: '#304e57', ground: '#c5a48b' },
  { sky: '#c0b8ab', a: '#c8a351', b: '#a87b39', c: '#66583e', ground: '#bcb39b' },
]

function PyramidArt({ index }: { index: number }) {
  const p = palettes[index % palettes.length]
  return <svg className="art-svg" width="520" height="390" viewBox="0 0 520 390" role="img" aria-label="Geometric pyramid artwork">
    <rect width="520" height="390" fill={p.sky} />
    <circle cx={index % 2 ? 397 : 104} cy="91" r="34" fill="#f5e8ce" opacity=".9" />
    <path d="M0 275 Q122 241 224 268 T520 260 V390 H0Z" fill={p.ground} />
    <path d="M45 306 Q130 275 201 297 T353 294 T520 297 V390 H45Z" fill={p.c} opacity=".18" />
    <path d="M144 305 260 107 376 305Z" fill={p.a} />
    <path d="M260 107 376 305 260 305Z" fill={p.b} />
    <path d="M260 107 260 305 144 305Z" fill={p.a} />
    <path d="M260 163 260 305 179 305Z" fill="#f4d5a2" opacity=".28" />
    <path d="M260 107 260 305 376 305Z" fill="#271f25" opacity=".12" />
    {index % 3 === 1 && <path d="M116 320 Q263 284 405 320" fill="none" stroke="#fff0d0" strokeWidth="2" opacity=".65" />}
    {index % 3 === 2 && <><path d="M0 333h520M0 352h520M0 371h520" stroke="#fff1d2" opacity=".18" /><path d="M88 0v390M130 0v390M390 0v390" stroke="#fff1d2" opacity=".16" /></>}
    <path d="M22 344 Q75 332 127 344M408 338 Q455 323 496 336" fill="none" stroke="#fff0d0" strokeWidth="2" opacity=".45" />
  </svg>
}

const initial: Piece[] = galleryConfig.pyramids.map(item => ({
  ...item,
  art: <PyramidArt index={item.coverArt ?? 0} />,
  galleryGroup: 'pyramids' as const,
}))
const accessories: Piece[] = galleryConfig.accessories.map(item => ({
  ...item,
  art: null,
  galleryGroup: 'accessories' as const,
}))
const allConfiguredPieces = [...initial, ...accessories]
const site = galleryConfig.site
const gallerySection = galleryConfig.gallerySection
const gallerySectionItems = (gallerySection?.items ?? []) as GallerySectionItem[]
const gallerySectionEntries = gallerySectionItems.flatMap((item, itemIndex) => {
  const imageSources = item.images?.length ? item.images : [item.src]
  const sources = item.type === 'video'
    ? [{ src: item.youtubeUrl, isVideo: true }]
    : [...imageSources.map(src => ({ src, isVideo: false })), ...(item.youtubeUrl ? [{ src: item.youtubeUrl, isVideo: true }] : [])]
  return sources.flatMap(({ src, isVideo }, slideIndex) => src ? [{ item, itemIndex, slideIndex, src, isVideo }] : [])
})

function defaultPlaysetSlots(): PlaysetSlot[] {
  const shuffled = [...initial]
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    ;[shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]]
  }
  return Array.from({ length: 9 }, (_, index) => ({ key: shuffled[index] ? cartKey(shuffled[index]) : null, imageIndex: 0 }))
}

function parsePlaysetSlots(raw: string | null, fallback = defaultPlaysetSlots()): PlaysetSlot[] {
  try {
    if (!raw) return fallback
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed) || parsed.length !== 9) return fallback
    const used = new Set<string>()
    return parsed.map((value): PlaysetSlot => {
      const key = typeof value?.key === 'string' && allConfiguredPieces.some(piece => cartKey(piece) === value.key) && !used.has(value.key) ? value.key : null
      if (key) used.add(key)
      const piece = key ? allConfiguredPieces.find(item => cartKey(item) === key) : undefined
      const imageFromUrl = typeof value?.image === 'string' ? piece?.sourceImages?.indexOf(value.image) ?? piece?.images.indexOf(value.image) ?? -1 : -1
      const imageIndex = imageFromUrl >= 0 ? imageFromUrl : Number.isInteger(value?.imageIndex) && value.imageIndex >= 0 && value.imageIndex < (piece?.images.length ?? 0) ? value.imageIndex : 0
      return { key, imageIndex }
    })
  } catch {
    return fallback
  }
}

function readPlaysetSlots(): PlaysetSlot[] {
  const currentParams = new URLSearchParams(window.location.search)
  if (currentParams.has('paradise')) return parsePlaysetSlots(currentParams.get('paradise'))
  return defaultPlaysetSlots()
}

function playsetUrlSlots(slots: PlaysetSlot[]) {
  return slots.map(slot => {
    const piece = slot.key ? allConfiguredPieces.find(item => cartKey(item) === slot.key) : undefined
    return { key: slot.key, image: piece?.sourceImages?.[slot.imageIndex] ?? piece?.images[slot.imageIndex] ?? null }
  })
}

const filters = ['All work', ...new Set(galleryConfig.pyramids.map(item => item.category))]
const lightingConditions: { value: LightingFilter; label: string }[] = [
  { value: 'all', label: 'All lighting' },
  { value: 'blacklight', label: 'Blacklight' },
  { value: 'sunlight', label: 'Sunlight' },
  { value: 'lightStand', label: 'Light stand' },
]
const accessoryFilters = ['All accessories', ...new Set(galleryConfig.accessories.map(item => item.category))]
const pageSize = 12
const accessoryPageSize = 12

function galleryPath(piece: Piece) {
  const slug = piece.title.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  const group = piece.galleryGroup === 'accessories' ? '/accessories' : ''
  return `/gallery${group}/${slug}-${piece.id}/`
}

function paradiseGalleryPath(item: GallerySectionItem, itemIndex: number) {
  const slug = item.id || `${item.title.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${itemIndex + 1}`
  return `/gallery/paradise/${encodeURIComponent(slug)}/`
}

function paradiseGalleryIndexFromPath(pathname: string) {
  const normalizedPath = `${pathname.replace(/\/+$/, '')}/`
  return gallerySectionItems.findIndex((item, itemIndex) => paradiseGalleryPath(item, itemIndex) === normalizedPath)
}

function cartKey(piece: Piece) {
  return `${piece.galleryGroup}:${piece.id}`
}

function pieceImageAt(piece: Piece, index: number) {
  return piece.images[index]
}

function pieceThumbnailAt(piece: Piece, index: number) {
  return piece.thumbnailImages?.[index] ?? pieceImageAt(piece, index)
}

type GalleryLikeState = { count: number; liked: boolean }

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, '')
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY

function getLikeVisitorId() {
  const storageKey = 'peak-forms-like-visitor'
  const existing = localStorage.getItem(storageKey)
  if (existing) return existing
  const visitorId = crypto.randomUUID()
  localStorage.setItem(storageKey, visitorId)
  return visitorId
}

async function callLikesRpc<T>(functionName: string, body: Record<string, unknown>): Promise<T> {
  if (!supabaseUrl || !supabaseKey) throw new Error('Gallery likes are not configured')
  const headers = new Headers({ apikey: supabaseKey, 'Content-Type': 'application/json' })
  if (!supabaseKey.startsWith('sb_publishable_')) headers.set('Authorization', `Bearer ${supabaseKey}`)
  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/${functionName}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })
  if (!response.ok) throw new Error(`Gallery likes request failed (${response.status}): ${await response.text()}`)
  return response.json() as Promise<T>
}

function readSavedCart(): CartLine[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem('peak-forms-cart') ?? '[]')
    if (!Array.isArray(value)) return []
    return value.filter((line): line is CartLine => typeof line?.key === 'string' && Number.isInteger(line?.quantity) && line.quantity > 0).map(line => {
      const piece = allConfiguredPieces.find(item => cartKey(item) === line.key)
      return piece?.oneOfOne !== false ? { ...line, quantity: 1 } : line
    })
  } catch {
    return []
  }
}

function formatPrice(value: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value)
}

function pieceFromPath(pathname: string) {
  const normalizedPath = `${pathname.replace(/\/+$/, '')}/`
  return allConfiguredPieces.find(piece => galleryPath(piece) === normalizedPath) ?? null
}

function GalleryCard({ piece, index, copiedId, cartQuantity, onOpen, onShare, onAdd, thumbnailImage }: { piece: Piece; index: number; copiedId: number | null; cartQuantity: number; onOpen: (piece: Piece) => void; onShare: (piece: Piece) => void; onAdd: (piece: Piece) => void; thumbnailImage?: string }) {
  const oneOfOne = piece.oneOfOne ?? true
  return <article className="piece">
    <div className="piece-visual"><button className="piece-image piece-trigger" onClick={() => onOpen(piece)} aria-label={`Open ${piece.title} gallery with four images and one video`}>{piece.images[0] ? <img src={thumbnailImage ?? pieceThumbnailAt(piece, 0)} alt={piece.title} /> : piece.art}<span className="piece-open"><ArrowUpRight size={17} /></span><span className="piece-number">{String(index + 1).padStart(2, '0')}</span><span className="piece-media-count">4 IMAGES <i /> <Play size={10} fill="currentColor" /> VIDEO</span></button>{!piece.image && <button className="piece-share" onClick={() => onShare(piece)} aria-label={`Share ${piece.title} gallery`} title="Share this gallery">{copiedId === piece.id ? <Check size={15} /> : <Share2 size={15} />}</button>}</div>
    <div className="piece-meta"><div><h3>{piece.title}</h3><p>{piece.medium}</p></div><div className="piece-side"><span className="piece-year">{piece.year}</span><span className="piece-price">{piece.priceUsd == null ? 'Price pending' : formatPrice(piece.priceUsd)}</span></div></div>
    {!piece.image && <button className="purchase-add" onClick={() => onAdd(piece)} disabled={oneOfOne && cartQuantity > 0}>{oneOfOne && cartQuantity > 0 ? 'One of a kind · in cart' : cartQuantity > 0 ? `Add another · ${cartQuantity} in cart` : 'Add to cart'}{!(oneOfOne && cartQuantity > 0) && <Plus size={13} />}</button>}
  </article>
}

function GalleryPagination({ page, total, pageSize, onChange, label }: { page: number; total: number; pageSize: number; onChange: (page: number) => void; label: string }) {
  const pages = Math.ceil(total / pageSize)
  if (total === 0) return null
  const firstItem = (page - 1) * pageSize + 1
  const lastItem = Math.min(page * pageSize, total)
  return <div className="gallery-pagination">
    <span className="gallery-pagination-summary">Showing {firstItem}–{lastItem} of {total} galleries</span>
    {pages > 1 && <nav aria-label={`${label} pages`} className="pagination-controls">
      <button onClick={() => onChange(page - 1)} disabled={page === 1}>Previous</button>
      {Array.from({ length: pages }, (_, index) => index + 1).map(number => <button key={number} onClick={() => onChange(number)} aria-current={page === number ? 'page' : undefined} aria-label={`Page ${number}`}>{number}</button>)}
      <button onClick={() => onChange(page + 1)} disabled={page === pages}>Next</button>
    </nav>}
  </div>
}

function setMeta(attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`)
  if (!element) {
    element = document.createElement('meta')
    element.setAttribute(attribute, key)
    document.head.appendChild(element)
  }
  element.content = content
}

export default function App() {
  const pieces = initial
  const [playsetSlots, setPlaysetSlots] = useState<PlaysetSlot[]>(readPlaysetSlots)
  const [playsetTrayPage, setPlaysetTrayPage] = useState(1)
  const [playsetTrayColumns, setPlaysetTrayColumns] = useState(4)
  const [playsetTrayType, setPlaysetTrayType] = useState<'pyramids' | 'accessories'>('pyramids')
  const playsetTrayItemsRef = useRef<HTMLDivElement>(null)
  const [draggedPyramid, setDraggedPyramid] = useState<string | null>(null)
  const [draggedFromSlot, setDraggedFromSlot] = useState<number | null>(null)
  const [paradiseLinkCopied, setParadiseLinkCopied] = useState(false)
  const [showPlaysetControls, setShowPlaysetControls] = useState(false)
  const [heroGalleryOpen, setHeroGalleryOpen] = useState(false)
  const initialParadiseGalleryIndex = paradiseGalleryIndexFromPath(window.location.pathname)
  const [gallerySectionOpen, setGallerySectionOpen] = useState(initialParadiseGalleryIndex >= 0)
  const [gallerySectionItemIndex, setGallerySectionItemIndex] = useState(initialParadiseGalleryIndex >= 0 ? initialParadiseGalleryIndex : 0)
  const [viewerIndex, setViewerIndex] = useState(0)
  const [paradiseGalleryOpen, setParadiseGalleryOpen] = useState(false)
  const [filter, setFilter] = useState('All work')
  const [lightingFilter, setLightingFilter] = useState<LightingFilter>('all')
  const [accessoryFilter, setAccessoryFilter] = useState('All accessories')
  const [pyramidPage, setPyramidPage] = useState(1)
  const [accessoryPage, setAccessoryPage] = useState(1)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Piece | null>(() => pieceFromPath(window.location.pathname))
  const [heroSlide, setHeroSlide] = useState(0)
  const [copiedId, setCopiedId] = useState<number | null>(null)
  const [copiedParadiseGalleryId, setCopiedParadiseGalleryId] = useState<string | null>(null)
  const [likeVisitorId] = useState(() => supabaseUrl && supabaseKey ? getLikeVisitorId() : '')
  const [galleryLikeStates, setGalleryLikeStates] = useState<Record<string, GalleryLikeState>>({})
  const [likesLoaded, setLikesLoaded] = useState(false)
  const [likesLoadFailed, setLikesLoadFailed] = useState(false)
  const [likePendingKeys, setLikePendingKeys] = useState<Set<string>>(() => new Set())
  const [cart, setCart] = useState<CartLine[]>(readSavedCart)
  const [cartOpen, setCartOpen] = useState(false)
  const [paradiseCartPromptOpen, setParadiseCartPromptOpen] = useState(false)
  const returnPath = useRef('/')
  const visible = useMemo(() => pieces.filter(p => (filter === 'All work' || p.category === filter) && `${p.title} ${p.medium}`.toLowerCase().includes(query.toLowerCase()) && (lightingFilter === 'all' || Boolean(p.lightingImages?.[lightingFilter]))), [pieces, filter, lightingFilter, query])
  const playsetTrayItems = (playsetTrayType === 'pyramids' ? pieces : accessories).slice().reverse()
  const playsetPieces = useMemo(() => playsetTrayItems.filter(piece => !piece.image && !playsetSlots.some(slot => slot.key === cartKey(piece))), [playsetTrayItems, playsetSlots])
  const playsetTrayPageSize = playsetTrayColumns * 5
  const playsetTrayPageCount = Math.max(1, Math.ceil(playsetPieces.length / playsetTrayPageSize))
  const currentPlaysetTrayPage = Math.min(playsetTrayPage, playsetTrayPageCount)
  const paginatedPlaysetPieces = playsetPieces.slice((currentPlaysetTrayPage - 1) * playsetTrayPageSize, currentPlaysetTrayPage * playsetTrayPageSize)
  const placedPlaysetCount = playsetSlots.filter(slot => slot.key).length
  const visibleAccessories = useMemo(() => accessories.filter(item => accessoryFilter === 'All accessories' || item.category === accessoryFilter).slice().reverse(), [accessoryFilter])
  const paginatedPieces = visible.slice((pyramidPage - 1) * pageSize, pyramidPage * pageSize)
  const paginatedAccessories = visibleAccessories.slice((accessoryPage - 1) * accessoryPageSize, accessoryPage * accessoryPageSize)
  const cartItems = useMemo(() => cart.flatMap(line => {
    const piece = allConfiguredPieces.find(item => cartKey(item) === line.key)
    return piece ? [{ ...line, piece }] : []
  }), [cart])
  const cartCount = cart.reduce((count, item) => count + item.quantity, 0)
  const cartTotal = cartItems.every(item => item.piece.priceUsd != null)
    ? cartItems.reduce((total, item) => total + (item.piece.priceUsd ?? 0) * item.quantity, 0)
    : null
  const featuredPiece = initial[0]
  useEffect(() => {
    const tray = playsetTrayItemsRef.current
    if (!tray) return
    const updateColumns = () => {
      const columns = window.matchMedia('(max-width: 650px)').matches
        ? 4
        : Math.max(4, Math.floor((tray.clientWidth + 12) / 88))
      setPlaysetTrayColumns(columns)
    }
    updateColumns()
    const observer = new ResizeObserver(updateColumns)
    observer.observe(tray)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    if (window.location.pathname.startsWith('/gallery/')) return
    const hasParadiseConfig = new URLSearchParams(window.location.search).has('paradise')
    const timer = window.setTimeout(() => {
      if (hasParadiseConfig) document.querySelector('.pyramid-playset')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      else if (!window.location.hash) window.scrollTo(0, 0)
    }, 100)
    return () => window.clearTimeout(timer)
  }, [])
  const heroImageEntries: HeroGalleryImage[] = galleryConfig.heroGallery?.images?.length
    ? galleryConfig.heroGallery.images as HeroGalleryImage[]
    : (featuredPiece?.images ?? []).map((src, index) => ({ src, thumbnailSrc: featuredPiece?.thumbnailImages?.[index], paradiseUrl: '' }))
  const heroImages = heroImageEntries.map(image => image.src)
  function musicLink(url?: string) {
    return url ? <a className="gallery-caption-link" href={url} target="_blank" rel="noreferrer" onClick={event => event.stopPropagation()}><Music2 size={13} /> Listen to the music <ArrowUpRight size={12} /></a> : null
  }
  function galleryAction(piece: Piece) {
    if (piece.image) return null
    const quantity = cart.find(item => item.key === cartKey(piece))?.quantity ?? 0
    return <button onClick={event => { event.preventDefault(); event.stopPropagation(); addToCart(piece, false) }} disabled={quantity > 0 && (piece.oneOfOne ?? true)}>{quantity > 0 && (piece.oneOfOne ?? true) ? 'One of a kind · in cart' : 'Add to cart'}{!(quantity > 0 && (piece.oneOfOne ?? true)) && <Plus size={13} />}</button>
  }
  const heroImageSlides = heroImageEntries.map((image, index) => ({ src: image.src, thumb: image.thumbnailSrc ?? image.src, alt: image.alt ?? image.title ?? `${featuredPiece?.title ?? 'Pyramid'} — hero image ${index + 1}`, caption: <div className="gallery-caption"><span>{image.title ?? `Hero image · ${index + 1} of ${heroImageEntries.length}`}</span><div className="gallery-caption-actions">{image.paradiseUrl && <button onClick={event => { event.preventDefault(); event.stopPropagation(); loadParadiseLayout(image.paradiseUrl) }}><ArrowDown size={13} /> Load paradise</button>}<button onClick={event => { event.preventDefault(); event.stopPropagation(); browseMoreGalleries() }}><ArrowRight size={13} /> View more galleries</button></div></div> }))
  const heroVideoSlides = (galleryConfig.heroGallery?.videos ?? []).map(video => ({ src: video.youtubeUrl, thumb: video.thumbnail ?? heroImages[0], alt: `${video.title} — video`, caption: <div className="gallery-caption"><span>{video.title}</span><div className="gallery-caption-actions">{musicLink(video.musicUrl)}{video.paradiseUrl && <button onClick={event => { event.preventDefault(); event.stopPropagation(); loadParadiseLayout(video.paradiseUrl) }}><ArrowDown size={13} /> Load paradise</button>}<button onClick={event => { event.preventDefault(); event.stopPropagation(); browseMoreGalleries() }}><ArrowRight size={13} /> View more galleries</button></div></div> }))
  const gallerySectionSlides = gallerySectionEntries.filter(({ itemIndex }) => itemIndex === gallerySectionItemIndex).map(({ item, itemIndex, slideIndex, src, isVideo }) => ({
    src: isVideo ? item.youtubeUrl ?? src : src,
    thumb: isVideo ? item.thumbnail ?? item.thumbnailImages?.[0] ?? item.images?.[0] ?? heroImages[0] : item.thumbnailImages?.[slideIndex] ?? item.thumbnail ?? item.images?.[0] ?? item.src,
    alt: item.alt ?? (isVideo ? `${item.title} — video` : `${item.title}${item.images?.length ? ` — view ${slideIndex + 1}` : ''}`),
    caption: <div className="gallery-caption"><span>{item.title}{isVideo ? ' · Video' : item.images && item.images.length > 1 ? ` · ${slideIndex + 1} of ${item.images.length}` : ''}</span><div className="gallery-caption-actions">
      {isVideo && musicLink(item.musicUrl)}
      {item.paradiseUrl && <button onClick={event => { event.preventDefault(); event.stopPropagation(); loadParadiseLayout(item.paradiseUrl) }}><ArrowDown size={13} /> Load paradise</button>}
      <button type="button" className="gallery-share-button" aria-label={`Copy URL for ${item.title}`} title={copiedParadiseGalleryId === (item.id ?? String(itemIndex)) ? 'URL copied' : 'Copy URL'} onClick={event => { event.preventDefault(); event.stopPropagation(); void copyParadiseGalleryUrl(item, itemIndex) }}>{copiedParadiseGalleryId === (item.id ?? String(itemIndex)) ? <Check size={14} /> : <Copy size={14} />}<span>{copiedParadiseGalleryId === (item.id ?? String(itemIndex)) ? 'Copied' : 'Copy URL'}</span></button>
    </div></div>,
  }))
  const gallerySlides = useMemo(() => {
    if (selected) return [
      ...selected.images.map((_, index) => ({ src: pieceImageAt(selected, index), thumb: pieceThumbnailAt(selected, index), alt: `${selected.title} — view ${index + 1}`, caption: <div className="gallery-caption"><div className="gallery-caption-info"><span>{selected.title} · View {index + 1} of {selected.images.length}</span>{selected.description && <p>{selected.description}</p>}</div><div className="gallery-caption-actions">{galleryAction(selected)}{galleryLikeAction(selected)}{galleryShareActions(selected)}</div></div> })),
      ...(selected.youtubeUrl ? [{ src: selected.youtubeUrl, thumb: pieceThumbnailAt(selected, 0), alt: `${selected.title} — video`, caption: <div className="gallery-caption"><div className="gallery-caption-info"><span>{selected.title} · Studio video</span>{selected.description && <p>{selected.description}</p>}</div><div className="gallery-caption-actions">{musicLink(selected.musicUrl)}{galleryAction(selected)}{galleryLikeAction(selected)}{galleryShareActions(selected)}</div></div> }] : []),
    ]
    if (gallerySectionOpen) return gallerySectionSlides
    if (heroGalleryOpen) return [...heroImageSlides, ...heroVideoSlides]
    if (paradiseGalleryOpen) return playsetSlots.flatMap((slot, index) => {
      const piece = allConfiguredPieces.find(item => cartKey(item) === slot.key)
      const src = piece ? pieceImageAt(piece, slot.imageIndex) : undefined
      const thumb = piece ? pieceThumbnailAt(piece, slot.imageIndex) : undefined
      return piece && src ? [{ src, thumb, alt: `${piece.title} — paradise placeholder ${index + 1}`, caption: <div className="gallery-caption"><span>{piece.title} · Placeholder {index + 1}</span>{galleryAction(piece)}</div> }] : []
    })
    return []
  }, [selected, cart, gallerySectionOpen, gallerySectionSlides, heroGalleryOpen, paradiseGalleryOpen, heroImageSlides, heroVideoSlides, playsetSlots, pieces, copiedId, copiedParadiseGalleryId, galleryLikeStates, likesLoaded, likesLoadFailed, likePendingKeys])

  useEffect(() => {
    if (selected || heroImages.length < 2) return
    const timer = window.setInterval(() => setHeroSlide(index => (index + 1) % heroImages.length), 6000)
    return () => window.clearInterval(timer)
  }, [heroImages.length, selected])

  useEffect(() => {
    const handlePopState = () => {
      const paradiseIndex = paradiseGalleryIndexFromPath(window.location.pathname)
      setSelected(pieceFromPath(window.location.pathname))
      setGallerySectionItemIndex(paradiseIndex >= 0 ? paradiseIndex : 0)
      setViewerIndex(0)
      setHeroGalleryOpen(false)
      setGallerySectionOpen(paradiseIndex >= 0)
      setParadiseGalleryOpen(false)
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  useEffect(() => {
    localStorage.setItem('peak-forms-cart', JSON.stringify(cart))
  }, [cart])

  useEffect(() => {
    if (!supabaseUrl || !supabaseKey) {
      setLikesLoaded(true)
      return
    }
    let active = true
    void callLikesRpc<Array<{ gallery_key: string; like_count: number; liked: boolean }>>('get_gallery_like_states', { p_visitor_id: likeVisitorId })
      .then(rows => {
        if (active) setGalleryLikeStates(Object.fromEntries(rows.map(row => [row.gallery_key, { count: Number(row.like_count), liked: row.liked }])))
      })
      .catch(error => {
        console.error('Could not load gallery likes', error)
        if (active) setLikesLoadFailed(true)
      })
      .finally(() => { if (active) setLikesLoaded(true) })
    return () => { active = false }
  }, [likeVisitorId])

  useEffect(() => setPyramidPage(1), [filter, lightingFilter, query])
  useEffect(() => setAccessoryPage(1), [accessoryFilter])
  useEffect(() => {
    const url = new URL(window.location.href)
    if (!url.searchParams.has('paradise')) return
    url.searchParams.set('paradise', JSON.stringify(playsetUrlSlots(playsetSlots)))
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
  }, [playsetSlots])

  useEffect(() => {
    const paradiseEntry = gallerySectionOpen ? gallerySectionEntries.find(({ itemIndex, slideIndex }) => itemIndex === gallerySectionItemIndex && slideIndex === viewerIndex) : undefined
    const paradiseItem = paradiseEntry?.item
    const title = selected ? `${selected.title} — ${site.brand}` : paradiseItem ? `${paradiseItem.title} — ${site.brand}` : `${site.brand} ${site.brandSuffix} — Pyramid Art`
    const description = selected ? `${selected.title} (${selected.year}) · ${selected.medium}. View this gallery.` : paradiseItem ? `${paradiseItem.title} — a multi-item Pyramid Paradise gallery.` : site.heroIntro
    const image = selected?.openGraphImage ?? selected?.images.find(src => !/\.svg(?:[?#].*)?$/i.test(src)) ?? (paradiseItem ? paradiseItem.openGraphImage ?? (paradiseItem.type === 'video' ? paradiseItem.thumbnail : paradiseItem.thumbnail ?? paradiseItem.images?.[0] ?? paradiseItem.src) : undefined) ?? site.openGraphImage ?? initial[0]?.images.find(src => !/\.svg(?:[?#].*)?$/i.test(src)) ?? ''
    const pageUrl = new URL(selected ? galleryPath(selected) : paradiseEntry ? paradiseGalleryPath(paradiseEntry.item, paradiseEntry.itemIndex) : '/', window.location.origin).href
    const imageUrl = image ? new URL(image, window.location.origin).href : ''
    const imageType = ({ '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.webp': 'image/webp' } as Record<string, string>)[image ? image.slice(image.lastIndexOf('.')).toLowerCase() : '']
    document.title = title
    setMeta('name', 'description', description)
    setMeta('property', 'og:title', title)
    setMeta('property', 'og:description', description)
    setMeta('property', 'og:type', 'website')
    setMeta('property', 'og:url', pageUrl)
    setMeta('property', 'og:site_name', site.brand)
    setMeta('property', 'og:image', imageUrl)
    setMeta('property', 'og:image:secure_url', imageUrl)
    if (imageType) setMeta('property', 'og:image:type', imageType)
    setMeta('property', 'og:image:alt', selected ? `${selected.title} — featured artwork` : paradiseItem ? `${paradiseItem.title} — paradise gallery preview` : `${site.brand} logo`)
    setMeta('name', 'twitter:card', 'summary_large_image')
    setMeta('name', 'twitter:title', title)
    setMeta('name', 'twitter:description', description)
    setMeta('name', 'twitter:image', imageUrl)
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.rel = 'canonical'
      document.head.appendChild(canonical)
    }
    canonical.href = pageUrl
  }, [selected, gallerySectionOpen, gallerySectionItemIndex, viewerIndex])

  function openGallery(piece: Piece) {
    setHeroGalleryOpen(false)
    setGallerySectionOpen(false)
    setViewerIndex(0)
    if (!window.location.pathname.startsWith('/gallery/')) returnPath.current = `${window.location.pathname}${window.location.search}${window.location.hash}`
    window.history.pushState({ gallery: true }, '', galleryPath(piece))
    setSelected(piece)
  }

  function closeGallery() {
    setSelected(null)
    setHeroGalleryOpen(false)
    setGallerySectionOpen(false)
    setParadiseGalleryOpen(false)
    setViewerIndex(0)
    if (window.location.pathname.startsWith('/gallery/')) window.history.replaceState({}, '', returnPath.current || '/')
  }

  function browseMoreGalleries() {
    closeGallery()
    window.setTimeout(() => document.getElementById('gallery-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  function loadParadiseLayout(configuredPath: string) {
    const configuredUrl = new URL(configuredPath, window.location.origin)
    const nextSlots = parsePlaysetSlots(configuredUrl.searchParams.get('paradise'))
    closeGallery()
    setPlaysetSlots(nextSlots)
    window.history.pushState({}, '', `${configuredUrl.pathname}${configuredUrl.search}${configuredUrl.hash}`)
    window.setTimeout(() => document.getElementById('playset-title')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  async function shareGallery(piece: Piece) {
    const url = new URL(galleryPath(piece), window.location.origin).href
    if (navigator.share) {
      try {
        await navigator.share({ title: `${piece.title} — ${site.brand}`, text: `View ${piece.title}`, url })
        return
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      setCopiedId(piece.id)
      window.setTimeout(() => setCopiedId(current => current === piece.id ? null : current), 1800)
    } catch {
      window.prompt('Copy this gallery link', url)
    }
  }

  async function copyGalleryLink(piece: Piece) {
    const url = new URL(galleryPath(piece), window.location.origin).href
    try {
      await navigator.clipboard.writeText(url)
      setCopiedId(piece.id)
      window.setTimeout(() => setCopiedId(current => current === piece.id ? null : current), 1800)
    } catch {
      window.prompt('Copy this gallery link', url)
    }
  }

  async function copyParadiseGalleryUrl(item: GallerySectionItem, itemIndex: number) {
    const url = new URL(paradiseGalleryPath(item, itemIndex), window.location.origin).href
    const copiedKey = item.id ?? String(itemIndex)
    try {
      await navigator.clipboard.writeText(url)
      setCopiedParadiseGalleryId(copiedKey)
      window.setTimeout(() => setCopiedParadiseGalleryId(current => current === copiedKey ? null : current), 1800)
    } catch {
      window.prompt('Copy this paradise gallery URL', url)
    }
  }

  function openParadiseGalleryItem(itemIndex: number) {
    const item = gallerySectionItems[itemIndex]
    if (!item) return
    if (!window.location.pathname.startsWith('/gallery/')) returnPath.current = `${window.location.pathname}${window.location.search}${window.location.hash}`
    setSelected(null)
    setHeroGalleryOpen(false)
    setParadiseGalleryOpen(false)
    setGallerySectionItemIndex(itemIndex)
    setViewerIndex(0)
    window.history.pushState({ paradiseGallery: true }, '', paradiseGalleryPath(item, itemIndex))
    setGallerySectionOpen(true)
  }

  function updateViewerIndex(index: number) {
    setViewerIndex(index)
    if (!gallerySectionOpen) return
    const entry = gallerySectionEntries.find(({ itemIndex, slideIndex }) => itemIndex === gallerySectionItemIndex && slideIndex === index)
    if (!entry) return
    window.history.replaceState(window.history.state, '', paradiseGalleryPath(entry.item, entry.itemIndex))
  }

  function galleryShareActions(piece: Piece) {
    if (piece.image) return null
    return <>
      <button type="button" className="gallery-share-button" aria-label={`Share ${piece.title} gallery`} title="Share gallery" onClick={event => { event.preventDefault(); event.stopPropagation(); void shareGallery(piece) }}><Share2 size={14} /><span>Share</span></button>
      <button type="button" className="gallery-share-button" aria-label={`Copy link to ${piece.title} gallery`} title={copiedId === piece.id ? 'Link copied' : 'Copy gallery link'} onClick={event => { event.preventDefault(); event.stopPropagation(); void copyGalleryLink(piece) }}>{copiedId === piece.id ? <Check size={14} /> : <Copy size={14} />}<span>{copiedId === piece.id ? 'Copied' : 'Copy link'}</span></button>
    </>
  }

  function galleryLikeAction(piece: Piece) {
    const key = cartKey(piece)
    const state = galleryLikeStates[key] ?? { count: 0, liked: false }
    const configured = Boolean(supabaseUrl && supabaseKey)
    const disabled = !configured || !likesLoaded || likesLoadFailed || likePendingKeys.has(key)
    const label = !configured ? 'Likes need setup' : likesLoadFailed ? 'Likes unavailable' : !likesLoaded ? 'Loading likes' : `${state.liked ? 'Liked' : 'Like'} · ${state.count}`
    return <button type="button" className={`gallery-share-button gallery-like-button${state.liked ? ' is-liked' : ''}`} aria-label={`${state.liked ? 'Unlike' : 'Like'} ${piece.title} gallery, ${state.count} likes`} aria-pressed={state.liked} title={label} disabled={disabled} onClick={event => {
      event.preventDefault()
      event.stopPropagation()
      if (disabled) return
      setLikePendingKeys(current => new Set(current).add(key))
      void callLikesRpc<Array<{ like_count: number; liked: boolean }>>('toggle_gallery_like', { p_gallery_key: key, p_visitor_id: likeVisitorId })
        .then(rows => {
          const result = rows[0]
          if (result) setGalleryLikeStates(current => ({ ...current, [key]: { count: Number(result.like_count), liked: result.liked } }))
        })
        .catch(error => console.error('Could not save gallery like', error))
        .finally(() => setLikePendingKeys(current => { const next = new Set(current); next.delete(key); return next }))
    }}><Heart size={14} fill={state.liked ? 'currentColor' : 'none'} /><span>{label}</span></button>
  }

  function addToCart(piece: Piece, openDrawer = true) {
    const key = cartKey(piece)
    setCart(current => {
      const existing = current.find(item => item.key === key)
      if (existing && (piece.oneOfOne ?? true)) return current
      return existing
        ? current.map(item => item.key === key ? { ...item, quantity: item.quantity + 1 } : item)
        : [...current, { key, quantity: 1 }]
    })
    if (openDrawer) setCartOpen(true)
  }

  function updateCartQuantity(key: string, quantity: number) {
    setCart(current => quantity < 1
      ? current.filter(item => item.key !== key)
      : current.map(item => item.key === key ? { ...item, quantity } : item))
  }

  function scrollToPlayset() {
    window.setTimeout(() => document.querySelector('.pyramid-playset')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  function placePlaysetPyramid(targetIndex: number) {
    if (!draggedPyramid) return
    setPlaysetSlots(current => {
      const next = [...current]
      if (draggedFromSlot !== null) {
        const movingSlot = next[draggedFromSlot]
        next[draggedFromSlot] = next[targetIndex]
        next[targetIndex] = movingSlot
      } else {
        next[targetIndex] = { key: draggedPyramid, imageIndex: 0 }
      }
      return next
    })
    setDraggedPyramid(null)
    setDraggedFromSlot(null)
    scrollToPlayset()
  }

  function returnPlaysetPyramidToTray() {
    if (draggedFromSlot !== null) setPlaysetSlots(current => current.map((slot, index) => index === draggedFromSlot ? { key: null, imageIndex: 0 } : slot))
    setDraggedPyramid(null)
    setDraggedFromSlot(null)
  }

  async function copyParadiseUrl() {
    const url = new URL(window.location.href)
    url.searchParams.set('paradise', JSON.stringify(playsetUrlSlots(playsetSlots)))
    try {
      await navigator.clipboard.writeText(url.href)
      setParadiseLinkCopied(true)
      window.setTimeout(() => setParadiseLinkCopied(false), 1800)
    } catch {
      window.prompt('Copy your pyramid paradise link', url.href)
    }
  }

  function selectPlaysetImage(slotIndex: number, imageIndex: number) {
    setPlaysetSlots(current => current.map((slot, index) => index === slotIndex ? { ...slot, imageIndex } : slot))
  }

  function addPyramidToFirstOpenSlot(piece: Piece) {
    const targetIndex = playsetSlots.findIndex(slot => slot.key === null)
    if (targetIndex < 0) return
    setPlaysetSlots(current => current.map((slot, index) => index === targetIndex ? { key: cartKey(piece), imageIndex: 0 } : slot))
    scrollToPlayset()
  }

  function movePlaysetPyramid(fromIndex: number, toIndex: number) {
    if (fromIndex === toIndex) return
    setPlaysetSlots(current => {
      const next = [...current]
      ;[next[fromIndex], next[toIndex]] = [next[toIndex], next[fromIndex]]
      return next
    })
  }

  function removePlaysetPyramid(slotIndex: number) {
    setPlaysetSlots(current => current.map((slot, index) => index === slotIndex ? { key: null, imageIndex: 0 } : slot))
  }

  function openParadiseGallery() {
    setSelected(null)
    setHeroGalleryOpen(false)
    setGallerySectionOpen(false)
    setViewerIndex(0)
    setParadiseGalleryOpen(true)
  }

  function addParadiseToCart(replaceCart: boolean) {
    const items = playsetSlots.flatMap(slot => {
      const piece = slot.key ? allConfiguredPieces.find(item => cartKey(item) === slot.key) : undefined
      return piece ? [piece] : []
    })
    setCart(current => {
      const next = replaceCart ? [] : [...current]
      for (const piece of items) {
        const key = cartKey(piece)
        if (!next.some(line => line.key === key)) next.push({ key, quantity: 1 })
      }
      return next
    })
    setParadiseCartPromptOpen(false)
    setCartOpen(true)
  }

  return <main>
    <header className="topbar">
      <a className="brand" href="#top"><span className="brand-mark"><i /><i /><i /></span><span>{site.brand}<span className="brand-light"> {site.brandSuffix}</span></span></a>
      <nav><a href="#gallery-section">Gallery</a><a href="#collection">Pyramids</a><a href="#accessories">Accessories</a><a href="#about">About</a></nav>
      <button className="cart-button" onClick={() => setCartOpen(true)} aria-label={`Open shopping cart with ${cartCount} items`}><ShoppingBag size={17} /> <span>Cart</span>{cartCount > 0 && <b>{cartCount}</b>}</button>
    </header>

    <section className="hero hero-carousel" id="top" aria-label={`${featuredPiece?.title ?? 'Pyramid'} image slideshow`}>
      <div className="hero-slides" aria-live="off">{heroImages.map((image, index) => <img key={`${image}-${index}`} className={heroSlide === index ? 'hero-slide active' : 'hero-slide'} src={image} alt={`${featuredPiece?.title ?? 'Pyramid'} — gallery image ${index + 1}`} />)}</div>
      <div className="hero-shade" />
      <div className="hero-content"><div className="eyebrow"><span className="eyebrow-line" /> {site.heroEyebrow} <span>— {site.established}</span></div>
        <h1><span className="hero-title-first-line">{site.heroLineOne}<span className="hero-logo-slot">{site.logoImage ? <img src={site.logoImage} alt={`${site.brand} logo`} /> : <span className="hero-logo-placeholder" aria-label="Square logo image placeholder">△</span>}</span></span><br />in <em>{site.heroEmphasis}</em><br />{site.heroLineThree}</h1>
        <div className="hero-foot"><p>{featuredPiece?.title} · {featuredPiece?.year}<br />{site.heroIntro}</p><div className="hero-actions"><button className="hero-gallery-button" onClick={() => { setSelected(null); setViewerIndex(0); setGallerySectionOpen(false); setParadiseGalleryOpen(false); setHeroGalleryOpen(true) }}><Play size={13} fill="currentColor" /> Open pyramid gallery</button><a href="#paradise" className="discover">Explore all works <ArrowDown size={15} /></a></div></div>
      </div>
      <div className="hero-controls"><div className="hero-counter"><span>{String(heroSlide + 1).padStart(2, '0')}</span> / {String(heroImages.length).padStart(2, '0')}</div><div className="hero-dots" role="tablist" aria-label="Choose slideshow image">{heroImages.map((_, index) => <button key={index} role="tab" aria-label={`Show image ${index + 1}`} aria-selected={heroSlide === index} className={heroSlide === index ? 'hero-dot active' : 'hero-dot'} onClick={() => setHeroSlide(index)} />)}</div><div className="hero-arrows"><button aria-label="Previous image" onClick={() => setHeroSlide(index => (index - 1 + heroImages.length) % heroImages.length)}><ArrowLeft size={16} /></button><button aria-label="Next image" onClick={() => setHeroSlide(index => (index + 1) % heroImages.length)}><ArrowRight size={16} /></button></div></div>
      <span className="hero-vertical-note">01 / FEATURED PYRAMID</span>
    </section>

    <section className="pyramid-playset" id="paradise" aria-labelledby="playset-title">
      <div className="playset-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> A PLAYFUL ARRANGEMENT</div><h2 id="playset-title">Pyramid Paradise<span className="period">.</span></h2><p>Drag pyramids into a space and choose which configured image to display. Drop a placed pyramid on another space to swap them, or drag it back to the tray to remove it.</p></div><div className="playset-actions"><span className="playset-count">{String(placedPlaysetCount).padStart(2, '0')} <i>OF 09 PLACED</i></span><button className="playset-controls-toggle" type="button" aria-pressed={showPlaysetControls} onClick={() => setShowPlaysetControls(value => !value)}>{showPlaysetControls ? 'Hide controls' : 'Show controls'}</button><button className="playset-clear" onClick={() => setPlaysetSlots(Array.from({ length: 9 }, () => ({ key: null, imageIndex: 0 })))} disabled={placedPlaysetCount === 0}>Clear</button><button className="playset-share" onClick={copyParadiseUrl} disabled={placedPlaysetCount === 0}>{paradiseLinkCopied ? 'Link copied' : 'Copy URL'}</button><button className="playset-view-gallery" onClick={openParadiseGallery} disabled={placedPlaysetCount === 0}><Play size={13} fill="currentColor" /> View paradise gallery</button><button className="playset-add-cart" onClick={() => setParadiseCartPromptOpen(true)} disabled={placedPlaysetCount === 0}><ShoppingBag size={13} /> Add display to cart</button></div></div>
      {[0, 3].map((start, rowIndex) => {
        const count = rowIndex === 0 ? 3 : 6
        return <div key={start} className={`playset-grid ${rowIndex === 0 ? 'playset-grid-large' : 'playset-grid-small'}`} aria-label={rowIndex === 0 ? 'Three large pyramid display spaces' : 'Six small pyramid display spaces'}>
          {playsetSlots.slice(start, start + count).map((slot, offset) => {
            const index = start + offset
            const piece = allConfiguredPieces.find(item => cartKey(item) === slot.key)
            return <div key={`slot-${index}`} className={`playset-slot${piece ? ' is-filled' : ' is-empty'}`} onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); placePlaysetPyramid(index) }}>
              {piece ? <article className={`playset-tile${draggedPyramid === cartKey(piece) ? ' is-dragging' : ''}`} draggable onDragStart={event => { const pieceKey = cartKey(piece); setDraggedPyramid(pieceKey); setDraggedFromSlot(index); event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', pieceKey) }} onDragEnd={() => { setDraggedPyramid(null); setDraggedFromSlot(null) }}>
                <button className="playset-image" onClick={() => openGallery(piece)} aria-label={`Open ${piece.title} gallery`}><img src={pieceThumbnailAt(piece, slot.imageIndex)} alt={`${piece.title} image ${slot.imageIndex + 1}`} /><span className="playset-index">{String(index + 1).padStart(2, '0')}</span></button>
                <button type="button" className="playset-slot-quick-remove" aria-label={`Remove ${piece.title} from paradise`} title={`Remove ${piece.title} from paradise`} onPointerDown={event => event.stopPropagation()} onClick={event => { event.preventDefault(); event.stopPropagation(); removePlaysetPyramid(index) }}><Trash2 size={14} /></button>
                {showPlaysetControls && <><div className="playset-image-dots" role="radiogroup" aria-label={`Choose image for ${piece.title}`}>{piece.images.map((_, imageIndex) => <button key={imageIndex} type="button" role="radio" aria-checked={slot.imageIndex === imageIndex} aria-label={`Show image ${imageIndex + 1} of ${piece.title}`} title={`Image ${imageIndex + 1}`} className={slot.imageIndex === imageIndex ? 'playset-image-dot active' : 'playset-image-dot'} onClick={event => { event.stopPropagation(); selectPlaysetImage(index, imageIndex) }} />)}</div>
                  <div className="playset-slot-controls"><label><span className="visually-hidden">Move {piece.title} to another placeholder</span><select value="" onChange={event => { const target = Number(event.target.value); if (Number.isInteger(target)) movePlaysetPyramid(index, target) }} aria-label={`Move ${piece.title} to another placeholder`}><option value="" disabled>Move to…</option>{playsetSlots.map((_, targetIndex) => targetIndex !== index && <option key={targetIndex} value={targetIndex}>Placeholder {targetIndex + 1}</option>)}</select></label></div></>}
              </article> : <div className="playset-empty"><span>+</span><i>DROP HERE</i><small>{String(index + 1).padStart(2, '0')}</small></div>}
            </div>
          })}
        </div>
      })}
      <div className="playset-tray" onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); returnPlaysetPyramidToTray() }}>
        <div className="playset-tray-heading"><span>{playsetTrayType === 'pyramids' ? 'PYRAMID TRAY' : 'ACCESSORY TRAY'}</span><div className="playset-tray-options" role="tablist" aria-label="Choose unplaced item type"><button type="button" role="tab" aria-selected={playsetTrayType === 'pyramids'} className={playsetTrayType === 'pyramids' ? 'active' : ''} onClick={() => { setPlaysetTrayType('pyramids'); setPlaysetTrayPage(1) }}>Pyramids</button><button type="button" role="tab" aria-selected={playsetTrayType === 'accessories'} className={playsetTrayType === 'accessories' ? 'active' : ''} onClick={() => { setPlaysetTrayType('accessories'); setPlaysetTrayPage(1) }}>Accessories</button></div><i>{playsetPieces.length} AVAILABLE · DRAG OR TAP PLACE</i></div>
        <div className="playset-tray-items" ref={playsetTrayItemsRef} style={{ gridTemplateColumns: `repeat(${playsetTrayColumns}, minmax(0, 1fr))` }}>{paginatedPlaysetPieces.map((piece, index) => {
          const key = cartKey(piece)
          return <article key={key} className={`playset-tile${draggedPyramid === key ? ' is-dragging' : ''}`} draggable onDragStart={event => { setDraggedPyramid(key); setDraggedFromSlot(null); event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', key) }} onDragEnd={() => { setDraggedPyramid(null); setDraggedFromSlot(null) }} onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); event.stopPropagation(); returnPlaysetPyramidToTray() }}>
            <button className="playset-image" onClick={() => openGallery(piece)} aria-label={`Open ${piece.title} gallery`}><img src={pieceThumbnailAt(piece, 0)} alt={`${piece.title} thumbnail`} /><span className="playset-index">{String((currentPlaysetTrayPage - 1) * playsetTrayPageSize + index + 1).padStart(2, '0')}</span></button><span className="playset-title">{piece.title}</span><button type="button" className="playset-place-button" onClick={() => addPyramidToFirstOpenSlot(piece)} disabled={playsetSlots.every(slot => slot.key !== null)}><Plus size={12} /> Place</button>
          </article>
        })}</div>
        {playsetPieces.length > playsetTrayPageSize && <nav className="playset-tray-pagination" aria-label="Unplaced item pages"><button type="button" onClick={() => setPlaysetTrayPage(currentPlaysetTrayPage - 1)} disabled={currentPlaysetTrayPage === 1} aria-label="Previous unplaced items"><ArrowLeft size={14} /> Previous</button><span>PAGE {currentPlaysetTrayPage} / {playsetTrayPageCount}</span><button type="button" onClick={() => setPlaysetTrayPage(currentPlaysetTrayPage + 1)} disabled={currentPlaysetTrayPage === playsetTrayPageCount} aria-label="Next unplaced items">Next <ArrowRight size={14} /></button></nav>}
      </div>
    </section>

    <section className="gallery-section" id="gallery-section">
      <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> {gallerySection?.eyebrow ?? 'EXPLORE THE WORK'}</div><h2>{gallerySection?.title ?? 'Gallery'}<span className="period">.</span></h2></div><div className="collection-count">{String(gallerySectionItems.length).padStart(2, '0')} <span>MEDIA</span></div></div>
      {gallerySectionItems.length > 0 ? <div className="gallery-section-grid">{gallerySectionItems.map((item, index) => {
        const poster = item.type === 'image' ? item.thumbnailImages?.[0] ?? item.thumbnail ?? item.images?.[0] ?? item.src : item.thumbnail ?? heroImages[0]
        return <button type="button" key={item.id ?? `${item.type}-${item.title}-${index}`} className="gallery-section-card" onClick={() => openParadiseGalleryItem(index)}>
          {poster ? <img src={poster} alt={item.alt ?? item.title} /> : <span className="gallery-section-placeholder"><Play size={22} /></span>}
          {item.type === 'video' && <span className="gallery-section-media-type"><Play size={11} fill="currentColor" /> VIDEO</span>}
          <span className="gallery-section-card-title">{item.title}</span><ArrowUpRight className="gallery-section-card-open" size={16} />
        </button>
      })}</div> : <p className="gallery-section-empty">Add image or video entries to <code>gallerySection.items</code> in <code>gallery.json</code>.</p>}
    </section>

    <section className="shop-galleries" id="collection">
    <section className="collection pyramid-collection">
      <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> {site.collectionEyebrow}</div><h2>{site.collectionTitle}<span className="period">.</span></h2></div><div className="collection-count">{String(visible.length).padStart(2, '0')} <span>WORKS</span></div></div>
      <div className="toolbar"><div className="filters" role="tablist" aria-label="Filter artworks">{filters.map(item => <button key={item} role="tab" aria-selected={filter === item} className={filter === item ? 'filter active' : 'filter'} onClick={() => setFilter(item)}>{item}</button>)}</div><label className="search"><Search size={15} /><input placeholder="Find a work" value={query} onChange={e => setQuery(e.target.value)} aria-label="Search works" /><kbd>⌘ K</kbd></label></div>
      <div className="lighting-filter-row"><span>LIGHTING CONDITIONS</span><div className="filters" role="tablist" aria-label="Filter by lighting condition">{lightingConditions.map(condition => <button key={condition.value} type="button" role="tab" aria-selected={lightingFilter === condition.value} className={lightingFilter === condition.value ? 'filter active' : 'filter'} onClick={() => setLightingFilter(condition.value)}>{condition.label}</button>)}</div></div>
          <GalleryPagination page={pyramidPage} total={visible.length} pageSize={pageSize} onChange={setPyramidPage} label="Pyramid gallery" />
      <div className="art-grid">{paginatedPieces.map((piece, i) => <GalleryCard key={piece.id} piece={piece} index={(pyramidPage - 1) * pageSize + i} copiedId={copiedId} cartQuantity={cart.find(item => item.key === cartKey(piece))?.quantity ?? 0} onOpen={openGallery} onShare={shareGallery} onAdd={addToCart} thumbnailImage={lightingFilter === 'all' ? undefined : piece.thumbnailLightingImages?.[lightingFilter] ?? piece.lightingImages?.[lightingFilter]} />)}</div>
      {visible.length === 0 && <div className="empty">{lightingFilter === 'all' ? 'No works found. Try another search or add a new artwork.' : `No pyramids have a ${lightingConditions.find(item => item.value === lightingFilter)?.label.toLowerCase()} still configured yet. Add its image path to lightingImages in gallery.json.`}</div>}
      <div className="archive-note"><span>ARCHIVE IN PROGRESS</span><span>MORE FORMS TO COME <span className="note-dot">✳</span></span></div>
      <GalleryPagination page={pyramidPage} total={visible.length} pageSize={pageSize} onChange={page => { setPyramidPage(page); document.querySelector('.pyramid-collection')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }} label="Pyramid gallery bottom" />
    </section>

    <section className="collection accessories-collection" id="accessories">
      <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> {site.accessoriesEyebrow}</div><h2>{site.accessoriesTitle}<span className="period">.</span></h2><p className="accessories-intro">{site.accessoriesIntro}</p></div><div className="collection-count">{String(visibleAccessories.length).padStart(2, '0')} <span>OBJECTS</span></div></div>
      <div className="toolbar"><div className="filters" role="tablist" aria-label="Filter accessories">{accessoryFilters.map(item => <button key={item} role="tab" aria-selected={accessoryFilter === item} className={accessoryFilter === item ? 'filter active' : 'filter'} onClick={() => setAccessoryFilter(item)}>{item}</button>)}</div></div>
      <GalleryPagination page={accessoryPage} total={visibleAccessories.length} pageSize={accessoryPageSize} onChange={setAccessoryPage} label="Accessories gallery" />
      <div className="art-grid">{paginatedAccessories.map((piece, i) => <GalleryCard key={piece.id} piece={piece} index={(accessoryPage - 1) * accessoryPageSize + i} copiedId={copiedId} cartQuantity={cart.find(item => item.key === cartKey(piece))?.quantity ?? 0} onOpen={openGallery} onShare={shareGallery} onAdd={addToCart} />)}</div>
      <div className="archive-note"><span>SMALL OBJECTS, MADE WITH CARE</span><span>ACCESSORY STUDIES <span className="note-dot">✳</span></span></div>
      <GalleryPagination page={accessoryPage} total={visibleAccessories.length} pageSize={accessoryPageSize} onChange={page => { setAccessoryPage(page); document.querySelector('.accessories-collection')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }} label="Accessories gallery bottom" />
    </section>
    </section>

    <section className="about" id="about"><div className="about-logo-wrap">{site.logoImage && <img className="about-logo" src={site.logoImage} alt={`${site.brand} logo`} />}<span className="about-index">02 / THE PRACTICE</span></div><div className="about-heading"><div className="eyebrow"><span className="eyebrow-line" /> {site.aboutEyebrow}</div><h2>{site.aboutLineOne}<br /><em>{site.aboutEmphasis}</em> {site.aboutLineTwo}</h2></div><div className="about-copy"><p>{site.aboutText}</p><a href="#collection">Return to the works <ArrowRight size={15} /></a></div><span className="about-ornament">△</span></section>
    <section className="crew-section" aria-labelledby="crew-title"><div className="crew-heading"><div className="eyebrow"><span className="eyebrow-line" /> THE PEOPLE BEHIND THE SOUND</div><h2 id="crew-title">The crew<span className="period">.</span></h2></div><div className="crew-grid">{galleryConfig.crew.map((person, index) => { const link = person.contactUrl || person.musicUrl; const isContact = Boolean(person.contactUrl); return <article className="crew-person" key={person.name}><div className={`crew-avatar crew-avatar-${index + 1}`}>{person.image ? <img src={person.image} alt={`${person.name}`} /> : <span aria-hidden="true">{person.initials}</span>}</div><div className="crew-person-copy"><h3>{person.name}</h3>{person.subtitle && <p className="crew-subtitle">{person.subtitle}</p>}{link && <a href={link} target="_blank" rel="noreferrer">{isContact ? <ArrowUpRight size={14} /> : <Music2 size={14} />}{isContact ? 'Contact' : 'Listen to their music'}<ArrowUpRight size={13} /></a>}</div></article> })}</div></section>
    <footer><a className="brand footer-brand" href="#top">{site.logoImage ? <img className="footer-logo" src={site.logoImage} alt={`${site.brand} logo`} /> : <span className="brand-mark"><i /><i /><i /></span>}<span>{site.brand}<span className="brand-light"> {site.brandSuffix}</span></span></a><span>{site.footerNote}</span><a href="#top" className="back-top">BACK TO TOP ↑</a></footer>

    {paradiseCartPromptOpen && <div className="paradise-cart-prompt"><button className="paradise-prompt-scrim" aria-label="Cancel adding paradise items" onClick={() => setParadiseCartPromptOpen(false)} /><section className="paradise-prompt-card" role="dialog" aria-modal="true" aria-labelledby="paradise-prompt-title"><button className="paradise-prompt-close" aria-label="Cancel" onClick={() => setParadiseCartPromptOpen(false)}><X size={17} /></button><span className="paradise-prompt-eyebrow">PYRAMID PARADISE</span><h2 id="paradise-prompt-title">Add {placedPlaysetCount} {placedPlaysetCount === 1 ? 'pyramid' : 'pyramids'} to your cart?</h2><p>Choose whether to replace your current cart or add these selections to it. Items already in your cart will not be duplicated.</p><div className="paradise-prompt-actions"><button className="paradise-prompt-cancel" onClick={() => setParadiseCartPromptOpen(false)}>Cancel</button><button className="paradise-prompt-replace" onClick={() => addParadiseToCart(true)}>Clear cart &amp; add</button><button className="paradise-prompt-append" onClick={() => addParadiseToCart(false)}>Append to cart</button></div></section></div>}

    {cartOpen && <div className="cart-layer">
      <button className="cart-scrim" aria-label="Close shopping cart" onClick={() => setCartOpen(false)} />
      <aside className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title">
        <div className="cart-heading"><div><span>YOUR SELECTION</span><h2 id="cart-title">Shopping cart <i>({cartCount})</i></h2></div><button aria-label="Close shopping cart" onClick={() => setCartOpen(false)}><X size={19} /></button></div>
        {cartItems.length === 0 ? <div className="cart-empty"><ShoppingBag size={25} /><p>Your cart is empty.</p><span>Add a pyramid or accessory to get started.</span></div> : <>
          <div className="cart-lines">{cartItems.map(({ key, piece, quantity }) => <div className="cart-line" key={key}>
            <button className="cart-item-image" onClick={() => openGallery(piece)} aria-label={`View ${piece.title}`}><img src={pieceThumbnailAt(piece, 0)} alt="" /></button>
            <div className="cart-line-copy"><button className="cart-item-title" onClick={() => openGallery(piece)}>{piece.title}</button><span>{piece.priceUsd == null ? 'Price pending' : formatPrice(piece.priceUsd)}</span>
              {piece.oneOfOne !== false ? <span className="one-of-one-label">ONE OF ONE</span> : <div className="quantity-control"><button aria-label={`Remove one ${piece.title}`} onClick={() => updateCartQuantity(key, quantity - 1)}>{quantity === 1 ? <Trash2 size={13} /> : <Minus size={13} />}</button><span>{quantity}</span><button aria-label={`Add one ${piece.title}`} onClick={() => updateCartQuantity(key, quantity + 1)}><Plus size={13} /></button></div>}
            </div>
            <button className="remove-line" aria-label={`Remove ${piece.title} from cart`} onClick={() => updateCartQuantity(key, 0)}><X size={15} /></button>
          </div>)}</div>
          <div className="cart-summary"><div className="cart-total"><span>Subtotal</span><strong>{cartTotal == null ? 'Set prices to calculate' : formatPrice(cartTotal)}</strong></div><button className="checkout-button" disabled>{cartTotal == null ? 'Checkout unavailable' : 'Payment setup required'}</button><p>Prices and payment checkout need to be configured before orders can be placed.</p></div>
        </>}
      </aside>
    </div>}
    {(Boolean(selected) || heroGalleryOpen || gallerySectionOpen || paradiseGalleryOpen) && <button type="button" className="gallery-mobile-close" aria-label="Close gallery" onClick={closeGallery}><X size={22} /></button>}
    <LightGallery slides={gallerySlides} open={Boolean(selected) || heroGalleryOpen || gallerySectionOpen || paradiseGalleryOpen} index={viewerIndex} onIndexChange={updateViewerIndex} onClose={closeGallery} plugins={[Thumbnail, Video]} thumbnail={{ thumbWidth: 72, thumbHeight: '56px' }} video={{ autoplayFirstVideo: false }} loop />
  </main>
}
