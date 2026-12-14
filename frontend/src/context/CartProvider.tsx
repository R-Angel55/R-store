import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { CartContext, type CartContextValue } from './CartContext'
import type { CartEntry, Producto } from '../types'

const STORAGE_KEY = 'rstore-cart'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isStoredProduct(value: unknown): value is Producto {
  return (
    isRecord(value) &&
    typeof value.id_producto === 'number' &&
    Number.isSafeInteger(value.id_producto) &&
    value.id_producto > 0 &&
    typeof value.nombre === 'string' &&
    typeof value.precio === 'string' &&
    Number.isFinite(Number(value.precio)) &&
    Number(value.precio) > 0 &&
    typeof value.stock === 'number' &&
    Number.isSafeInteger(value.stock) &&
    value.stock >= 0 &&
    typeof value.categoria === 'string' &&
    typeof value.descripcion === 'string' &&
    typeof value.imagen_url === 'string'
  )
}

function isCartEntry(value: unknown): value is CartEntry {
  return (
    isRecord(value) &&
    isStoredProduct(value.product) &&
    typeof value.quantity === 'number' &&
    Number.isSafeInteger(value.quantity) &&
    value.quantity > 0 &&
    value.quantity <= value.product.stock
  )
}

function readStoredCart(): CartEntry[] {
  let stored: string | null
  try {
    stored = window.localStorage.getItem(STORAGE_KEY)
  } catch (error) {
    console.error('No se pudo leer el carrito guardado.', error)
    return []
  }

  if (!stored) return []

  let parsed: unknown
  try {
    parsed = JSON.parse(stored)
  } catch (error) {
    console.error('El carrito guardado no contiene JSON válido.', error)
    return []
  }

  if (!Array.isArray(parsed)) return []

  const entries = new Map<number, CartEntry>()
  for (const value of parsed) {
    if (!isCartEntry(value)) continue

    const productId = value.product.id_producto
    const previous = entries.get(productId)
    const quantity = Math.min(value.product.stock, (previous?.quantity ?? 0) + value.quantity)
    entries.set(productId, { product: value.product, quantity })
  }

  return [...entries.values()]
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartEntry[]>(readStoredCart)

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch (error) {
      console.error('No se pudo guardar el carrito en este navegador.', error)
    }
  }, [items])

  const addItem = useCallback((product: Producto, quantity = 1): boolean => {
    if (!Number.isSafeInteger(quantity) || quantity < 1 || product.stock < 1) return false

    const existing = items.find((item) => item.product.id_producto === product.id_producto)
    const nextQuantity = (existing?.quantity ?? 0) + quantity
    if (nextQuantity > product.stock) return false

    setItems(existing
      ? items.map((item) => item.product.id_producto === product.id_producto
          ? { product, quantity: nextQuantity }
          : item)
      : [...items, { product, quantity }])
    return true
  }, [items])

  const updateQuantity = useCallback((productId: number, quantity: number): boolean => {
    const entry = items.find((item) => item.product.id_producto === productId)
    if (
      !entry ||
      !Number.isSafeInteger(quantity) ||
      quantity < 1 ||
      quantity > entry.product.stock
    ) {
      return false
    }

    setItems(items.map((item) => item.product.id_producto === productId
      ? { ...item, quantity }
      : item))
    return true
  }, [items])

  const removeItem = useCallback((productId: number) => {
    setItems(items.filter((item) => item.product.id_producto !== productId))
  }, [items])

  const clearCart = useCallback(() => setItems([]), [])

  const value = useMemo<CartContextValue>(() => {
    const itemCount = items.reduce((count, item) => count + item.quantity, 0)
    const subtotal = items.reduce(
      (amount, item) => amount + Math.round(Number(item.product.precio) * 100) * item.quantity,
      0,
    ) / 100

    return {
      items,
      itemCount,
      subtotal,
      total: subtotal,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }
  }, [items, addItem, updateQuantity, removeItem, clearCart])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
