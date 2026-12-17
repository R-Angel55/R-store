import { randomUUID } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'

async function addProductToCart(page: Page, productName: string) {
  await page.goto('/catalogo')
  const product = page.locator('article').filter({ hasText: productName })
  await expect(product).toBeVisible()
  await product.getByRole('button', { name: 'Agregar al carrito' }).click()
  await page.getByRole('link', { name: /Carrito/ }).click()
  await expect(page.getByRole('heading', { name: 'Carrito' })).toBeVisible()
}

async function proceedToCheckout(page: Page) {
  await page.getByRole('link', { name: 'Continuar con la compra' }).click()
  await expect(page.getByRole('heading', { name: 'Finalizar compra' })).toBeVisible()
}

test('carga el catálogo y el buscador filtra productos', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'Explora el catálogo' })).toBeVisible()
  const catalog = page.getByRole('region', { name: 'Catálogo de productos' })
  await expect(catalog.getByRole('article')).toHaveCount(5)

  await page.getByRole('searchbox', { name: 'Buscar productos' }).fill('Mouse')

  await expect(catalog.getByRole('article')).toHaveCount(1)
  await expect(catalog.getByRole('heading', { name: 'Mouse Logitech MX' })).toBeVisible()
})

test('permite completar una compra como invitado y muestra confirmación', async ({ page }) => {
  await addProductToCart(page, 'Mouse Logitech MX')
  await proceedToCheckout(page)

  const email = `e2e-guest-${randomUUID()}@example.test`
  await page.getByLabel('Correo electrónico').fill(email)
  const orderResponse = page.waitForResponse((response) =>
    new URL(response.url()).pathname === '/pedidos' &&
    response.request().method() === 'POST')
  await page.getByRole('button', { name: 'Confirmar pedido' }).click()

  expect((await orderResponse).status()).toBe(201)
  await expect(page.getByText('Pedido confirmado', { exact: true })).toBeVisible()
  await expect(page.getByText(`Confirmación para ${email}`, { exact: true })).toBeVisible()
  await expect(page.getByText(/Tu pedido #\d+ se registró correctamente\./)).toBeVisible()
})

test('permite registrarse, comprar y ver el pedido en el historial', async ({ page }) => {
  const email = `e2e-customer-${randomUUID()}@example.test`
  const password = `E2E-${randomUUID()}!`
  await page.goto('/registro')
  await page.getByLabel('Nombre').fill('Cliente E2E')
  await page.getByLabel('Correo electrónico').fill(email)
  await page.getByLabel('Contraseña', { exact: true }).fill(password)
  await page.getByLabel('Confirmar contraseña').fill(password)
  await page.getByRole('button', { name: 'Registrarse' }).click()

  await expect(page).toHaveURL(/\/login$/)
  await page.getByLabel('Contraseña', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()
  await expect(page.getByRole('navigation', { name: 'Navegación principal' }))
    .toContainText('Cliente E2E')

  await addProductToCart(page, 'Teclado Mecánico RGB')
  await proceedToCheckout(page)
  await expect(page.getByText(email, { exact: true })).toBeVisible()

  const orderResponse = page.waitForResponse((response) =>
    new URL(response.url()).pathname === '/pedidos' &&
    response.request().method() === 'POST')
  await page.getByRole('button', { name: 'Confirmar pedido' }).click()
  expect((await orderResponse).status()).toBe(201)
  await expect(page.getByText('Pedido confirmado', { exact: true })).toBeVisible()

  await page.getByRole('link', { name: 'Mis pedidos' }).click()
  await expect(page.getByRole('heading', { name: 'Mis pedidos' })).toBeVisible()
  await expect(page.getByRole('heading', { name: /Pedido #\d+/ })).toBeVisible()
  await expect(page.getByText('Teclado Mecánico RGB')).toBeVisible()
  await expect(page.getByText('confirmado', { exact: true })).toBeVisible()
})

test('muestra falta de stock y conserva el carrito', async ({ page, request }) => {
  await addProductToCart(page, 'Laptop HP Pavilion')

  const stockResponse = await request.post('/pedidos', {
    data: {
      email: `e2e-stock-${randomUUID()}@example.test`,
      items: [{ productId: 1, quantity: 15 }],
    },
  })
  expect(stockResponse.status()).toBe(201)

  await proceedToCheckout(page)
  await page.getByLabel('Correo electrónico').fill(`e2e-retry-${randomUUID()}@example.test`)
  const orderResponse = page.waitForResponse((response) =>
    new URL(response.url()).pathname === '/pedidos' &&
    response.request().method() === 'POST')
  await page.getByRole('button', { name: 'Confirmar pedido' }).click()

  expect((await orderResponse).status()).toBe(409)
  await expect(page.getByRole('alert')).toContainText('No hay stock suficiente')
  await expect(page.getByText('Laptop HP Pavilion × 1')).toBeVisible()

  await page.getByRole('link', { name: 'Volver al carrito' }).click()
  await expect(page.getByText('1 producto en tu carrito')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Laptop HP Pavilion' })).toBeVisible()
})
