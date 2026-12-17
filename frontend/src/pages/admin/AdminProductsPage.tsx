import { useEffect, useState, type FormEvent } from 'react'
import {
  ApiError,
  createAdminProduct,
  deleteAdminProduct,
  getProducts,
  updateAdminProduct,
} from '../../services/api'
import type { Producto, ProductoAdminInput } from '../../types'

interface ProductForm {
  nombre: string
  precio: string
  stock: string
  categoria: string
  descripcion: string
  imagen_url: string
}

const emptyForm: ProductForm = {
  nombre: '',
  precio: '',
  stock: '1',
  categoria: '',
  descripcion: '',
  imagen_url: '',
}

const currency = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'USD',
})

function getErrorMessage(cause: unknown): string {
  return cause instanceof ApiError
    ? cause.message
    : cause instanceof Error
      ? cause.message
      : 'No se pudo completar la operación.'
}

export default function AdminProductsPage() {
  const [result, setResult] = useState<{
    reloadKey: number
    products?: Producto[]
    error?: string
  } | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [search, setSearch] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState<ProductForm>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    void getProducts({}, controller.signal)
      .then((products) => {
        if (!controller.signal.aborted) setResult({ reloadKey, products })
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return
        setResult({
          reloadKey,
          error: cause instanceof Error ? cause.message : 'No se pudieron cargar los productos.',
        })
      })

    return () => controller.abort()
  }, [reloadKey])

  const currentResult = result?.reloadKey === reloadKey ? result : null
  const products = currentResult?.products
  const filteredProducts = products?.filter((product) => {
    const query = search.trim().toLocaleLowerCase('es')
    return !query || [product.nombre, product.categoria, product.descripcion]
      .some((value) => value.toLocaleLowerCase('es').includes(query))
  })

  function resetForm() {
    setEditingId(null)
    setForm({ ...emptyForm })
  }

  function startEditing(product: Producto) {
    setEditingId(product.id_producto)
    setForm({
      nombre: product.nombre,
      precio: product.precio,
      stock: String(product.stock),
      categoria: product.categoria,
      descripcion: product.descripcion,
      imagen_url: product.imagen_url,
    })
    setError(null)
    setNotice(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return

    const precio = Number(form.precio)
    const stock = Number(form.stock)
    if (!Number.isFinite(precio) || !Number.isInteger(stock)) {
      setError('Ingresa un precio válido y un stock entero.')
      return
    }

    const input: ProductoAdminInput = {
      nombre: form.nombre.trim(),
      precio,
      stock,
      categoria: form.categoria.trim(),
      descripcion: form.descripcion.trim(),
      imagen_url: form.imagen_url.trim(),
    }

    setSaving(true)
    setError(null)
    setNotice(null)
    try {
      const saved = editingId === null
        ? await createAdminProduct(input)
        : await updateAdminProduct(editingId, input)
      setNotice(editingId === null
        ? `Se creó el producto "${saved.nombre}".`
        : `Se actualizó el producto "${saved.nombre}".`)
      resetForm()
      setReloadKey((key) => key + 1)
    } catch (cause: unknown) {
      setError(getErrorMessage(cause))
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(product: Producto) {
    if (!window.confirm(`¿Eliminar "${product.nombre}"? Esta acción no se puede deshacer.`)) return

    setPendingDeleteId(product.id_producto)
    setError(null)
    setNotice(null)
    try {
      await deleteAdminProduct(product.id_producto)
      setNotice(`Se eliminó el producto "${product.nombre}".`)
      if (editingId === product.id_producto) resetForm()
      setReloadKey((key) => key + 1)
    } catch (cause: unknown) {
      setError(getErrorMessage(cause))
    } finally {
      setPendingDeleteId(null)
    }
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-5 py-10 sm:px-8 lg:py-14">
      <header className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-indigo-600">Administración</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-slate-950">Productos</h1>
      </header>

      {error && (
        <p className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-800" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-800" role="status">
          {notice}
        </p>
      )}

      <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-xl font-bold text-slate-950">
          {editingId === null ? 'Crear producto' : `Editar producto #${editingId}`}
        </h2>
        <form className="mt-5 grid gap-5 sm:grid-cols-2" onSubmit={(event) => void handleSubmit(event)}>
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="admin-product-name">
              Nombre
            </label>
            <input
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
              id="admin-product-name"
              maxLength={100}
              onChange={(event) => setForm((current) => ({ ...current, nombre: event.target.value }))}
              required
              value={form.nombre}
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="admin-product-category">
              Categoría
            </label>
            <input
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
              id="admin-product-category"
              maxLength={80}
              onChange={(event) => setForm((current) => ({ ...current, categoria: event.target.value }))}
              required
              value={form.categoria}
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="admin-product-price">
              Precio
            </label>
            <input
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
              id="admin-product-price"
              max="99999999.99"
              min="0.01"
              onChange={(event) => setForm((current) => ({ ...current, precio: event.target.value }))}
              required
              step="0.01"
              type="number"
              value={form.precio}
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="admin-product-stock">
              Stock
            </label>
            <input
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
              id="admin-product-stock"
              max="2147483647"
              min="0"
              onChange={(event) => setForm((current) => ({ ...current, stock: event.target.value }))}
              required
              step="1"
              type="number"
              value={form.stock}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="admin-product-description">
              Descripción
            </label>
            <textarea
              className="min-h-24 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
              id="admin-product-description"
              maxLength={10000}
              onChange={(event) => setForm((current) => ({ ...current, descripcion: event.target.value }))}
              value={form.descripcion}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="admin-product-image">
              URL de imagen
            </label>
            <input
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
              id="admin-product-image"
              maxLength={2048}
              onChange={(event) => setForm((current) => ({ ...current, imagen_url: event.target.value }))}
              placeholder="https://… o /imagenes/producto.png"
              value={form.imagen_url}
            />
            <p className="mt-1 text-xs text-slate-500">Acepta URL HTTP(S), ruta relativa desde / o campo vacío.</p>
          </div>
          <div className="flex flex-wrap gap-3 sm:col-span-2">
            <button
              className="rounded-xl bg-indigo-700 px-5 py-3 font-semibold text-white transition hover:bg-indigo-800 disabled:cursor-wait disabled:opacity-60"
              disabled={saving}
              type="submit"
            >
              {saving ? 'Guardando…' : editingId === null ? 'Crear producto' : 'Guardar cambios'}
            </button>
            {editingId !== null && (
              <button
                className="rounded-xl border border-slate-300 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50"
                onClick={resetForm}
                type="button"
              >
                Cancelar edición
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-950">Catálogo</h2>
            <p className="mt-1 text-sm text-slate-500">
              {products ? `${products.length} productos` : 'Cargando productos…'}
            </p>
          </div>
          <div className="w-full sm:max-w-sm">
            <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="admin-product-search">
              Buscar
            </label>
            <input
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
              id="admin-product-search"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Nombre, categoría o descripción"
              type="search"
              value={search}
            />
          </div>
        </div>

        {currentResult?.error ? (
          <p className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-800" role="alert">
            {currentResult.error}
          </p>
        ) : !filteredProducts ? (
          <p className="py-12 text-center text-slate-600" role="status">Cargando productos…</p>
        ) : filteredProducts.length === 0 ? (
          <p className="py-10 text-center text-slate-600">No hay productos que coincidan con la búsqueda.</p>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[46rem] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-3 py-3 font-semibold">Producto</th>
                  <th className="px-3 py-3 font-semibold">Categoría</th>
                  <th className="px-3 py-3 font-semibold">Precio</th>
                  <th className="px-3 py-3 font-semibold">Stock</th>
                  <th className="px-3 py-3 text-right font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((product) => (
                  <tr key={product.id_producto}>
                    <td className="px-3 py-4 font-semibold text-slate-900">{product.nombre}</td>
                    <td className="px-3 py-4 text-slate-600">{product.categoria}</td>
                    <td className="px-3 py-4 text-slate-700">{currency.format(Number(product.precio))}</td>
                    <td className="px-3 py-4 text-slate-700">{product.stock}</td>
                    <td className="px-3 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          onClick={() => startEditing(product)}
                          type="button"
                        >
                          Editar
                        </button>
                        <button
                          className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                          disabled={pendingDeleteId !== null}
                          onClick={() => void handleDelete(product)}
                          type="button"
                        >
                          {pendingDeleteId === product.id_producto ? 'Eliminando…' : 'Eliminar'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  )
}
