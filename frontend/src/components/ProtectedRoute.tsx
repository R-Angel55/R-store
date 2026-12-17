import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import type { AuthRole } from '../services/api'
import { useAuth } from '../context/useAuth'

export default function ProtectedRoute({
  children,
  requiredRole,
}: {
  children: ReactNode
  requiredRole?: AuthRole
}) {
  const { usuario, cargando, error, reintentar } = useAuth()
  const location = useLocation()

  if (cargando) {
    return <main className="mx-auto max-w-lg px-5 py-16 text-center text-slate-600" role="status">Verificando sesión…</main>
  }
  if (error) {
    return (
      <main className="mx-auto max-w-lg px-5 py-16 text-center">
        <p className="text-red-800" role="alert">{error}</p>
        <button
          className="mt-4 rounded-xl bg-indigo-700 px-5 py-3 font-semibold text-white hover:bg-indigo-800"
          onClick={() => void reintentar()}
          type="button"
        >
          Reintentar
        </button>
      </main>
    )
  }
  if (!usuario || (requiredRole && usuario.rol !== requiredRole)) {
    return <Navigate replace state={{ from: location }} to="/login" />
  }

  return children
}
