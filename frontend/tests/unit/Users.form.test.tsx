import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, within, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Users from '../../src/components/Users'
import { api } from '../../src/services/api'

const usuarios = [
  { id: 'u1', name: 'Ana Souza', email: 'ana@email.com', createdAt: '2026-11-01T10:00:00.000Z', tasks: [] },
  { id: 'u2', name: 'Bruno Lima', email: 'bruno@email.com', createdAt: '2026-11-01T10:00:00.000Z', tasks: [] },
]

// Os rótulos podem terminar em ":"; a busca é pelo texto do rótulo
const campoNome = () => screen.getByLabelText(/^nome/i)
const campoEmail = () => screen.getByLabelText(/^email/i)
const botao = (name: string) => screen.getByRole('button', { name })

async function renderizar() {
  const user = userEvent.setup()
  render(<Users />)
  await screen.findByRole('cell', { name: 'Ana Souza' })
  return user
}

async function editar(user: ReturnType<typeof userEvent.setup>, nome: string) {
  const linha = screen.getByRole('cell', { name: nome }).closest('tr')!
  await user.click(within(linha).getByRole('button', { name: 'Editar' }))
}

describe('Users — formulário (RF04 a RF07)', () => {
  beforeEach(() => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: { success: true, count: 2, data: usuarios } })
  })

  // Sem globals do Vitest, o Testing Library não desmonta o componente sozinho
  afterEach(() => cleanup())

  it('abre o formulário com Nome, Email e o botão "Criar" (RF04)', async () => {
    const user = await renderizar()

    await user.click(botao('Adicionar Usuário'))

    expect(campoNome()).toHaveValue('')
    expect(campoEmail()).toHaveValue('')
    expect(botao('Criar')).toBeInTheDocument()
  })

  it('fecha o formulário ao clicar em "Cancelar" (RF05)', async () => {
    // Arrange
    const user = await renderizar()
    await user.click(botao('Adicionar Usuário'))

    // Act
    await user.click(botao('Cancelar'))

    // Assert
    expect(screen.queryByLabelText(/^nome/i)).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/^email/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Criar' })).not.toBeInTheDocument()
  })

  it('limpa os campos digitados ao cancelar (RF05)', async () => {
    // Arrange
    const user = await renderizar()
    await user.click(botao('Adicionar Usuário'))
    await user.type(campoNome(), 'Carla')
    await user.type(campoEmail(), 'carla@email.com')

    // Act: cancela e abre de novo
    await user.click(botao('Cancelar'))
    await user.click(botao('Adicionar Usuário'))

    // Assert
    expect(campoNome()).toHaveValue('')
    expect(campoEmail()).toHaveValue('')
  })

  it.each(usuarios)(
    'abre o formulário preenchido com os dados de $name e o botão "Atualizar" (RF06)',
    async ({ name, email }) => {
      const user = await renderizar()

      await editar(user, name)

      expect(campoNome()).toHaveValue(name)
      expect(campoEmail()).toHaveValue(email)
      expect(botao('Atualizar')).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Criar' })).not.toBeInTheDocument()
    },
  )

  it('volta ao formulário vazio com "Criar" depois de cancelar uma edição (RF05 / RF06)', async () => {
    // Arrange
    const user = await renderizar()
    await editar(user, 'Ana Souza')

    // Act
    await user.click(botao('Cancelar'))
    await user.click(botao('Adicionar Usuário'))

    // Assert
    expect(campoNome()).toHaveValue('')
    expect(campoEmail()).toHaveValue('')
    expect(botao('Criar')).toBeInTheDocument()
  })

  it.each([
    { campo: 'Nome', rotulo: /^nome/i, tipo: 'text' },
    { campo: 'Email', rotulo: /^email/i, tipo: 'email' },
  ])('associa o campo $campo ao seu rótulo (RF07)', async ({ rotulo, tipo }) => {
    const user = await renderizar()

    await user.click(botao('Adicionar Usuário'))

    expect(screen.getByLabelText(rotulo)).toHaveAttribute('type', tipo)
  })
})
