import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

function isValidEmail(value: string): boolean {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

export default function RegisterPage() {
  const { usuario, cargando, registrarse } = useAuth()
  const navigate = useNavigate()
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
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
    const normalizedName = nombre.trim()
    const normalizedEmail = email.trim()
    if (!normalizedName || normalizedName.length > 100) {
      setError('Ingresa tu nombre (máximo 100 caracteres).')
      return
    }
    if (!isValidEmail(normalizedEmail)) {
      setError('Ingresa un correo electrónico válido.')
      return
    }
    const passwordLength = Array.from(password).length
    if (passwordLength < 8 || passwordLength > 128) {
      setError('La contraseña debe tener entre 8 y 128 caracteres.')
      return
    }
    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.')
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      const user = await registrarse({ nombre: normalizedName, email: normalizedEmail, password })
      navigate('/login', {
        replace: true,
        state: {
          email: user.email,
          message: 'Tu cuenta se creó correctamente. Inicia sesión para continuar.',
        },
      })
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : 'No se pudo crear la cuenta.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="mx-auto w-full max-w-lg px-5 py-12 sm:px-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-indigo-600">Únete a RStore</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Crear cuenta</h1>
        <p className="mt-2 text-slate-600">Regístrate con tu correo y una contraseña de al menos 8 caracteres.</p>

        <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="register-name">
              Nombre
            </label>
            <input
              autoComplete="name"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
              id="register-name"
              maxLength={100}
              onChange={(event) => setNombre(event.target.value)}
              required
              value={nombre}
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="register-email">
              Correo electrónico
            </label>
            <input
              autoComplete="email"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
              id="register-email"
              maxLength={254}
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="register-password">
              Contraseña
            </label>
            <input
              autoComplete="new-password"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
              id="register-password"
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="register-confirm-password">
              Confirmar contraseña
            </label>
            <input
              autoComplete="new-password"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
              id="register-confirm-password"
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
              type="password"
              value={confirmPassword}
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
            {submitting ? 'Creando cuenta…' : 'Registrarse'}
          </button>
        </form>

        <p className="mt-6 text-sm text-slate-600">
          ¿Ya tienes cuenta?{' '}
          <Link className="font-semibold text-indigo-700 hover:text-indigo-900" to="/login">
            Inicia sesión
          </Link>
        </p>
      </section>
    </main>
  )
}
