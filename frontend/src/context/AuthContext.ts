import { createContext } from 'react'
import type { AuthCredentials, AuthUser, RegistrationInput } from '../services/api'

export interface AuthContextValue {
  usuario: AuthUser | null
  cargando: boolean
  error: string | null
  iniciarSesion: (input: AuthCredentials) => Promise<AuthUser>
  registrarse: (input: RegistrationInput) => Promise<AuthUser>
  cerrarSesion: () => Promise<void>
  reintentar: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
