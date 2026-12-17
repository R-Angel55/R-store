import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useCart } from '../context/useCart'
import { useAuth } from '../context/useAuth'
import { ApiError, createOrder } from '../services/api'
import type { Pedido } from '../types'

const currency = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'USD',
})

export default function CheckoutPage() {
  const { items, subtotal, total, clearCart } = useCart()
  const { usuario, cargando: authLoading } = useAuth()
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [order, setOrder] = useState<Pedido | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting || authLoading || items.length === 0) return

    setSubmitting(true)
    setError(null)

    try {
      const createdOrder = await createOrder({
        ...(usuario ? {} : { email: email.trim() }),
        items: items.map(({ product, quantity }) => ({
          productId: product.id_producto,
          quantity,
        })),
      })
      clearCart()
      setOrder(createdOrder)
    } catch (cause: unknown) {
      if (cause instanceof ApiError && cause.status === 409) {
        setError(cause.productName
          ? `No hay stock suficiente para "${cause.productName}". Ajusta la cantidad e inténtalo de nuevo.`
          : cause.message)
      } else {
        setError(cause instanceof Error ? cause.message : 'No se pudo completar el pedido.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (order) {
    return (
      <main className="mx-auto flex min-h-[65vh] max-w-3xl flex-col items-center justify-center px-5 py-12 text-center">
        <div className="grid size-16 place-items-center rounded-full bg-emerald-100 text-emerald-700" aria-hidden="true">
          <svg className="size-8" fill="none" viewBox="0 0 24 24">
            <path d="m5 12 4 4L19 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
          </svg>
        </div>
        <p className="mt-6 text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
          Pedido confirmado
        </p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-slate-950">
          ¡Gracias por tu compra!
        </h1>
        <p className="mt-4 leading-7 text-slate-600">
          Tu pedido <strong className="text-slate-900">#{order.id_pedido}</strong> se registró correctamente.
        </p>
        <p className="mt-2 text-lg font-semibold text-slate-900">
          Total: {currency.format(Number(order.total))}
        </p>
        <p className="mt-2 text-sm text-slate-500">Confirmación para {order.email}</p>
        <Link
          className="mt-8 rounded-xl bg-indigo-700 px-5 py-3 font-semibold text-white transition hover:bg-indigo-800"
          to="/catalogo"
        >
          Volver al catálogo
        </Link>
      </main>
    )
  }

  if (items.length === 0) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-16 text-center sm:px-8">
        <h1 className="text-3xl font-bold text-slate-950">No hay productos para comprar</h1>
        <p className="mt-3 text-slate-600">Agrega productos al carrito antes de continuar.</p>
        <Link
          className="mt-6 inline-flex rounded-xl bg-indigo-700 px-5 py-3 font-semibold text-white transition hover:bg-indigo-800"
          to="/catalogo"
        >
          Ir al catálogo
        </Link>
      </main>
    )
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-5 py-10 sm:px-8 lg:py-14">
      <header className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-indigo-600">Último paso</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-slate-950">Finalizar compra</h1>
        <p className="mt-2 text-slate-600">
          {authLoading
            ? 'Verificando tu cuenta para continuar.'
            : usuario
              ? 'El pedido se registrará con el correo de tu cuenta.'
              : 'Ingresa tu correo para registrar el pedido.'}
        </p>
      </header>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <form
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
          onSubmit={handleSubmit}
        >
          {authLoading ? (
            <p className="text-sm text-slate-600" role="status">Verificando tu cuenta…</p>
          ) : usuario ? (
            <div className="rounded-xl bg-indigo-50 px-4 py-3">
              <p className="text-sm font-semibold text-slate-700">Correo de la cuenta</p>
              <p className="mt-1 text-slate-900">{usuario.email}</p>
            </div>
          ) : (
            <>
              <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="checkout-email">
                Correo electrónico
              </label>
              <input
                autoComplete="email"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                id="checkout-email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="tu@correo.com"
                required
                type="email"
                value={email}
              />
            </>
          )}

          {error && (
            <p className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
              {error}
            </p>
          )}

          <button
            className="mt-6 w-full rounded-xl bg-indigo-700 px-5 py-3 font-semibold text-white transition hover:bg-indigo-800 focus:outline-none focus:ring-4 focus:ring-indigo-200 disabled:cursor-wait disabled:opacity-60"
            disabled={submitting || authLoading}
            type="submit"
          >
            {submitting ? 'Procesando pedido…' : 'Confirmar pedido'}
          </button>
          <Link className="mt-4 inline-flex text-sm font-semibold text-indigo-700 hover:text-indigo-900" to="/carrito">
            Volver al carrito
          </Link>
        </form>

        <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-950">Resumen de compra</h2>
          <ul className="mt-5 space-y-4">
            {items.map(({ product, quantity }) => {
              const lineTotal = Math.round(Number(product.precio) * 100) * quantity / 100

              return (
                <li className="flex justify-between gap-4 text-sm" key={product.id_producto}>
                  <span className="text-slate-600">
                    {product.nombre} <span className="text-slate-400">× {quantity}</span>
                  </span>
                  <span className="shrink-0 font-medium text-slate-900">
                    {currency.format(lineTotal)}
                  </span>
                </li>
              )
            })}
          </ul>
          <div className="mt-5 flex justify-between border-t border-slate-200 pt-4 text-sm text-slate-600">
            <span>Subtotal</span>
            <span>{currency.format(subtotal)}</span>
          </div>
          <div className="mt-3 flex justify-between text-lg font-bold text-slate-950">
            <span>Total</span>
            <span>{currency.format(total)}</span>
          </div>
        </aside>
      </div>
    </main>
  )
}
