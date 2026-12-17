import { NavLink, Outlet } from 'react-router-dom'

export default function AdminLayout() {
  return (
    <>
      <nav aria-label="Navegación de administración" className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-5 py-3 sm:px-8">
          {[
            { label: 'Resumen', to: '/admin', end: true },
            { label: 'Productos', to: '/admin/productos', end: false },
            { label: 'Pedidos', to: '/admin/pedidos', end: false },
          ].map(({ label, to, end }) => (
            <NavLink
              className={({ isActive }) =>
                `shrink-0 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  isActive ? 'bg-indigo-50 text-indigo-800' : 'text-slate-600 hover:bg-slate-100'
                }`
              }
              end={end}
              key={to}
              to={to}
            >
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
      <Outlet />
    </>
  )
}
