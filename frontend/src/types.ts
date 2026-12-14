export interface Producto {
  id_producto: number
  nombre: string
  precio: string
  stock: number
  categoria: string
  descripcion: string
  imagen_url: string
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
