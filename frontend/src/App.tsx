import { useEffect, useState } from 'react'
import { Link, NavLink, Route, Routes } from 'react-router-dom'
import { getProducts } from './services/api'
import type { Producto } from './types'

const currency = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'USD',
})

function CatalogPage() {
  const [products, setProducts] = useState<Producto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)

    getProducts(controller.signal)
      .then(setProducts)
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setError(cause instanceof Error ? cause.message : 'No se pudo cargar el catálogo.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      })

    return () => controller.abort()
  }, [reloadKey])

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
        <p className="rounded-2xl border border-slate-200 bg-white p-8 text-slate-600">
          Aún no hay productos en el catálogo.
        </p>
      )}

      {!loading && !error && products.length > 0 && (
        <section aria-label="Catálogo de productos" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <article
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              key={product.id_producto}
            >
              <img
                alt=""
                className="aspect-[16/10] w-full bg-slate-100 object-cover"
                loading="lazy"
                src={product.imagen_url}
              />
              <div className="p-6">
                <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                  {product.categoria}
                </p>
                <h2 className="mt-2 text-xl font-semibold text-slate-950">{product.nombre}</h2>
                <p className="mt-2 min-h-12 text-sm leading-6 text-slate-600">
                  {product.descripcion}
                </p>
                <div className="mt-5 flex items-center justify-between gap-4">
                  <p className="text-lg font-bold text-slate-950">
                    {currency.format(Number(product.precio))}
                  </p>
                  <p className="text-sm text-slate-500">
                    {product.stock > 0 ? `${product.stock} disponibles` : 'Agotado'}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </section>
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
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-5 py-4 sm:px-8">
          <Link className="flex items-center gap-3 text-xl font-bold tracking-tight text-slate-950" to="/">
            <span className="grid size-10 place-items-center rounded-xl bg-indigo-700 text-white">R</span>
            RStore
          </Link>
          <nav aria-label="Navegación principal" className="flex items-center gap-2">
            <NavLink
              className={({ isActive }) =>
                `rounded-lg px-4 py-2 text-sm font-semibold transition ${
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
                `rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  isActive ? 'bg-indigo-50 text-indigo-800' : 'text-slate-600 hover:bg-slate-100'
                }`
              }
              to="/catalogo"
            >
              Productos
            </NavLink>
          </nav>
        </div>
      </header>

      <Routes>
        <Route element={<CatalogPage />} path="/" />
        <Route element={<CatalogPage />} path="/catalogo" />
        <Route element={<NotFoundPage />} path="*" />
      </Routes>
    </div>
  )
}

export default App
