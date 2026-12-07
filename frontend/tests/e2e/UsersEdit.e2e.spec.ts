import { test, expect, unico, emailUnico } from './support/fixtures'

test.describe('J03 — Edição de usuário', () => {
  test('altera o nome pela tela; o novo nome permanece e o anterior some após recarregar', async ({
    page,
    dados
  }) => {
    const email = emailUnico('j03')
    const antigo = unico('Antigo J03')
    const novo = unico('Novo J03')
    await dados.criarUsuario({ name: antigo, email })

    await page.goto('/users')
    const linha = page.getByRole('row').filter({ hasText: email })
    await linha.getByRole('button', { name: 'Editar' }).click()
    await page.getByLabel('Nome:').fill(novo)
    await page.getByRole('button', { name: 'Atualizar' }).click()

    await expect(linha).toContainText(novo)
    await expect(page.getByText(antigo)).toBeHidden()

    await page.reload()
    await expect(linha).toContainText(novo)
    await expect(page.getByText(antigo)).toBeHidden()
  })
})
