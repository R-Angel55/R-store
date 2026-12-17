import { isEstadoPedido } from '../types'
import type {
  DetallePedidoHistorial,
  EstadoPedido,
  ItemCarrito,
  Pedido,
  PedidoAdmin,
  PedidoHistorial,
  ProductoAdminInput,
  Producto,
} from '../types'

type ProductoResponse = Omit<Producto, 'precio'> & { precio: string | number }
type DetallePedidoResponse = Omit<Pedido['items'][number], 'precio_unitario'> & {
  precio_unitario: string | number
}
type PedidoResponse = Omit<Pedido, 'total' | 'items'> & {
  total: string | number
  items: DetallePedidoResponse[]
}
type DetallePedidoHistorialResponse = Omit<DetallePedidoHistorial, 'precio_unitario'> & {
  precio_unitario: string | number
}
type PedidoHistorialResponse = Omit<PedidoHistorial, 'total' | 'items'> & {
  total: string | number
  items: DetallePedidoHistorialResponse[]
}
type DetallePedidoAdminResponse = Omit<PedidoAdmin['items'][number], 'precio_unitario'> & {
  precio_unitario: string | number
}
type PedidoAdminResponse = Omit<PedidoAdmin, 'total' | 'items'> & {
  total: string | number
  items: DetallePedidoAdminResponse[]
}

export type ProductSortOrder = 'precio-asc' | 'precio-desc' | 'nombre'

export type AuthRole = 'cliente' | 'admin'

export interface AuthUser {
  id: number
  nombre: string
  email: string
  rol: AuthRole
  created_at: string
}

export interface AuthCredentials {
  email: string
  password: string
}

export interface RegistrationInput extends AuthCredentials {
  nombre: string
}

export interface ProductFilters {
  q?: string
  categoria?: string
  precioMin?: string
  precioMax?: string
  conStock?: boolean
  orden?: ProductSortOrder
}

export class ApiError extends Error {
  readonly status: number
  readonly productName?: string

  constructor(message: string, status: number, productName?: string) {
    super(message)
    this.status = status
    this.productName = productName
    this.name = 'ApiError'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isAuthUser(value: unknown): value is AuthUser {
  return (
    isRecord(value) &&
    typeof value.id === 'number' &&
    Number.isInteger(value.id) &&
    typeof value.nombre === 'string' &&
    typeof value.email === 'string' &&
    (value.rol === 'cliente' || value.rol === 'admin') &&
    typeof value.created_at === 'string'
  )
}

function readAuthUser(body: unknown): AuthUser {
  if (!isRecord(body) || !isAuthUser(body.user)) {
    throw new Error('La API devolvió un usuario con formato inválido.')
  }
  return body.user
}

function isProductoResponse(value: unknown): value is ProductoResponse {
  return (
    isRecord(value) &&
    typeof value.id_producto === 'number' &&
    Number.isInteger(value.id_producto) &&
    typeof value.nombre === 'string' &&
    (typeof value.precio === 'string' || typeof value.precio === 'number') &&
    Number.isFinite(Number(value.precio)) &&
    typeof value.stock === 'number' &&
    Number.isInteger(value.stock) &&
    typeof value.categoria === 'string' &&
    typeof value.descripcion === 'string' &&
    typeof value.imagen_url === 'string'
  )
}

function toProducto(product: ProductoResponse): Producto {
  return {
    id_producto: product.id_producto,
    nombre: product.nombre,
    precio: String(product.precio),
    stock: product.stock,
    categoria: product.categoria,
    descripcion: product.descripcion,
    imagen_url: product.imagen_url,
  }
}

function readProductoResponse(value: unknown): Producto {
  if (!isProductoResponse(value)) {
    throw new Error('La API devolvió un producto con formato inválido.')
  }
  return toProducto(value)
}

function isDetallePedidoResponse(value: unknown): value is DetallePedidoResponse {
  return (
    isRecord(value) &&
    typeof value.id_detalle === 'number' &&
    typeof value.id_producto === 'number' &&
    typeof value.cantidad === 'number' &&
    (typeof value.precio_unitario === 'string' || typeof value.precio_unitario === 'number')
  )
}

function isPedidoResponse(value: unknown): value is PedidoResponse {
  return (
    isRecord(value) &&
    typeof value.id_pedido === 'number' &&
    typeof value.email === 'string' &&
    (typeof value.total === 'string' || typeof value.total === 'number') &&
    Number.isFinite(Number(value.total)) &&
    typeof value.created_at === 'string' &&
    Array.isArray(value.items) &&
    value.items.every(isDetallePedidoResponse)
  )
}

function isDetallePedidoHistorialResponse(value: unknown): value is DetallePedidoHistorialResponse {
  return (
    isRecord(value) &&
    typeof value.id_detalle === 'number' &&
    Number.isInteger(value.id_detalle) &&
    typeof value.id_producto === 'number' &&
    typeof value.nombre === 'string' &&
    typeof value.cantidad === 'number' &&
    Number.isInteger(value.cantidad) &&
    (typeof value.precio_unitario === 'string' || typeof value.precio_unitario === 'number') &&
    Number.isFinite(Number(value.precio_unitario))
  )
}

function isPedidoHistorialResponse(value: unknown): value is PedidoHistorialResponse {
  return (
    isRecord(value) &&
    typeof value.id_pedido === 'number' &&
    Number.isInteger(value.id_pedido) &&
    typeof value.created_at === 'string' &&
    typeof value.estado === 'string' &&
    (typeof value.total === 'string' || typeof value.total === 'number') &&
    Array.isArray(value.items) &&
    value.items.every(isDetallePedidoHistorialResponse)
  )
}

function isClientePedidoAdmin(value: unknown): value is PedidoAdmin['cliente'] {
  return (
    isRecord(value) &&
    ((typeof value.id === 'number' && Number.isInteger(value.id)) || value.id === null) &&
    (typeof value.nombre === 'string' || value.nombre === null) &&
    typeof value.email === 'string' &&
    (value.tipo === 'invitado' || value.tipo === 'cuenta')
  )
}

function isDetallePedidoAdminResponse(value: unknown): value is DetallePedidoAdminResponse {
  return (
    isRecord(value) &&
    typeof value.id_detalle === 'number' &&
    Number.isInteger(value.id_detalle) &&
    typeof value.id_producto === 'number' &&
    Number.isInteger(value.id_producto) &&
    typeof value.nombre === 'string' &&
    typeof value.cantidad === 'number' &&
    Number.isInteger(value.cantidad) &&
    (typeof value.precio_unitario === 'string' || typeof value.precio_unitario === 'number') &&
    Number.isFinite(Number(value.precio_unitario))
  )
}

function isPedidoAdminResponse(value: unknown): value is PedidoAdminResponse {
  return (
    isRecord(value) &&
    typeof value.id_pedido === 'number' &&
    Number.isInteger(value.id_pedido) &&
    typeof value.email === 'string' &&
    (typeof value.total === 'string' || typeof value.total === 'number') &&
    Number.isFinite(Number(value.total)) &&
    typeof value.created_at === 'string' &&
    typeof value.estado === 'string' &&
    isEstadoPedido(value.estado) &&
    isClientePedidoAdmin(value.cliente) &&
    Array.isArray(value.items) &&
    value.items.every(isDetallePedidoAdminResponse)
  )
}

async function requestJson(path: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(path, { ...init, credentials: 'include' })
  const body: unknown = response.status === 204 ? null : await response.json()

  if (!response.ok) {
    const message = isRecord(body) && typeof body.error === 'string'
      ? body.error
      : `La solicitud falló (${response.status}).`
    const product = isRecord(body) && isRecord(body.product) ? body.product : null
    const productName = product && typeof product.nombre === 'string' ? product.nombre : undefined
    throw new ApiError(message, response.status, productName)
  }

  return body
}

export async function registerUser(input: RegistrationInput): Promise<AuthUser> {
  const body = await requestJson('/auth/registro', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  return readAuthUser(body)
}

export async function loginUser(input: AuthCredentials): Promise<AuthUser> {
  const body = await requestJson('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  return readAuthUser(body)
}

export async function getCurrentUser(signal?: AbortSignal): Promise<AuthUser | null> {
  try {
    const body = await requestJson('/auth/me', signal ? { signal } : undefined)
    return readAuthUser(body)
  } catch (cause: unknown) {
    if (cause instanceof ApiError && cause.status === 401) {
      return null
    }
    throw cause
  }
}

export async function logoutUser(): Promise<void> {
  await requestJson('/auth/logout', { method: 'POST' })
}

export async function getProducts(
  filters: ProductFilters = {},
  signal?: AbortSignal,
): Promise<Producto[]> {
  const params = new URLSearchParams()
  if (filters.q?.trim()) params.set('q', filters.q.trim())
  if (filters.categoria) params.set('categoria', filters.categoria)
  if (filters.precioMin) params.set('precioMin', filters.precioMin)
  if (filters.precioMax) params.set('precioMax', filters.precioMax)
  if (filters.conStock !== undefined) params.set('conStock', String(filters.conStock))
  if (filters.orden) params.set('orden', filters.orden)

  const query = params.toString()
  const path = query ? `/productos?${query}` : '/productos'
  const body = await requestJson(path, signal ? { signal } : undefined)
  if (!Array.isArray(body) || !body.every(isProductoResponse)) {
    throw new Error('La API devolvió un catálogo con formato inválido.')
  }

  return body.map(toProducto)
}

export async function getProduct(id: number, signal?: AbortSignal): Promise<Producto> {
  const body = await requestJson(`/productos/${id}`, signal ? { signal } : undefined)
  return readProductoResponse(body)
}

export async function createAdminProduct(input: ProductoAdminInput): Promise<Producto> {
  const body = await requestJson('/admin/productos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  return readProductoResponse(body)
}

export async function updateAdminProduct(
  id: number,
  input: ProductoAdminInput,
): Promise<Producto> {
  const body = await requestJson(`/admin/productos/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  return readProductoResponse(body)
}

export async function deleteAdminProduct(id: number): Promise<void> {
  await requestJson(`/admin/productos/${id}`, { method: 'DELETE' })
}

export async function getAdminOrders(signal?: AbortSignal): Promise<PedidoAdmin[]> {
  const body = await requestJson('/admin/pedidos', {
    headers: { Accept: 'application/json' },
    ...(signal ? { signal } : {}),
  })
  if (!isRecord(body) || !Array.isArray(body.orders) || !body.orders.every(isPedidoAdminResponse)) {
    throw new Error('La API devolvió una lista de pedidos administrativos con formato inválido.')
  }

  return body.orders.map((order) => ({
    ...order,
    total: String(order.total),
    items: order.items.map((item) => ({
      ...item,
      precio_unitario: String(item.precio_unitario),
    })),
  }))
}

export async function updateAdminOrderStatus(id: number, estado: EstadoPedido): Promise<void> {
  const body = await requestJson(`/admin/pedidos/${id}/estado`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ estado }),
  })
  if (
    !isRecord(body) ||
    !isRecord(body.order) ||
    body.order.id_pedido !== id ||
    body.order.estado !== estado
  ) {
    throw new Error('La API devolvió una actualización de estado con formato inválido.')
  }
}

export async function createOrder(input: {
  email?: string
  items: ItemCarrito[]
}): Promise<Pedido> {
  const body = await requestJson('/pedidos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })

  if (!isRecord(body) || !isPedidoResponse(body.order)) {
    throw new Error('La API devolvió un pedido con formato inválido.')
  }

  return {
    id_pedido: body.order.id_pedido,
    email: body.order.email,
    total: String(body.order.total),
    created_at: body.order.created_at,
    items: body.order.items.map((item) => ({
      id_detalle: item.id_detalle,
      id_producto: item.id_producto,
      cantidad: item.cantidad,
      precio_unitario: String(item.precio_unitario),
    })),
  }
}

export async function getMyOrders(signal?: AbortSignal): Promise<PedidoHistorial[]> {
  const body = await requestJson('/mis-pedidos', {
    headers: { Accept: 'application/json' },
    ...(signal ? { signal } : {}),
  })
  if (!isRecord(body) || !Array.isArray(body.orders) || !body.orders.every(isPedidoHistorialResponse)) {
    throw new Error('La API devolvió un historial de pedidos con formato inválido.')
  }

  return body.orders.map((order) => ({
    id_pedido: order.id_pedido,
    created_at: order.created_at,
    estado: order.estado,
    total: String(order.total),
    items: order.items.map((item) => ({
      id_detalle: item.id_detalle,
      id_producto: item.id_producto,
      nombre: item.nombre,
      cantidad: item.cantidad,
      precio_unitario: String(item.precio_unitario),
    })),
  }))
}
