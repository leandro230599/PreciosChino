import { useState } from 'react'
import {
  DEFAULT_PHOTO_URL,
  formatPrice,
  formatPriceParts,
  getCategoryTone,
  getDisplayCategory,
  getHighlightSegments,
  resolvePhotoSrc,
} from '../utils/products'

export default function ProductCard({ product, searchQuery = '', viewMode = 'grid' }) {
  const initialSrc = resolvePhotoSrc(product.Foto)
  const [failedSrc, setFailedSrc] = useState(null)

  const imgSrc = failedSrc === initialSrc ? DEFAULT_PHOTO_URL : initialSrc
  const isPlaceholder = imgSrc === DEFAULT_PHOTO_URL
  const displayName = product.GNameX?.trim() || 'Producto sin nombre'
  const displayCategory = getDisplayCategory(product.GNameC)
  const tone = getCategoryTone(product.GNameC)
  const priceParts = formatPriceParts(product.GSalePrice)
  const nameSegments = getHighlightSegments(displayName, searchQuery)

  const handleImageError = () => {
    if (imgSrc !== DEFAULT_PHOTO_URL) {
      setFailedSrc(initialSrc)
    }
  }

  return (
    <article className={`product-card tone-${tone} view-${viewMode}`}>
      <div className={`product-media ${isPlaceholder ? 'is-placeholder' : ''}`}>
        <img
          src={imgSrc}
          alt={isPlaceholder ? `Foto no disponible de ${displayName}` : displayName}
          loading="lazy"
          decoding="async"
          onError={handleImageError}
        />
        {viewMode === 'grid' && (
          <span className={`category-badge overlay-badge tone-${tone}`}>
            <span className="badge-dot" aria-hidden="true" />
            {displayCategory}
          </span>
        )}
      </div>

      <div className="product-body">
        {viewMode === 'list' && (
          <span className={`category-badge tone-${tone}`}>
            <span className="badge-dot" aria-hidden="true" />
            {displayCategory}
          </span>
        )}

        <h2 className="product-name" title={displayName}>
          {nameSegments.map((seg, idx) =>
            seg.highlight ? (
              <mark key={idx} className="match-highlight">
                {seg.text}
              </mark>
            ) : (
              <span key={idx}>{seg.text}</span>
            ),
          )}
        </h2>

        <div className="product-footer">
          <span className="price-label">Precio</span>
          <p className="product-price" aria-label={`Precio ${formatPrice(product.GSalePrice)}`}>
            <span className="price-symbol">
              {priceParts.sign}
              {priceParts.symbol}
            </span>
            <span className="price-integer">{priceParts.integer}</span>
            <span className="price-fraction">,{priceParts.fraction}</span>
          </p>
        </div>
      </div>
    </article>
  )
}
