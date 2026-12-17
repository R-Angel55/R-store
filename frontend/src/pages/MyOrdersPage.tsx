import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getMyOrders } from '../services/api'
import type { PedidoHistorial } from '../types'

const currency = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'USD',
})

const dateTime = new Intl.DateTimeFormat('es-MX', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

export default function MyOrdersPage() {
  const [result, setResult] = useState<{
    reloadKey: number
    orders?: PedidoHistorial[]
    error?: string
  } | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    void getMyOrders(controller.signal)
      .then((orders) => setResult({ reloadKey, orders }))
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return
        setResult({
          reloadKey,
          error: cause instanceof Error ? cause.message : 'No se pudo cargar tu historial.',
        })
      })

    return () => controller.abort()
  }, [reloadKey])

  const currentResult = result?.reloadKey === reloadKey ? result : null

  if (currentResult?.error) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-12 sm:px-8">
        <h1 className="text-3xl font-bold text-slate-950">Mis pedidos</h1>
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-800" role="alert">
          {currentResult.error}
        </p>
        <button
          className="mt-5 rounded-xl bg-indigo-700 px-5 py-3 font-semibold text-white hover:bg-indigo-800"
          onClick={() => setReloadKey((key) => key + 1)}
          type="button"
        >
          Reintentar
        </button>
      </main>
    )
  }

  if (!currentResult?.orders) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-12 text-center text-slate-600 sm:px-8" role="status">
        Cargando tus pedidos…
      </main>
    )
  }

  const orders = currentResult.orders

  if (orders.length === 0) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-16 text-center sm:px-8">
        <h1 className="text-3xl font-bold text-slate-950">Mis pedidos</h1>
        <p className="mt-3 text-slate-600">Todavía no tienes pedidos asociados a tu cuenta.</p>
        <Link
          className="mt-6 inline-flex rounded-xl bg-indigo-700 px-5 py-3 font-semibold text-white transition hover:bg-indigo-800"
          to="/catalogo"
        >
          Explorar el catálogo
        </Link>
      </main>
    )
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-10 sm:px-8 lg:py-14">
      <header className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-indigo-600">Tu cuenta</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-slate-950">Mis pedidos</h1>
      </header>

      <ul className="space-y-5">
        {orders.map((order) => (
          <li className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7" key={order.id_pedido}>
            <header className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-950">Pedido #{order.id_pedido}</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {dateTime.format(new Date(order.created_at))}
                </p>
              </div>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold capitalize text-emerald-800">
                {order.estado}
              </span>
            </header>

            <ul className="space-y-3 py-4">
              {order.items.map((item) => (
                <li className="flex justify-between gap-4 text-sm" key={item.id_detalle}>
                  <span className="text-slate-700">{item.nombre}</span>
                  <span className="shrink-0 font-medium text-slate-900">× {item.cantidad}</span>
                </li>
              ))}
            </ul>

            <p className="flex justify-between border-t border-slate-100 pt-4 font-bold text-slate-950">
              <span>Total</span>
              <span>{currency.format(Number(order.total))}</span>
            </p>
          </li>
        ))}
      </ul>
    </main>
  )
}
