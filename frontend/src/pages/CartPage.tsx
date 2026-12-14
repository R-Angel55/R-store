import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useCart } from '../context/useCart'

const currency = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'USD',
})

export default function CartPage() {
  const { items, itemCount, subtotal, total, updateQuantity, removeItem } = useCart()
  const [message, setMessage] = useState<string | null>(null)

  function handleQuantityChange(productId: number, value: string) {
    const quantity = Number(value)
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      setMessage('La cantidad debe ser un número entero mayor que cero.')
      return
    }

    if (!updateQuantity(productId, quantity)) {
      setMessage('La cantidad no puede superar el stock disponible.')
      return
    }

    setMessage(null)
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-5 py-10 sm:px-8 lg:py-14">
      <header className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-indigo-600">Tu selección</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-slate-950">Carrito</h1>
        <p className="mt-2 text-slate-600">
          {itemCount} {itemCount === 1 ? 'producto' : 'productos'} en tu carrito
        </p>
      </header>

      {message && (
        <p className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="alert">
          {message}
        </p>
      )}

      {items.length === 0 ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <h2 className="text-xl font-semibold text-slate-900">Tu carrito está vacío</h2>
          <p className="mt-2 text-slate-600">Explora el catálogo para encontrar algo que te guste.</p>
          <Link
            className="mt-5 inline-flex rounded-xl bg-indigo-700 px-5 py-3 font-semibold text-white transition hover:bg-indigo-800"
            to="/catalogo"
          >
            Ir al catálogo
          </Link>
        </section>
      ) : (
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <section aria-label="Productos en el carrito" className="space-y-4">
            {items.map(({ product, quantity }) => {
              const lineSubtotal = Math.round(Number(product.precio) * 100) * quantity / 100

              return (
                <article
                  className="grid gap-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-[8rem_minmax(0,1fr)] sm:p-5"
                  key={product.id_producto}
                >
                  {product.imagen_url ? (
                    <img
                      alt={product.nombre}
                      className="aspect-square w-full rounded-xl bg-slate-100 object-cover"
                      src={product.imagen_url}
                    />
                  ) : (
                    <div
                      aria-label={`Imagen no disponible para ${product.nombre}`}
                      className="grid aspect-square w-full place-items-center rounded-xl bg-slate-100 text-center text-xs text-slate-500"
                      role="img"
                    >
                      Imagen no disponible
                    </div>
                  )}
                  <div className="flex min-w-0 flex-col justify-between gap-5 sm:flex-row sm:items-center">
                    <div>
                      <Link
                        className="text-lg font-semibold text-slate-950 hover:text-indigo-700"
                        to={`/producto/${product.id_producto}`}
                      >
                        {product.nombre}
                      </Link>
                      <p className="mt-1 text-sm text-slate-500">
                        {currency.format(Number(product.precio))} · {product.stock} disponibles
                      </p>
                      <p className="mt-3 font-semibold text-slate-900">
                        Subtotal: {currency.format(lineSubtotal)}
                      </p>
                    </div>
                    <div className="flex items-end gap-3">
                      <div>
                        <label
                          className="mb-2 block text-xs font-semibold text-slate-600"
                          htmlFor={`quantity-${product.id_producto}`}
                        >
                          Cantidad
                        </label>
                        <input
                          className="w-24 rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                          id={`quantity-${product.id_producto}`}
                          max={product.stock}
                          min="1"
                          onChange={(event) => handleQuantityChange(product.id_producto, event.target.value)}
                          type="number"
                          value={quantity}
                        />
                      </div>
                      <button
                        className="rounded-lg px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50"
                        onClick={() => {
                          removeItem(product.id_producto)
                          setMessage(null)
                        }}
                        type="button"
                      >
                        Quitar
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </section>

          <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-950">Resumen</h2>
            <div className="mt-5 flex justify-between gap-4 text-sm text-slate-600">
              <span>Subtotal</span>
              <span>{currency.format(subtotal)}</span>
            </div>
            <div className="mt-4 flex justify-between gap-4 border-t border-slate-200 pt-4 font-bold text-slate-950">
              <span>Total</span>
              <span>{currency.format(total)}</span>
            </div>
            <Link
              className="mt-6 inline-flex w-full justify-center rounded-xl bg-indigo-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-800"
              to="/checkout"
            >
              Continuar con la compra
            </Link>
            <Link
              className="mt-3 inline-flex w-full justify-center rounded-xl border border-indigo-200 px-4 py-3 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50"
              to="/catalogo"
            >
              Seguir comprando
            </Link>
          </aside>
        </div>
      )}
    </main>
  )
}
