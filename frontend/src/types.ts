export interface Producto {
  id_producto: number
  nombre: string
  precio: string
  stock: number
  categoria: string
  descripcion: string
  imagen_url: string
}

export interface ProductoAdminInput {
  nombre: string
  precio: number
  stock: number
  categoria: string
  descripcion: string
  imagen_url: string
}

export const ESTADOS_PEDIDO = ['confirmado', 'enviado', 'entregado', 'cancelado'] as const
export type EstadoPedido = typeof ESTADOS_PEDIDO[number]

export function isEstadoPedido(value: string): value is EstadoPedido {
  return ESTADOS_PEDIDO.some((estado) => estado === value)
}

export interface ClientePedidoAdmin {
  id: number | null
  nombre: string | null
  email: string
  tipo: 'invitado' | 'cuenta'
}

export interface DetallePedidoAdmin {
  id_detalle: number
  id_producto: number
  nombre: string
  cantidad: number
  precio_unitario: string
}

export interface PedidoAdmin {
  id_pedido: number
  email: string
  total: string
  created_at: string
  estado: EstadoPedido
  cliente: ClientePedidoAdmin
  items: DetallePedidoAdmin[]
}

export interface ItemCarrito {
  productId: number
  quantity: number
}

export interface CartEntry {
  product: Producto
  quantity: number
}

export interface DetallePedido {
  id_detalle: number
  id_producto: number
  cantidad: number
  precio_unitario: string
}

export interface Pedido {
  id_pedido: number
  email: string
  total: string
  created_at: string
  items: DetallePedido[]
}

export interface DetallePedidoHistorial {
  id_detalle: number
  id_producto: number
  nombre: string
  cantidad: number
  precio_unitario: string
}

export interface PedidoHistorial {
  id_pedido: number
  created_at: string
  estado: string
  total: string
  items: DetallePedidoHistorial[]
}
