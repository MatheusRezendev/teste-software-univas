import { test, expect, unico, emailUnico } from './support/fixtures'

test.describe('J05 — Cadastro, edição e exclusão de categoria', () => {
  // DEFEITO (RNF01): os rótulos da tela de Categorias não estão associados aos
  // campos, então Nome e Descrição não podem ser localizados por getByLabel.
  test.fail('cria uma categoria pela tela e ela permanece após recarregar', async ({
    page,
    dados
  }) => {
    const nome = unico('j05 criar')

    await page.goto('/categories')
    await page.getByRole('button', { name: 'Adicionar Categoria' }).click()
    await expect(page.getByLabel('Nome:')).toBeVisible()
    await page.getByLabel('Nome:').fill(nome)
    await page.getByLabel('Descrição:').fill('Criada pelo teste E2E')
    await page.getByRole('button', { name: 'Criar' }).click()
    // só registra para limpeza depois que o formulário fecha (POST concluído)
    await expect(page.getByRole('button', { name: 'Criar' })).toBeHidden()
    await dados.registrarCategoriaPorNome(nome)

    const linha = page.getByRole('row').filter({ hasText: nome })
    await expect(linha).toBeVisible()
    await page.reload()
    await expect(linha).toBeVisible()
  })

  // DEFEITO (RNF01): mesmo problema do cadastro.
  test.fail('edita o nome pela tela; o novo permanece e o anterior some', async ({
    page,
    dados
  }) => {
    const antigo = unico('j05 antigo')
    const novo = unico('j05 novo')
    await dados.criarCategoria({ name: antigo })

    await page.goto('/categories')
    await page
      .getByRole('row')
      .filter({ hasText: antigo })
      .getByRole('button', { name: 'Editar' })
      .click()
    await expect(page.getByLabel('Nome:')).toBeVisible()
    await page.getByLabel('Nome:').fill(novo)
    await page.getByRole('button', { name: 'Atualizar' }).click()

    await expect(page.getByRole('row').filter({ hasText: novo })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('row').filter({ hasText: novo })).toBeVisible()
    await expect(page.getByText(antigo)).toBeHidden()
  })

  test('remove a categoria ao confirmar, inclusive após recarregar', async ({ page, dados }) => {
    const nome = unico('j05 excluir')
    await dados.criarCategoria({ name: nome })

    await page.goto('/categories')
    const linha = page.getByRole('row').filter({ hasText: nome })
    page.once('dialog', (d) => d.accept())
    await linha.getByRole('button', { name: 'Excluir' }).click()

    await expect(linha).toBeHidden()
    await page.reload()
    await expect(page.getByRole('button', { name: 'Adicionar Categoria' })).toBeVisible()
    await expect(linha).toBeHidden()
  })

  test('mantém a categoria quando a confirmação é cancelada', async ({ page, dados }) => {
    const nome = unico('j05 manter')
    await dados.criarCategoria({ name: nome })

    await page.goto('/categories')
    const linha = page.getByRole('row').filter({ hasText: nome })
    page.once('dialog', (d) => d.dismiss())
    await linha.getByRole('button', { name: 'Excluir' }).click()

    await expect(linha).toBeVisible()
    await page.reload()
    await expect(linha).toBeVisible()
  })
})

test.describe('J06 — Categoria em uso', () => {
  test('exibe erro e mantém a categoria que possui tarefas', async ({ page, dados }) => {
    const nome = unico('j06 em uso')
    const usuario = await dados.criarUsuario({ name: 'Dono J06', email: emailUnico('j06') })
    const categoria = await dados.criarCategoria({ name: nome })
    await dados.criarTarefa({ title: unico('tarefa j06'), userId: usuario.id, categoryId: categoria.id })

    await page.goto('/categories')
    const linha = page.getByRole('row').filter({ hasText: nome })
    page.once('dialog', (d) => d.accept())
    await linha.getByRole('button', { name: 'Excluir' }).click()

    await expect(page.getByText('Erro ao excluir categoria')).toBeVisible()
    await expect(linha).toBeVisible()
    await page.reload()
    await expect(linha).toBeVisible()
  })
})
