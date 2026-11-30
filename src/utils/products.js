export const ALL_CATEGORY = 'Todos'

export const PREDEFINED_CATEGORIES = [
  'Vinos',
  'Gaseosas',
  'Aguas',
  'Aguas saborizadas',
]

export const NAVBAR_CATEGORIES = [ALL_CATEGORY, ...PREDEFINED_CATEGORIES]

const BASE_URL = import.meta.env.BASE_URL || '/'

export const DEFAULT_PHOTO_URL = `${BASE_URL}no-image.svg`

export function normalizeText(value) {
  if (typeof value !== 'string') return ''
  return value
    .trim()
    .replace(/\s+/g, ' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

function normalizeForSearch(value) {
  if (typeof value !== 'string') return ''
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/,/g, '.')
}

function foldSeparators(value) {
  return value.replace(/[-_/.,]+/g, ' ').replace(/\s+/g, ' ').trim()
}

function stripSeparators(value) {
  return value.replace(/[\s\-_/.]+/g, '')
}

/**
 * Splits a search input into non-empty normalized tokens.
 */
export function getSearchTokens(query) {
  const normalized = normalizeForSearch(query).trim()
  if (!normalized) return []
  return normalized.split(/\s+/).filter(Boolean)
}

/**
 * SQL-style LIKE '%ALGO%' matcher against product name (GNameX).
 * - Matches any substring anywhere inside GNameX (case & accent insensitive).
 * - For multi-word queries (e.g. "coca 2.25"), every term must appear anywhere
 *   in the name (LIKE '%coca%' AND LIKE '%2.25%').
 * - Also tolerates hyphens/dots/commas (e.g. "coca cola" or "cocacola" -> "Coca-Cola",
 *   "2,25" -> "2.25").
 */
export function matchesProductName(productName, query) {
  const tokens = getSearchTokens(query)
  if (tokens.length === 0) return true

  const rawNorm = normalizeForSearch(productName)
  if (!rawNorm) return false

  const foldedName = foldSeparators(rawNorm)
  const compactName = stripSeparators(rawNorm)

  // Fast path: full query as a single LIKE '%query%'
  const fullQuery = tokens.join(' ')
  if (
    rawNorm.includes(fullQuery) ||
    foldedName.includes(foldSeparators(fullQuery))
  ) {
    return true
  }

  // Multi-term LIKE '%t1%' AND LIKE '%t2%'
  return tokens.every((token) => {
    if (rawNorm.includes(token)) return true
    const foldedToken = foldSeparators(token)
    if (foldedToken && foldedName.includes(foldedToken)) return true
    const compactToken = stripSeparators(token)
    if (compactToken.length >= 2 && compactName.includes(compactToken)) return true
    return false
  })
}

/**
 * Computes a small relevance score so exact prefix / direct substring matches
 * can be highlighted or ranked cleanly when desired.
 */
export function getSearchMatchScore(productName, query) {
  const tokens = getSearchTokens(query)
  if (tokens.length === 0) return 0

  const rawNorm = normalizeForSearch(productName)
  const fullQuery = tokens.join(' ')

  if (rawNorm.startsWith(fullQuery)) return 3
  if (rawNorm.includes(fullQuery)) return 2
  return 1
}

/**
 * Splits the original product name into highlighted and non-highlighted segments
 * matching the LIKE '%ALGO%' tokens while preserving original accents and casing.
 */
export function getHighlightSegments(text, query) {
  if (!text) return [{ text: '', highlight: false }]
  const tokens = getSearchTokens(query)
  if (tokens.length === 0) return [{ text, highlight: false }]

  // Build normalized string alongside an index map back to original UTF-16 indices
  const chars = Array.from(text)
  let normalized = ''
  const normToOrigStart = []
  const normToOrigEnd = []

  let utf16Pos = 0
  for (const ch of chars) {
    const start = utf16Pos
    const end = utf16Pos + ch.length
    utf16Pos = end

    const piece = ch
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/,/g, '.')

    for (let i = 0; i < piece.length; i += 1) {
      normalized += piece[i]
      normToOrigStart.push(start)
      normToOrigEnd.push(end)
    }
  }

  const ranges = []
  const uniqueTokens = Array.from(new Set(tokens)).sort((a, b) => b.length - a.length)

  for (const token of uniqueTokens) {
    let searchFrom = 0
    while (searchFrom < normalized.length) {
      const idx = normalized.indexOf(token, searchFrom)
      if (idx === -1) break
      const origStart = normToOrigStart[idx]
      const origEnd = normToOrigEnd[idx + token.length - 1]
      ranges.push([origStart, origEnd])
      searchFrom = idx + token.length
    }
  }

  if (ranges.length === 0) {
    return [{ text, highlight: false }]
  }

  // Merge overlapping or adjacent ranges
  ranges.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const merged = [ranges[0]]
  for (let i = 1; i < ranges.length; i += 1) {
    const [start, end] = ranges[i]
    const last = merged[merged.length - 1]
    if (start <= last[1]) {
      last[1] = Math.max(last[1], end)
    } else {
      merged.push([start, end])
    }
  }

  const segments = []
  let cursor = 0
  for (const [start, end] of merged) {
    if (start > cursor) {
      segments.push({ text: text.slice(cursor, start), highlight: false })
    }
    segments.push({ text: text.slice(start, end), highlight: true })
    cursor = end
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), highlight: false })
  }

  return segments
}

const PREDEFINED_MAP = new Map(
  PREDEFINED_CATEGORIES.map((category) => [normalizeText(category), category]),
)

/**
 * Returns the matched predefined category name ('Vinos', 'Gaseosas', 'Aguas', 'Aguas saborizadas'),
 * or 'Todos' when GNameC is empty or does not match any predefined category.
 */
export function resolveProductCategory(gNameC) {
  const normalized = normalizeText(gNameC)
  if (!normalized) return ALL_CATEGORY
  return PREDEFINED_MAP.get(normalized) ?? ALL_CATEGORY
}

/**
 * Returns the category label to show on the product card.
 */
export function getDisplayCategory(gNameC) {
  const cleaned = typeof gNameC === 'string' ? gNameC.trim() : ''
  if (!cleaned) return 'Sin categoría'
  const matched = PREDEFINED_MAP.get(normalizeText(cleaned))
  return matched ?? cleaned
}

/**
 * Resolves the Foto field (URL or path inside /public) or falls back to the default placeholder.
 */
export function resolvePhotoSrc(foto) {
  if (typeof foto !== 'string') return DEFAULT_PHOTO_URL
  const trimmed = foto.trim()
  if (!trimmed) return DEFAULT_PHOTO_URL

  if (/^(https?:)?\/\//i.test(trimmed) || /^data:image\//i.test(trimmed)) {
    return trimmed
  }

  const withoutLeadingSlash = trimmed.replace(/^\/+/, '')
  return `${BASE_URL}${withoutLeadingSlash}`
}

const integerFormatter = new Intl.NumberFormat('es-AR', {
  maximumFractionDigits: 0,
})

const priceFormatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatPrice(value) {
  const numeric = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(numeric)) return priceFormatter.format(0)
  return priceFormatter.format(numeric)
}

/**
 * Splits price into styled parts: { sign, symbol, integer, fraction }
 * e.g. 3450.5 -> { sign: '', symbol: '$', integer: '3.450', fraction: '50' }
 */
export function formatPriceParts(value) {
  const numeric = typeof value === 'number' ? value : Number(value)
  const safe = Number.isFinite(numeric) ? numeric : 0
  const sign = safe < 0 ? '-' : ''
  const abs = Math.abs(safe)
  const fixed = abs.toFixed(2)
  const [intPart, fracPart] = fixed.split('.')
  return {
    sign,
    symbol: '$',
    integer: integerFormatter.format(Number(intPart)),
    fraction: fracPart,
  }
}

export function getCategoryTone(gNameC) {
  const matched = resolveProductCategory(gNameC)
  switch (matched) {
    case 'Vinos':
      return 'wine'
    case 'Gaseosas':
      return 'soda'
    case 'Aguas':
      return 'water'
    case 'Aguas saborizadas':
      return 'flavored'
    default:
      return 'general'
  }
}
