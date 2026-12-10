import { expect, test } from '@playwright/test'
test('la aplicación monta el contenido en un navegador real', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('Iniciar sesión', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Usuario')).toBeVisible()
})
