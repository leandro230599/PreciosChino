import { useEffect, useRef } from 'react'
import { NAVBAR_CATEGORIES } from '../utils/products'

function CategoryIcon({ category }) {
  switch (category) {
    case 'Vinos':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M8 3h8l-1 6.2a4 4 0 0 1-3 3.3 4 4 0 0 1-3-3.3L8 3Zm4 9.5V21m-3.5 0h7"
          />
        </svg>
      )
    case 'Gaseosas':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M8 4h8l-1.2 16.2a1 1 0 0 1-1 .8h-3.6a1 1 0 0 1-1-.8L8 4Zm-1 5h10M14 4l1.5-2"
          />
        </svg>
      )
    case 'Aguas':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 3.2C12 3.2 6.5 9.8 6.5 14a5.5 5.5 0 0 0 11 0C17.5 9.8 12 3.2 12 3.2Z"
          />
        </svg>
      )
    case 'Aguas saborizadas':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 3.5c0 0-5 6.2-5 10.2a5 5 0 0 0 10 0c0-4-5-10.2-5-10.2Z"
          />
          <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 5.5c1.8-.3 3.2.5 3.8 2-1.6.8-3.2.5-4.3-.7" />
        </svg>
      )
    case 'Todos':
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <rect x="3.5" y="3.5" width="7" height="7" rx="1.8" />
          <rect x="13.5" y="3.5" width="7" height="7" rx="1.8" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="1.8" />
          <rect x="13.5" y="13.5" width="7" height="7" rx="1.8" />
        </svg>
      )
  }
}

export default function Navbar({
  selectedCategory,
  onSelectCategory,
  categoryCounts,
  searchQuery,
  onSearchChange,
  totalProducts,
  isSearching,
}) {
  const inputRef = useRef(null)

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (
        event.key === '/' &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        event.preventDefault()
        inputRef.current?.focus()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const handleInputKeyDown = (event) => {
    if (event.key === 'Escape' && searchQuery) {
      onSearchChange('')
    }
  }

  return (
    <header className="site-header">
      <div className="header-inner">
        <div className="header-top">
          <div className="brand">
            <div className="brand-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3.5 8 5.2 3.5h13.6L20.5 8M3.5 8h17M3.5 8v1.2a2.65 2.65 0 0 0 5.3 0V8m0 1.2a2.65 2.65 0 0 0 5.4 0V8m0 1.2a2.65 2.65 0 0 0 5.3 0V8M5.5 12v7.5a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V12"
                />
              </svg>
            </div>
            <div className="brand-text">
              <div className="brand-title-row">
                <h1 className="brand-title">Lista de Precios</h1>
                <span className="brand-count-badge">
                  {totalProducts} {totalProducts === 1 ? 'ítem' : 'ítems'}
                </span>
              </div>
              <p className="brand-subtitle">Catálogo actualizado por categoría</p>
            </div>
          </div>

          <div className="search-wrap">
            <label className="search-box" aria-label="Buscar producto por nombre">
              <svg
                className="search-icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="7" />
                <path strokeLinecap="round" d="m20 20-3.5-3.5" />
              </svg>
              <input
                ref={inputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder="Buscar producto (ej: coca, malbec, 2.25)..."
                autoComplete="off"
                spellCheck="false"
              />
              {searchQuery ? (
                <button
                  type="button"
                  className="search-clear"
                  onClick={() => {
                    onSearchChange('')
                    inputRef.current?.focus()
                  }}
                  aria-label="Limpiar búsqueda"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                    <path strokeLinecap="round" d="M6 6l12 12M18 6 6 18" />
                  </svg>
                </button>
              ) : (
                <kbd className="search-kbd" aria-hidden="true" title="Presioná / para buscar">
                  /
                </kbd>
              )}
            </label>
          </div>
        </div>

        <nav className="category-nav" aria-label="Categorías de productos">
          <div className="category-list" role="tablist">
            {NAVBAR_CATEGORIES.map((category) => {
              const isActive = selectedCategory === category
              const count = categoryCounts[category] ?? 0
              const isDimmed = isSearching && count === 0 && !isActive

              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`category-pill ${isActive ? 'is-active' : ''} ${
                    isDimmed ? 'is-dimmed' : ''
                  }`}
                  onClick={() => onSelectCategory(category)}
                >
                  <span className="pill-icon">
                    <CategoryIcon category={category} />
                  </span>
                  <span className="pill-label">{category}</span>
                  <span className="pill-count">{count}</span>
                </button>
              )
            })}
          </div>
        </nav>
      </div>
    </header>
  )
}
