import { createContext } from 'react'
import type { CartEntry, Producto } from '../types'

export interface CartContextValue {
  items: CartEntry[]
  itemCount: number
  subtotal: number
  total: number
  addItem: (product: Producto, quantity?: number) => boolean
  updateQuantity: (productId: number, quantity: number) => boolean
  removeItem: (productId: number) => void
  clearCart: () => void
}

export const CartContext = createContext<CartContextValue | null>(null)
