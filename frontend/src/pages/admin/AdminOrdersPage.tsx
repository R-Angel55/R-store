import { useEffect, useState, type ChangeEvent } from 'react'
import { getAdminOrders, updateAdminOrderStatus } from '../../services/api'
import { ESTADOS_PEDIDO, isEstadoPedido } from '../../types'
import type { PedidoAdmin } from '../../types'

const currency = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'USD',
})

const dateTime = new Intl.DateTimeFormat('es-MX', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

export default function AdminOrdersPage() {
  const [result, setResult] = useState<{
    reloadKey: number
    orders?: PedidoAdmin[]
    error?: string
  } | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [pendingOrderId, setPendingOrderId] = useState<number | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    void getAdminOrders(controller.signal)
      .then((orders) => {
        if (!controller.signal.aborted) setResult({ reloadKey, orders })
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return
        setResult({
          reloadKey,
          error: cause instanceof Error ? cause.message : 'No se pudieron cargar los pedidos.',
        })
      })

    return () => controller.abort()
  }, [reloadKey])

  const currentResult = result?.reloadKey === reloadKey ? result : null
  const orders = currentResult?.orders

  async function handleStatusChange(
    orderId: number,
    event: ChangeEvent<HTMLSelectElement>,
  ) {
    const estado = event.currentTarget.value
    if (!isEstadoPedido(estado) || pendingOrderId !== null) return

    setPendingOrderId(orderId)
    setActionError(null)
    setNotice(null)
    try {
      await updateAdminOrderStatus(orderId, estado)
      setResult((current) => current?.reloadKey === reloadKey && current.orders
        ? {
            ...current,
            orders: current.orders.map((order) => order.id_pedido === orderId
              ? { ...order, estado }
              : order),
          }
        : current)
      setNotice(`El pedido #${orderId} ahora está ${estado}.`)
    } catch (cause: unknown) {
      setActionError(cause instanceof Error ? cause.message : 'No se pudo actualizar el estado.')
    } finally {
      setPendingOrderId(null)
    }
  }

  if (currentResult?.error) {
    return (
      <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        <h1 className="text-3xl font-bold text-slate-950">Pedidos</h1>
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

  return (
    <main className="mx-auto w-full max-w-7xl px-5 py-10 sm:px-8 lg:py-14">
      <header className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-indigo-600">Administración</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-slate-950">Pedidos</h1>
      </header>

      {actionError && (
        <p className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-800" role="alert">
          {actionError}
        </p>
      )}
      {notice && (
        <p className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-800" role="status">
          {notice}
        </p>
      )}

      {!orders ? (
        <p className="py-12 text-center text-slate-600" role="status">Cargando pedidos…</p>
      ) : orders.length === 0 ? (
        <p className="rounded-2xl border border-slate-200 bg-white p-8 text-slate-600">
          Aún no hay pedidos registrados.
        </p>
      ) : (
        <ul className="space-y-4">
          {orders.map((order) => (
            <li className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7" key={order.id_pedido}>
              <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto_auto] lg:items-start">
                <div>
                  <h2 className="text-lg font-bold text-slate-950">Pedido #{order.id_pedido}</h2>
                  <p className="mt-1 font-medium text-slate-700">
                    {order.cliente.nombre || 'Invitado'}
                    <span className="ml-2 text-sm font-normal text-slate-500">({order.cliente.tipo})</span>
                  </p>
                  <p className="mt-1 text-sm text-slate-500">{order.cliente.email}</p>
                  <p className="mt-1 text-sm text-slate-500">{dateTime.format(new Date(order.created_at))}</p>
                </div>

                <p className="text-lg font-bold text-slate-950">{currency.format(Number(order.total))}</p>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor={`order-status-${order.id_pedido}`}>
                    Estado
                  </label>
                  <select
                    className="min-w-40 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 disabled:bg-slate-100"
                    disabled={pendingOrderId !== null}
                    id={`order-status-${order.id_pedido}`}
                    onChange={(event) => void handleStatusChange(order.id_pedido, event)}
                    value={order.estado}
                  >
                    {ESTADOS_PEDIDO.map((estado) => (
                      <option key={estado} value={estado}>{estado}</option>
                    ))}
                  </select>
                </div>
              </div>

              <details className="mt-5 border-t border-slate-100 pt-4">
                <summary className="cursor-pointer text-sm font-semibold text-indigo-700 hover:text-indigo-900">
                  Ver detalle ({order.items.length} {order.items.length === 1 ? 'producto' : 'productos'})
                </summary>
                {order.items.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-500">Este pedido no tiene productos registrados.</p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {order.items.map((item) => (
                      <li className="flex flex-wrap justify-between gap-2 text-sm" key={item.id_detalle}>
                        <span className="text-slate-700">{item.nombre} × {item.cantidad}</span>
                        <span className="text-slate-600">
                          {currency.format(Number(item.precio_unitario))} c/u
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </details>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
