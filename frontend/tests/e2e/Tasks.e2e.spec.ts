import { test, expect, unico, emailUnico } from './support/fixtures'

test.describe('J08 — Tarefa concluída', () => {
  // DEFEITOS: (1) RNF01 — o campo Status não está associado ao rótulo, e o teste
  // para nele; (2) API05 — a API aceita COMPLETED -> PENDING (ver integração).
  test.fail('recusa voltar uma tarefa concluída para pendente', async ({ page, dados }) => {
    const titulo = unico('tarefa j08')
    const usuario = await dados.criarUsuario({ name: 'Dono J08', email: emailUnico('j08') })
    const categoria = await dados.criarCategoria({ name: unico('j08') })
    await dados.criarTarefa({
      title: titulo,
      status: 'COMPLETED',
      userId: usuario.id,
      categoryId: categoria.id
    })

    await page.goto('/tasks')
    const linha = page.getByRole('row').filter({ hasText: titulo })
    await linha.getByRole('button', { name: 'Editar' }).click()
    await expect(page.getByLabel('Status:')).toBeVisible()
    await page.getByLabel('Status:').selectOption({ label: 'Pendente' })
    await page.getByRole('button', { name: 'Atualizar' }).click()

    await expect(page.getByText('Erro ao salvar tarefa')).toBeVisible()
    await page.reload()
    await expect(linha).toContainText('COMPLETED')
  })
})
