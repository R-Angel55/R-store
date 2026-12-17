import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function getRegistrationState(value: unknown): { email?: string; message?: string } {
  if (!isRecord(value)) return {}
  return {
    ...(typeof value.email === 'string' ? { email: value.email } : {}),
    ...(typeof value.message === 'string' ? { message: value.message } : {}),
  }
}

function getReturnPath(value: unknown): string {
  if (!isRecord(value) || !isRecord(value.from) || typeof value.from.pathname !== 'string') {
    return '/'
  }

  const pathname = value.from.pathname
  return pathname.startsWith('/') && !pathname.startsWith('//') && pathname !== '/login'
    ? pathname
    : '/'
}

function isValidEmail(value: string): boolean {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

export default function LoginPage() {
  const { usuario, cargando, iniciarSesion } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const registrationState = getRegistrationState(location.state)
  const [email, setEmail] = useState(registrationState.email ?? '')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (cargando) {
    return <main className="mx-auto max-w-lg px-5 py-16 text-center text-slate-600" role="status">Verificando sesión…</main>
  }
  if (usuario) {
    return <Navigate replace to="/" />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const normalizedEmail = email.trim()
    if (!isValidEmail(normalizedEmail)) {
      setError('Ingresa un correo electrónico válido.')
      return
    }
    if (Array.from(password).length < 8 || Array.from(password).length > 128) {
      setError('La contraseña debe tener entre 8 y 128 caracteres.')
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      await iniciarSesion({ email: normalizedEmail, password })
      navigate(getReturnPath(location.state), { replace: true })
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : 'No se pudo iniciar sesión.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="mx-auto w-full max-w-lg px-5 py-12 sm:px-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-indigo-600">Tu cuenta RStore</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Iniciar sesión</h1>
        <p className="mt-2 text-slate-600">Ingresa tus datos para continuar.</p>

        {registrationState.message && (
          <p className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">
            {registrationState.message}
          </p>
        )}

        <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="login-email">
              Correo electrónico
            </label>
            <input
              autoComplete="email"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
              id="login-email"
              maxLength={254}
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="login-password">
              Contraseña
            </label>
            <input
              autoComplete="current-password"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
              id="login-password"
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
          </div>

          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
              {error}
            </p>
          )}

          <button
            className="w-full rounded-xl bg-indigo-700 px-5 py-3 font-semibold text-white transition hover:bg-indigo-800 focus:outline-none focus:ring-4 focus:ring-indigo-200 disabled:cursor-wait disabled:opacity-60"
            disabled={submitting}
            type="submit"
          >
            {submitting ? 'Iniciando sesión…' : 'Iniciar sesión'}
          </button>
        </form>

        <p className="mt-6 text-sm text-slate-600">
          ¿Aún no tienes cuenta?{' '}
          <Link className="font-semibold text-indigo-700 hover:text-indigo-900" to="/registro">
            Regístrate
          </Link>
        </p>
      </section>
    </main>
  )
}
