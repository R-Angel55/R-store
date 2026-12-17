import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAdminOrders, getProducts } from '../../services/api'
import type { PedidoAdmin, Producto } from '../../types'

const currency = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'USD',
})

const dateTime = new Intl.DateTimeFormat('es-MX', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

interface DashboardData {
  productCount: number
  orderCount: number
  confirmedSales: number
  recentOrders: PedidoAdmin[]
}

export default function AdminDashboardPage() {
  const [result, setResult] = useState<{
    reloadKey: number
    data?: DashboardData
    error?: string
  } | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    void Promise.all([
      getProducts({}, controller.signal),
      getAdminOrders(controller.signal),
    ])
      .then(([products, orders]: [Producto[], PedidoAdmin[]]) => {
        if (controller.signal.aborted) return
        const confirmedCents = orders.reduce(
          (sum, order) => order.estado === 'confirmado'
            ? sum + Math.round(Number(order.total) * 100)
            : sum,
          0,
        )
        setResult({
          reloadKey,
          data: {
            productCount: products.length,
            orderCount: orders.length,
            confirmedSales: confirmedCents / 100,
            recentOrders: orders.slice(0, 5),
          },
        })
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return
        setResult({
          reloadKey,
          error: cause instanceof Error ? cause.message : 'No se pudo cargar el resumen.',
        })
      })

    return () => controller.abort()
  }, [reloadKey])

  const currentResult = result?.reloadKey === reloadKey ? result : null
  if (currentResult?.error) {
    return (
      <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        <h1 className="text-3xl font-bold text-slate-950">Panel de administración</h1>
        <p className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-800" role="alert">
          {currentResult.error}
        </p>
        <button
          className="mt-4 rounded-xl bg-indigo-700 px-5 py-3 font-semibold text-white hover:bg-indigo-800"
          onClick={() => setReloadKey((key) => key + 1)}
          type="button"
        >
          Reintentar
        </button>
      </main>
    )
  }
  if (!currentResult?.data) {
    return (
      <main className="mx-auto max-w-7xl px-5 py-12 text-center text-slate-600 sm:px-8" role="status">
        Cargando el resumen…
      </main>
    )
  }

  const { productCount, orderCount, confirmedSales, recentOrders } = currentResult.data

  return (
    <main className="mx-auto w-full max-w-7xl px-5 py-10 sm:px-8 lg:py-14">
      <header className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-indigo-600">Administración</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-slate-950">Resumen</h1>
      </header>

      <section aria-label="Indicadores" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Total de productos</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">{productCount}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Ventas confirmadas</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">{currency.format(confirmedSales)}</p>
        </article>
        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">Pedidos registrados</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">{orderCount}</p>
        </article>
      </section>

      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-slate-950">Últimos pedidos</h2>
          <Link className="text-sm font-semibold text-indigo-700 hover:text-indigo-900" to="/admin/pedidos">
            Ver todos
          </Link>
        </div>
        {recentOrders.length === 0 ? (
          <p className="mt-5 text-slate-600">Aún no hay pedidos.</p>
        ) : (
          <ul className="mt-5 divide-y divide-slate-100">
            {recentOrders.map((order) => (
              <li className="flex flex-wrap items-center justify-between gap-3 py-4" key={order.id_pedido}>
                <div>
                  <p className="font-semibold text-slate-900">
                    Pedido #{order.id_pedido} · {order.cliente.nombre || 'Invitado'}
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    {dateTime.format(new Date(order.created_at))}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-slate-900">{currency.format(Number(order.total))}</p>
                  <p className="mt-1 text-sm capitalize text-slate-500">{order.estado}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
