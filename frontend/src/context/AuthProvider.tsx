import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { AuthContext } from './AuthContext'
import { getCurrentUser, loginUser, logoutUser, registerUser } from '../services/api'
import type { AuthContextValue } from './AuthContext'
import type { AuthCredentials, AuthUser, RegistrationInput } from '../services/api'

function getErrorMessage(cause: unknown): string {
  return cause instanceof Error ? cause.message : 'No se pudo completar la solicitud.'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<AuthContextValue['usuario']>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    void getCurrentUser(controller.signal)
      .then((currentUser) => {
        if (!controller.signal.aborted) {
          setUsuario(currentUser)
          setError(null)
        }
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setUsuario(null)
          setError(getErrorMessage(cause))
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setCargando(false)
        }
      })
    return () => controller.abort()
  }, [])

  const iniciarSesion = useCallback(async (input: AuthCredentials): Promise<AuthUser> => {
    const authenticatedUser = await loginUser(input)
    setUsuario(authenticatedUser)
    setError(null)
    return authenticatedUser
  }, [])

  const registrarse = useCallback(async (input: RegistrationInput): Promise<AuthUser> => {
    const registeredUser = await registerUser(input)
    setError(null)
    return registeredUser
  }, [])

  const cerrarSesion = useCallback(async (): Promise<void> => {
    await logoutUser()
    setUsuario(null)
    setError(null)
  }, [])

  const reintentar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      setUsuario(await getCurrentUser())
    } catch (cause: unknown) {
      setUsuario(null)
      setError(getErrorMessage(cause))
    } finally {
      setCargando(false)
    }
  }, [])

  const value = useMemo<AuthContextValue>(() => ({
    usuario,
    cargando,
    error,
    iniciarSesion,
    registrarse,
    cerrarSesion,
    reintentar,
  }), [usuario, cargando, error, iniciarSesion, registrarse, cerrarSesion, reintentar])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
