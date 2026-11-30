import { useEffect, useMemo, useState } from 'react'
import './App.css'
import Navbar from './components/Navbar'
import ProductCard from './components/ProductCard'
import {
  ALL_CATEGORY,
  NAVBAR_CATEGORIES,
  getSearchMatchScore,
  matchesProductName,
  resolveProductCategory,
} from './utils/products'

const PAGE_SIZE = 48
const DATA_URL = `${import.meta.env.BASE_URL || '/'}productos.json`

export default function App() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [selectedCategory, setSelectedCategory] = useState(ALL_CATEGORY)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState('relevance')
  const [viewMode, setViewMode] = useState('grid')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [showScrollTop, setShowScrollTop] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    async function fetchProducts() {
      try {
        const response = await fetch(DATA_URL, {
          cache: 'no-store',
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error(`No se pudo cargar productos.json (HTTP ${response.status})`)
        }

        const data = await response.json()
        if (!Array.isArray(data)) {
          throw new Error('El archivo productos.json debe contener una lista de productos.')
        }

        if (!controller.signal.aborted) {
          setProducts(data)
          setError('')
        }
      } catch (err) {
        if (err.name === 'AbortError') return
        setError(err.message || 'Ocurrió un error al cargar la lista de precios.')
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    fetchProducts()
    return () => controller.abort()
  }, [reloadKey])

  useEffect(() => {
    const onScroll = () => {
      setShowScrollTop(window.scrollY > 420)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const handleRetry = () => {
    setLoading(true)
    setError('')
    setReloadKey((prev) => prev + 1)
  }

  const trimmedSearch = searchQuery.trim()
  const isSearching = trimmedSearch.length > 0

  // First apply SQL LIKE '%ALGO%' filter across all products so category badges show live counts
  const searchMatchedProducts = useMemo(() => {
    if (!isSearching) return products
    return products.filter((product) => matchesProductName(product.GNameX, trimmedSearch))
  }, [products, isSearching, trimmedSearch])

  const categoryCounts = useMemo(() => {
    const counts = Object.fromEntries(NAVBAR_CATEGORIES.map((cat) => [cat, 0]))
    counts[ALL_CATEGORY] = searchMatchedProducts.length

    for (const product of searchMatchedProducts) {
      const resolved = resolveProductCategory(product.GNameC)
      if (resolved !== ALL_CATEGORY) {
        counts[resolved] = (counts[resolved] || 0) + 1
      }
    }

    return counts
  }, [searchMatchedProducts])

  const filteredProducts = useMemo(() => {
    const matching =
      selectedCategory === ALL_CATEGORY
        ? searchMatchedProducts
        : searchMatchedProducts.filter(
            (product) => resolveProductCategory(product.GNameC) === selectedCategory,
          )

    const sorted = [...matching]
    sorted.sort((a, b) => {
      const nameA = (a.GNameX || '').trim()
      const nameB = (b.GNameX || '').trim()
      const priceA = Number(a.GSalePrice) || 0
      const priceB = Number(b.GSalePrice) || 0

      switch (sortBy) {
        case 'relevance':
          if (isSearching) {
            const scoreDiff =
              getSearchMatchScore(nameB, trimmedSearch) -
              getSearchMatchScore(nameA, trimmedSearch)
            if (scoreDiff !== 0) return scoreDiff
          }
          return nameA.localeCompare(nameB, 'es', { sensitivity: 'base' })
        case 'name-desc':
          return nameB.localeCompare(nameA, 'es', { sensitivity: 'base' })
        case 'price-asc':
          return priceA - priceB || nameA.localeCompare(nameB, 'es', { sensitivity: 'base' })
        case 'price-desc':
          return priceB - priceA || nameA.localeCompare(nameB, 'es', { sensitivity: 'base' })
        case 'name-asc':
        default:
          return nameA.localeCompare(nameB, 'es', { sensitivity: 'base' })
      }
    })

    return sorted
  }, [searchMatchedProducts, selectedCategory, sortBy, isSearching, trimmedSearch])

  const visibleProducts = useMemo(
    () => filteredProducts.slice(0, visibleCount),
    [filteredProducts, visibleCount],
  )

  const remainingCount = Math.max(0, filteredProducts.length - visibleProducts.length)

  const handleSelectCategory = (category) => {
    setSelectedCategory(category)
    setVisibleCount(PAGE_SIZE)
  }

  const handleSearchChange = (value) => {
    setSearchQuery(value)
    setVisibleCount(PAGE_SIZE)
  }

  const handleSortChange = (value) => {
    setSortBy(value)
    setVisibleCount(PAGE_SIZE)
  }

  const handleResetFilters = () => {
    setSelectedCategory(ALL_CATEGORY)
    setSearchQuery('')
    setVisibleCount(PAGE_SIZE)
  }

  const handleSearchInAll = () => {
    setSelectedCategory(ALL_CATEGORY)
    setVisibleCount(PAGE_SIZE)
  }

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="app-shell">
      <Navbar
        selectedCategory={selectedCategory}
        onSelectCategory={handleSelectCategory}
        categoryCounts={categoryCounts}
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        totalProducts={products.length}
        isSearching={isSearching}
      />

      <main className="main-content">
        <div className="toolbar">
          <div className="toolbar-left">
            <h2 className="section-title">{selectedCategory}</h2>
            {!loading && !error && (
              <span className="results-pill">
                {filteredProducts.length}{' '}
                {filteredProducts.length === 1 ? 'resultado' : 'resultados'}
              </span>
            )}
            {isSearching && (
              <button
                type="button"
                className="active-query-chip"
                onClick={() => handleSearchChange('')}
                title="Quitar filtro de búsqueda"
              >
                <span>“{trimmedSearch}”</span>
                <span className="chip-x" aria-hidden="true">
                  ×
                </span>
              </button>
            )}
          </div>

          <div className="toolbar-right">
            <label className="sort-control" aria-label="Ordenar productos">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M7 12h10M10 17h4" />
              </svg>
              <select value={sortBy} onChange={(e) => handleSortChange(e.target.value)}>
                <option value="relevance">
                  {isSearching ? 'Más relevantes' : 'Nombre: A - Z'}
                </option>
                {isSearching && <option value="name-asc">Nombre: A - Z</option>}
                <option value="name-desc">Nombre: Z - A</option>
                <option value="price-asc">Menor precio</option>
                <option value="price-desc">Mayor precio</option>
              </select>
            </label>

            <div className="view-toggle" role="group" aria-label="Tipo de vista">
              <button
                type="button"
                className={`view-btn ${viewMode === 'grid' ? 'is-active' : ''}`}
                onClick={() => setViewMode('grid')}
                aria-pressed={viewMode === 'grid'}
                title="Vista en tarjetas"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
                  <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
                  <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
                  <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
                </svg>
              </button>
              <button
                type="button"
                className={`view-btn ${viewMode === 'list' ? 'is-active' : ''}`}
                onClick={() => setViewMode('list')}
                aria-pressed={viewMode === 'list'}
                title="Vista en lista compacta"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path strokeLinecap="round" d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {loading && (
          <section className="products-grid" aria-label="Cargando productos">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="skeleton-card" aria-hidden="true">
                <div className="skeleton-media" />
                <div className="skeleton-body">
                  <div className="skeleton-line long" />
                  <div className="skeleton-line medium" />
                  <div className="skeleton-price" />
                </div>
              </div>
            ))}
          </section>
        )}

        {!loading && error && (
          <section className="state-card state-error" role="alert">
            <div className="state-icon is-error" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="9" />
                <path strokeLinecap="round" d="M12 8v5m0 3h.01" />
              </svg>
            </div>
            <h3>No pudimos cargar los precios</h3>
            <p>{error}</p>
            <button type="button" className="primary-btn" onClick={handleRetry}>
              Reintentar
            </button>
          </section>
        )}

        {!loading && !error && filteredProducts.length === 0 && (
          <section className="state-card">
            <div className="state-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                <circle cx="11" cy="11" r="7" />
                <path strokeLinecap="round" d="m20 20-3.5-3.5M8.5 11h5" />
              </svg>
            </div>
            <h3>No encontramos productos</h3>
            {isSearching &&
            selectedCategory !== ALL_CATEGORY &&
            searchMatchedProducts.length > 0 ? (
              <>
                <p>
                  No hay coincidencias para <strong>“{trimmedSearch}”</strong> en{' '}
                  <strong>{selectedCategory}</strong>, pero encontramos{' '}
                  <strong>
                    {searchMatchedProducts.length}{' '}
                    {searchMatchedProducts.length === 1 ? 'producto' : 'productos'}
                  </strong>{' '}
                  en <strong>Todos</strong>.
                </p>
                <div className="state-actions">
                  <button type="button" className="primary-btn" onClick={handleSearchInAll}>
                    Ver en Todos ({searchMatchedProducts.length})
                  </button>
                  <button type="button" className="secondary-btn" onClick={handleResetFilters}>
                    Limpiar filtros
                  </button>
                </div>
              </>
            ) : (
              <>
                <p>
                  {isSearching
                    ? `No encontramos ningún producto cuyo nombre contenga “${trimmedSearch}” en ${selectedCategory}.`
                    : `Todavía no hay productos cargados en la categoría ${selectedCategory}.`}
                </p>
                <button type="button" className="primary-btn" onClick={handleResetFilters}>
                  Ver todos los productos
                </button>
              </>
            )}
          </section>
        )}

        {!loading && !error && visibleProducts.length > 0 && (
          <>
            <section
              className={viewMode === 'list' ? 'products-list' : 'products-grid'}
              aria-label="Listado de productos"
            >
              {visibleProducts.map((product, index) => (
                <ProductCard
                  key={product.GBarcode ? String(product.GBarcode) : `item-${index}`}
                  product={product}
                  searchQuery={trimmedSearch}
                  viewMode={viewMode}
                />
              ))}
            </section>

            {remainingCount > 0 && (
              <div className="load-more-wrap">
                <button
                  type="button"
                  className="load-more-btn"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                >
                  Mostrar más productos ({remainingCount} restantes)
                </button>
              </div>
            )}
          </>
        )}
      </main>

      {showScrollTop && (
        <button
          type="button"
          className="scroll-top-btn"
          onClick={scrollToTop}
          aria-label="Volver arriba"
          title="Volver arriba"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 19V5m0 0-6 6m6-6 6 6" />
          </svg>
        </button>
      )}
    </div>
  )
}
