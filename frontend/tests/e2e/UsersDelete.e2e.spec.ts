import { test, expect, emailUnico } from './support/fixtures'

test.describe('J04 — Exclusão de usuário', () => {
  test('remove o usuário ao confirmar, inclusive após recarregar', async ({ page, dados }) => {
    const email = emailUnico('j04')
    await dados.criarUsuario({ name: 'Excluir J04', email })

    await page.goto('/users')
    const linha = page.getByRole('row').filter({ hasText: email })
    page.once('dialog', (d) => d.accept())
    await linha.getByRole('button', { name: 'Excluir' }).click()

    await expect(linha).toBeHidden()

    await page.reload()
    // espera a lista carregar antes de verificar a ausência
    await expect(page.getByRole('button', { name: 'Adicionar Usuário' })).toBeVisible()
    await expect(linha).toBeHidden()
  })

  test('mantém o usuário quando a confirmação é cancelada', async ({ page, dados }) => {
    const email = emailUnico('j04')
    await dados.criarUsuario({ name: 'Manter J04', email })

    await page.goto('/users')
    const linha = page.getByRole('row').filter({ hasText: email })
    page.once('dialog', (d) => d.dismiss())
    await linha.getByRole('button', { name: 'Excluir' }).click()

    await expect(linha).toBeVisible()

    await page.reload()
    await expect(linha).toBeVisible()
  })
})
