import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, Route, Routes } from 'react-router-dom'
import AdminDashboardPage from './pages/admin/AdminDashboardPage'
import AdminLayout from './pages/admin/AdminLayout'
import AdminOrdersPage from './pages/admin/AdminOrdersPage'
import AdminProductsPage from './pages/admin/AdminProductsPage'
import { useAuth } from './context/useAuth'
import { useCart } from './context/useCart'
import CartPage from './pages/CartPage'
import CheckoutPage from './pages/CheckoutPage'
import LoginPage from './pages/LoginPage'
import MyOrdersPage from './pages/MyOrdersPage'
import ProductDetailPage from './pages/ProductDetailPage'
import RegisterPage from './pages/RegisterPage'
import ProtectedRoute from './components/ProtectedRoute'
import { getProducts, type ProductFilters, type ProductSortOrder } from './services/api'
import type { Producto } from './types'

const currency = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'USD',
})

function isProductSortOrder(value: string): value is ProductSortOrder {
  return value === 'precio-asc' || value === 'precio-desc' || value === 'nombre'
}

function CatalogPage() {
  const [categories, setCategories] = useState<string[]>([])
  const [searchText, setSearchText] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [category, setCategory] = useState('')
  const [minimumPrice, setMinimumPrice] = useState('')
  const [maximumPrice, setMaximumPrice] = useState('')
  const [inStockOnly, setInStockOnly] = useState(false)
  const [sortOrder, setSortOrder] = useState<ProductSortOrder | ''>('')
  const [cartNotice, setCartNotice] = useState<{ message: string; error: boolean } | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [result, setResult] = useState<{ requestKey: string; products: Producto[] } | null>(null)
  const [failure, setFailure] = useState<{ requestKey: string; message: string } | null>(null)
  const { addItem, items } = useCart()

  const filters = useMemo<ProductFilters>(() => ({
    q: debouncedSearch,
    categoria: category || undefined,
    precioMin: minimumPrice || undefined,
    precioMax: maximumPrice || undefined,
    conStock: inStockOnly ? true : undefined,
    orden: sortOrder || undefined,
  }), [debouncedSearch, category, minimumPrice, maximumPrice, inStockOnly, sortOrder])
  const requestKey = JSON.stringify([filters, reloadKey])
  const currentResult = result?.requestKey === requestKey ? result : null
  const products = currentResult?.products ?? []
  const error = currentResult ? null : failure?.requestKey === requestKey ? failure.message : null
  const loading = currentResult === null && error === null

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearch(searchText.trim()), 300)
    return () => window.clearTimeout(timeout)
  }, [searchText])

  useEffect(() => {
    const controller = new AbortController()

    getProducts(filters, controller.signal)
      .then((loadedProducts) => {
        setResult({ requestKey, products: loadedProducts })
        setCategories((current) => current.length > 0
          ? current
          : [...new Set(loadedProducts.map((product) => product.categoria))].sort((a, b) =>
              a.localeCompare(b, 'es'),
            ))
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setFailure({
            requestKey,
            message: cause instanceof Error ? cause.message : 'No se pudo cargar el catálogo.',
          })
        }
      })

    return () => controller.abort()
  }, [filters, requestKey])

  function clearFilters() {
    setSearchText('')
    setCategory('')
    setMinimumPrice('')
    setMaximumPrice('')
    setInStockOnly(false)
    setSortOrder('')
  }

  function handleAddToCart(product: Producto) {
    const added = addItem(product)
    setCartNotice({
      message: added
        ? `${product.nombre} se agregó al carrito.`
        : 'No se puede superar el stock disponible.',
      error: !added,
    })
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-5 py-12 sm:px-8 lg:py-16">
      <section className="mb-10 flex flex-col gap-3">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-indigo-600">
          Tecnología para tu día a día
        </p>
        <h1 className="text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">
          Explora el catálogo
        </h1>
        <p className="max-w-2xl text-lg leading-8 text-slate-600">
          Productos seleccionados para trabajar, crear y disfrutar.
        </p>
      </section>

      <section
        aria-label="Filtros del catálogo"
        className="mb-8 grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-6"
      >
        <div className="sm:col-span-2 lg:col-span-2">
          <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="product-search">
            Buscar productos
          </label>
          <input
            autoComplete="off"
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
            id="product-search"
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Nombre del producto"
            type="search"
            value={searchText}
          />
        </div>

        <div className="sm:col-span-2 lg:col-span-2">
          <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="product-category">
            Categoría
          </label>
          <select
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
            id="product-category"
            onChange={(event) => setCategory(event.target.value)}
            value={category}
          >
            <option value="">Todas las categorías</option>
            {categories.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="minimum-price">
            Precio mínimo
          </label>
          <input
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
            id="minimum-price"
            min="0"
            onChange={(event) => setMinimumPrice(event.target.value)}
            placeholder="0.00"
            step="0.01"
            type="number"
            value={minimumPrice}
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="maximum-price">
            Precio máximo
          </label>
          <input
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
            id="maximum-price"
            min="0"
            onChange={(event) => setMaximumPrice(event.target.value)}
            placeholder="Sin límite"
            step="0.01"
            type="number"
            value={maximumPrice}
          />
        </div>

        <div className="flex items-end">
          <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700">
            <input
              checked={inStockOnly}
              className="size-4 accent-indigo-700"
              onChange={(event) => setInStockOnly(event.target.checked)}
              type="checkbox"
            />
            Solo con stock
          </label>
        </div>

        <div className="sm:col-span-2 lg:col-span-2">
          <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="product-order">
            Ordenar por
          </label>
          <select
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
            id="product-order"
            onChange={(event) => {
              const value = event.target.value
              setSortOrder(value === '' || isProductSortOrder(value) ? value : '')
            }}
            value={sortOrder}
          >
            <option value="">Recomendados</option>
            <option value="precio-asc">Precio: menor a mayor</option>
            <option value="precio-desc">Precio: mayor a menor</option>
            <option value="nombre">Nombre: A a Z</option>
          </select>
        </div>

        <div className="flex items-end sm:col-span-2 lg:col-span-4 lg:justify-end">
          <button
            className="min-h-12 rounded-xl px-4 py-3 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50 focus:outline-none focus:ring-4 focus:ring-indigo-100"
            onClick={clearFilters}
            type="button"
          >
            Limpiar filtros
          </button>
        </div>
      </section>

      {cartNotice && (
        <p
          className={`mb-6 rounded-xl border px-4 py-3 text-sm ${
            cartNotice.error
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
          role="status"
        >
          {cartNotice.message}
        </p>
      )}

      {loading && (
        <p className="rounded-2xl border border-slate-200 bg-white p-8 text-slate-600" role="status">
          Cargando productos…
        </p>
      )}

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800" role="alert">
          <p className="font-semibold">No pudimos cargar los productos.</p>
          <p className="mt-1 text-sm">{error}</p>
          <button
            className="mt-4 rounded-lg bg-red-800 px-4 py-2 text-sm font-semibold text-white hover:bg-red-900"
            onClick={() => setReloadKey((key) => key + 1)}
            type="button"
          >
            Reintentar
          </button>
        </div>
      )}

      {!loading && !error && products.length === 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <p className="font-semibold text-slate-800">No encontramos productos con esos filtros.</p>
          <p className="mt-2 text-sm text-slate-600">Prueba cambiando la búsqueda o limpiando los filtros.</p>
          <button
            className="mt-4 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-800"
            onClick={clearFilters}
            type="button"
          >
            Limpiar filtros
          </button>
        </div>
      )}

      {!loading && !error && products.length > 0 && (
        <>
          <p className="mb-4 text-sm text-slate-500" aria-live="polite">
            {products.length} {products.length === 1 ? 'producto' : 'productos'}
          </p>
          <section aria-label="Catálogo de productos" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => {
              const inCartQuantity = items.find((item) => item.product.id_producto === product.id_producto)?.quantity ?? 0
              const canAdd = product.stock > inCartQuantity

              return (
                <article
                  className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                  key={product.id_producto}
                >
                  <Link
                    aria-label={`Ver detalle de ${product.nombre}`}
                    className="block"
                    to={`/producto/${product.id_producto}`}
                  >
                    {product.imagen_url ? (
                      <img
                        alt={product.nombre}
                        className="aspect-[16/10] w-full bg-slate-100 object-cover"
                        loading="lazy"
                        src={product.imagen_url}
                      />
                    ) : (
                      <div
                        aria-label={`Imagen no disponible para ${product.nombre}`}
                        className="grid aspect-[16/10] w-full place-items-center bg-slate-100 text-sm text-slate-500"
                        role="img"
                      >
                        Imagen no disponible
                      </div>
                    )}
                  </Link>
                  <div className="flex flex-1 flex-col p-6">
                    <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                      {product.categoria}
                    </p>
                    <h2 className="mt-2 text-xl font-semibold text-slate-950">
                      <Link className="hover:text-indigo-700" to={`/producto/${product.id_producto}`}>
                        {product.nombre}
                      </Link>
                    </h2>
                    <p className="mt-2 min-h-12 text-sm leading-6 text-slate-600">
                      {product.descripcion}
                    </p>
                    <div className="mt-auto">
                      <div className="mt-5 flex items-center justify-between gap-4">
                        <p className="text-lg font-bold text-slate-950">
                          {currency.format(Number(product.precio))}
                        </p>
                        <p className="text-sm text-slate-500">
                          {product.stock > 0 ? `${product.stock} disponibles` : 'Agotado'}
                        </p>
                      </div>
                      <button
                        className="mt-5 w-full rounded-xl bg-indigo-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-800 focus:outline-none focus:ring-4 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:bg-slate-300"
                        disabled={!canAdd}
                        onClick={() => handleAddToCart(product)}
                        type="button"
                      >
                        {canAdd ? 'Agregar al carrito' : 'Stock máximo en el carrito'}
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </section>
        </>
      )}
    </main>
  )
}

function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-[50vh] max-w-7xl flex-col items-center justify-center px-5 text-center">
      <h1 className="text-3xl font-bold text-slate-950">Página no encontrada</h1>
      <Link className="mt-4 font-semibold text-indigo-700 hover:text-indigo-900" to="/">
        Volver al inicio
      </Link>
    </main>
  )
}

function App() {
  const { itemCount } = useCart()
  const { usuario, cargando, error: authError, cerrarSesion } = useAuth()
  const [logoutError, setLogoutError] = useState<string | null>(null)

  async function handleLogout() {
    setLogoutError(null)
    try {
      await cerrarSesion()
    } catch (cause: unknown) {
      setLogoutError(cause instanceof Error ? cause.message : 'No se pudo cerrar sesión.')
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:gap-6 sm:px-8">
          <Link className="flex items-center gap-3 text-xl font-bold tracking-tight text-slate-950" to="/">
            <span className="grid size-10 place-items-center rounded-xl bg-indigo-700 text-white">R</span>
            RStore
          </Link>
          <nav aria-label="Navegación principal" className="flex items-center gap-1 sm:gap-2">
            <NavLink
              className={({ isActive }) =>
                `rounded-lg px-2 py-2 text-xs font-semibold transition sm:px-4 sm:text-sm ${
                  isActive ? 'bg-indigo-50 text-indigo-800' : 'text-slate-600 hover:bg-slate-100'
                }`
              }
              end
              to="/"
            >
              Inicio
            </NavLink>
            <NavLink
              className={({ isActive }) =>
                `rounded-lg px-2 py-2 text-xs font-semibold transition sm:px-4 sm:text-sm ${
                  isActive ? 'bg-indigo-50 text-indigo-800' : 'text-slate-600 hover:bg-slate-100'
                }`
              }
              to="/catalogo"
            >
              Productos
            </NavLink>
            <NavLink
              aria-label={`Carrito, ${itemCount} ${itemCount === 1 ? 'producto' : 'productos'}`}
              className={({ isActive }) =>
                `relative flex items-center gap-1 rounded-lg px-2 py-2 text-xs font-semibold transition sm:gap-2 sm:px-4 sm:text-sm ${
                  isActive ? 'bg-indigo-50 text-indigo-800' : 'text-slate-600 hover:bg-slate-100'
                }`
              }
              to="/carrito"
            >
              <svg aria-hidden="true" className="size-5" fill="none" viewBox="0 0 24 24">
                <path
                  d="M3 4h2l2.2 11.1a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 1.9-1.4L22 8H6"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.8"
                />
                <circle cx="10" cy="20" r="1" fill="currentColor" />
                <circle cx="18" cy="20" r="1" fill="currentColor" />
              </svg>
              <span className="hidden sm:inline">Carrito</span>
              <span className="min-w-5 rounded-full bg-indigo-700 px-1.5 py-0.5 text-center text-[10px] font-bold text-white">
                {itemCount}
              </span>
            </NavLink>
            <div className="ml-1 flex items-center gap-1 border-l border-slate-200 pl-2 sm:ml-2 sm:gap-2 sm:pl-3">
              {cargando ? (
                <span className="px-2 text-xs text-slate-500" role="status">Cargando…</span>
              ) : usuario ? (
                <>
                  {usuario.rol === 'admin' && (
                    <NavLink
                      className={({ isActive }) =>
                        `rounded-lg px-2 py-2 text-xs font-semibold transition sm:px-3 sm:text-sm ${
                          isActive ? 'bg-indigo-50 text-indigo-800' : 'text-slate-600 hover:bg-slate-100'
                        }`
                      }
                      to="/admin"
                    >
                      Administración
                    </NavLink>
                  )}
                  <NavLink
                    className={({ isActive }) =>
                      `rounded-lg px-2 py-2 text-xs font-semibold transition sm:px-3 sm:text-sm ${
                        isActive ? 'bg-indigo-50 text-indigo-800' : 'text-slate-600 hover:bg-slate-100'
                      }`
                    }
                    to="/mis-pedidos"
                  >
                    Mis pedidos
                  </NavLink>
                  <span className="max-w-20 truncate px-1 text-xs font-semibold text-slate-700 sm:max-w-none sm:px-2 sm:text-sm">
                    {usuario.nombre}
                  </span>
                  <button
                    className="rounded-lg px-2 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 sm:px-3 sm:text-sm"
                    onClick={() => void handleLogout()}
                    type="button"
                  >
                    Cerrar sesión
                  </button>
                </>
              ) : (
                <>
                  <NavLink
                    className="rounded-lg px-2 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 sm:px-3 sm:text-sm"
                    to="/login"
                  >
                    Iniciar sesión
                  </NavLink>
                  <NavLink
                    className="rounded-lg bg-indigo-700 px-2 py-2 text-xs font-semibold text-white transition hover:bg-indigo-800 sm:px-3 sm:text-sm"
                    to="/registro"
                  >
                    Registrarse
                  </NavLink>
                </>
              )}
            </div>
          </nav>
        </div>
      </header>

      {authError && !cargando && (
        <p className="mx-auto mt-4 max-w-7xl px-5 text-sm text-red-700 sm:px-8" role="status">
          No pudimos verificar la sesión: {authError}
        </p>
      )}
      {logoutError && (
        <p className="mx-auto mt-4 max-w-7xl px-5 text-sm text-red-700 sm:px-8" role="alert">
          {logoutError}
        </p>
      )}

      <Routes>
        <Route element={<CatalogPage />} path="/" />
        <Route element={<CatalogPage />} path="/catalogo" />
        <Route element={<ProductDetailPage />} path="/producto/:id" />
        <Route element={<CartPage />} path="/carrito" />
        <Route element={<CheckoutPage />} path="/checkout" />
        <Route element={<LoginPage />} path="/login" />
        <Route element={<RegisterPage />} path="/registro" />
        <Route
          element={(
            <ProtectedRoute>
              <MyOrdersPage />
            </ProtectedRoute>
          )}
          path="/mis-pedidos"
        />
        <Route
          element={(
            <ProtectedRoute requiredRole="admin">
              <AdminLayout />
            </ProtectedRoute>
          )}
          path="/admin"
        >
          <Route element={<AdminDashboardPage />} index />
          <Route element={<AdminProductsPage />} path="productos" />
          <Route element={<AdminOrdersPage />} path="pedidos" />
        </Route>
        <Route element={<NotFoundPage />} path="*" />
      </Routes>
    </div>
  )
}

export default App
