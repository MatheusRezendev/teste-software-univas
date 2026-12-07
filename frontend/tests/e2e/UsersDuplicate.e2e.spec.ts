import { test, expect, emailUnico } from './support/fixtures'

test.describe('J07 — Email já cadastrado', () => {
  // DEFEITO (RF09 / J07): a tela exibe "Erro ao salvar usuário" em vez de
  // "Email já cadastrado".
  test.fail('exibe "Email já cadastrado" ao repetir um email', async ({ page, dados }) => {
    const email = emailUnico('j07')
    await dados.criarUsuario({ name: 'Primeiro J07', email })

    await page.goto('/users')
    await page.getByRole('button', { name: 'Adicionar Usuário' }).click()
    await page.getByLabel('Nome:').fill('Segundo J07')
    await page.getByLabel('Email:').fill(email)
    await page.getByRole('button', { name: 'Criar' }).click()

    await expect(page.getByText('Email já cadastrado')).toBeVisible()
  })
})
