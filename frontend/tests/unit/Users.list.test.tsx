import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, within, cleanup } from '@testing-library/react'
import Users from '../../src/components/Users'
import { api } from '../../src/services/api'

const base = { createdAt: '2026-11-01T10:00:00.000Z' }

function listaComo(data: unknown[]) {
  vi.spyOn(api, 'get').mockResolvedValue({ data: { success: true, count: data.length, data } })
}

async function linhaDe(nome: string) {
  return (await screen.findByRole('cell', { name: nome })).closest('tr')!
}

describe('Users — carregamento e listagem (RF01 / RF02)', () => {
  // Sem globals do Vitest, o Testing Library não desmonta o componente sozinho
  afterEach(() => cleanup())

  it('exibe "Carregando usuários..." enquanto a lista é carregada (RF01)', () => {
    // Arrange: a requisição nunca termina
    vi.spyOn(api, 'get').mockReturnValue(new Promise(() => {}))

    // Act
    render(<Users />)

    // Assert
    expect(screen.getByText('Carregando usuários...')).toBeInTheDocument()
  })

  it('remove o texto de carregamento depois que a lista chega (RF01)', async () => {
    listaComo([{ ...base, id: 'u1', name: 'Ana Souza', email: 'ana@email.com', tasks: [] }])

    render(<Users />)

    await linhaDe('Ana Souza')
    expect(screen.queryByText('Carregando usuários...')).not.toBeInTheDocument()
  })

  it.each([
    { caso: 'lista de tarefas vazia', tasks: [], esperado: '0' },
    { caso: 'sem o campo tasks', tasks: undefined, esperado: '0' },
    { caso: 'duas tarefas', tasks: [{ id: 't1' }, { id: 't2' }], esperado: '2' },
  ])('mostra nome, email e quantidade de tarefas: $caso (RF02)', async ({ tasks, esperado }) => {
    // Arrange
    listaComo([{ ...base, id: 'u1', name: 'Ana Souza', email: 'ana@email.com', tasks }])

    // Act
    render(<Users />)

    // Assert
    const linha = await linhaDe('Ana Souza')
    expect(within(linha).getByRole('cell', { name: 'ana@email.com' })).toBeInTheDocument()
    expect(within(linha).getByRole('cell', { name: esperado })).toBeInTheDocument()
  })

  it('exibe uma linha para cada usuário (RF02)', async () => {
    // Arrange
    listaComo([
      { ...base, id: 'u1', name: 'Ana Souza', email: 'ana@email.com', tasks: [] },
      { ...base, id: 'u2', name: 'Bruno Lima', email: 'bruno@email.com', tasks: [{ id: 't1' }] },
    ])

    // Act
    render(<Users />)

    // Assert: cada dado fica na linha do seu usuário
    const ana = await linhaDe('Ana Souza')
    const bruno = await linhaDe('Bruno Lima')
    expect(within(ana).getByRole('cell', { name: '0' })).toBeInTheDocument()
    expect(within(bruno).getByRole('cell', { name: 'bruno@email.com' })).toBeInTheDocument()
    expect(within(bruno).getByRole('cell', { name: '1' })).toBeInTheDocument()
  })
})
