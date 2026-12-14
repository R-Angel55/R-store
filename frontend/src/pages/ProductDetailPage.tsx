import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useCart } from '../context/useCart'
import { ApiError, getProduct } from '../services/api'
import type { Producto } from '../types'

const currency = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'USD',
})

function ProductNotFound() {
  return (
    <main className="mx-auto flex min-h-[50vh] max-w-7xl flex-col items-center justify-center px-5 text-center">
      <h1 className="text-3xl font-bold text-slate-950">Producto no encontrado</h1>
      <p className="mt-3 text-slate-600">El producto solicitado no existe o ya no está disponible.</p>
      <Link className="mt-5 font-semibold text-indigo-700 hover:text-indigo-900" to="/catalogo">
        Volver al catálogo
      </Link>
    </main>
  )
}

export default function ProductDetailPage() {
  const { id } = useParams()
  const productId = id && /^\d+$/.test(id) ? Number(id) : null
  const validProductId = productId !== null && Number.isSafeInteger(productId) && productId > 0
    ? productId
    : null
  const [reloadKey, setReloadKey] = useState(0)
  const [loaded, setLoaded] = useState<{ requestKey: string; product: Producto } | null>(null)
  const [failure, setFailure] = useState<{
    requestKey: string
    message: string
    notFound: boolean
  } | null>(null)
  const [quantityState, setQuantityState] = useState<{ productId: number; quantity: number } | null>(null)
  const [cartMessage, setCartMessage] = useState<{ message: string; error: boolean } | null>(null)
  const { addItem, items } = useCart()

  const requestKey = `${validProductId ?? 'invalid'}:${reloadKey}`
  const currentProduct = loaded?.requestKey === requestKey ? loaded.product : null
  const currentFailure = failure?.requestKey === requestKey ? failure : null
  const loading = validProductId !== null && currentProduct === null && currentFailure === null
  const quantity = quantityState !== null &&
    currentProduct !== null &&
    quantityState.productId === currentProduct.id_producto
    ? quantityState.quantity
    : 1

  useEffect(() => {
    if (validProductId === null) return

    const controller = new AbortController()
    getProduct(validProductId, controller.signal)
      .then((product) => setLoaded({ requestKey, product }))
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return
        setFailure({
          requestKey,
          message: cause instanceof Error ? cause.message : 'No se pudo cargar el producto.',
          notFound: cause instanceof ApiError && cause.status === 404,
        })
      })

    return () => controller.abort()
  }, [validProductId, requestKey])

  if (validProductId === null || currentFailure?.notFound) {
    return <ProductNotFound />
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-7xl px-5 py-12 sm:px-8" role="status">
        Cargando producto…
      </main>
    )
  }

  if (currentFailure) {
    return (
      <main className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800" role="alert">
          <h1 className="font-semibold">No pudimos cargar el producto.</h1>
          <p className="mt-1 text-sm">{currentFailure.message}</p>
          <button
            className="mt-4 rounded-lg bg-red-800 px-4 py-2 text-sm font-semibold text-white hover:bg-red-900"
            onClick={() => setReloadKey((key) => key + 1)}
            type="button"
          >
            Reintentar
          </button>
        </div>
      </main>
    )
  }

  if (!currentProduct) return null

  const product = currentProduct
  const inCartQuantity = items.find((item) => item.product.id_producto === product.id_producto)?.quantity ?? 0
  const availableToAdd = Math.max(0, product.stock - inCartQuantity)

  function handleAddToCart() {
    const added = addItem(product, quantity)
    setCartMessage({
      message: added
        ? `${product.nombre} se agregó al carrito.`
        : 'No se puede superar el stock disponible.',
      error: !added,
    })
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-5 py-10 sm:px-8 lg:py-14">
      <Link
        className="mb-6 inline-flex font-semibold text-indigo-700 hover:text-indigo-900"
        to="/catalogo"
      >
        ← Volver al catálogo
      </Link>
      <article className="grid overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm lg:grid-cols-2">
        {product.imagen_url ? (
          <img
            alt={product.nombre}
            className="aspect-[4/3] w-full bg-slate-100 object-cover lg:h-full"
            src={product.imagen_url}
          />
        ) : (
          <div
            aria-label={`Imagen no disponible para ${product.nombre}`}
            className="grid aspect-[4/3] w-full place-items-center bg-slate-100 text-slate-500 lg:h-full"
            role="img"
          >
            Imagen no disponible
          </div>
        )}
        <div className="flex flex-col p-6 sm:p-10">
          <p className="text-sm font-bold uppercase tracking-wider text-indigo-600">
            {product.categoria}
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            {product.nombre}
          </h1>
          <p className="mt-5 text-base leading-7 text-slate-600">
            {product.descripcion || 'No hay una descripción disponible para este producto.'}
          </p>
          <p className="mt-7 text-3xl font-bold text-slate-950">
            {currency.format(Number(product.precio))}
          </p>
          <p className="mt-2 text-sm text-slate-600">
            {product.stock > 0 ? `${product.stock} disponibles` : 'Agotado'}
          </p>

          <div className="mt-8 max-w-xs">
            <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="detail-quantity">
              Cantidad
            </label>
            <input
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 disabled:bg-slate-100"
              disabled={availableToAdd === 0}
              id="detail-quantity"
              max={availableToAdd}
              min="1"
              onChange={(event) => {
                const nextQuantity = Number(event.target.value)
                if (Number.isSafeInteger(nextQuantity) && nextQuantity >= 1 && nextQuantity <= availableToAdd) {
                  setQuantityState({ productId: product.id_producto, quantity: nextQuantity })
                  setCartMessage(null)
                }
              }}
              type="number"
              value={availableToAdd === 0 ? 0 : quantity}
            />
            {inCartQuantity > 0 && (
              <p className="mt-2 text-xs text-slate-500">
                {inCartQuantity} en el carrito; quedan {availableToAdd} disponibles para agregar.
              </p>
            )}
          </div>

          <button
            className="mt-6 w-full max-w-xs rounded-xl bg-indigo-700 px-5 py-3 font-semibold text-white transition hover:bg-indigo-800 focus:outline-none focus:ring-4 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:bg-slate-300"
            disabled={availableToAdd === 0}
            onClick={handleAddToCart}
            type="button"
          >
            {availableToAdd > 0 ? 'Agregar al carrito' : 'Stock máximo en el carrito'}
          </button>

          {cartMessage && (
            <p
              className={`mt-4 max-w-md rounded-xl px-4 py-3 text-sm ${
                cartMessage.error
                  ? 'border border-red-200 bg-red-50 text-red-800'
                  : 'border border-emerald-200 bg-emerald-50 text-emerald-800'
              }`}
              role="status"
            >
              {cartMessage.message}
            </p>
          )}
        </div>
      </article>
    </main>
  )
}
