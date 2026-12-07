# Relatório — Testes unitários com IA generativa

**Aluno(s):** Matheus Reginato Rezende
**Ferramenta de IA utilizada:** Claude Code
**Unidade testada:** `backend/src/utils/taskRules.ts` — RN01 (`canTransition`) e `backend/src/utils/normalize.ts` — RN03 (`normalizeName`)

## 1. Tabela de casos (elaborada antes de usar a IA)

Os valores esperados vêm de `docs/especificacao.md`, não da implementação.

### RN01 — `canTransition(from, to)`

| # | Entrada (from → to) | Resultado esperado | Técnica | Regra |
|---|---------------------|--------------------|---------|-------|
| 1 | PENDING → IN_PROGRESS | true | partição (transição permitida) | RN01 |
| 2 | PENDING → CANCELLED | true | partição (cancelar antes de iniciar) | RN01 |
| 3 | PENDING → COMPLETED | false | inválido (pula etapa) | RN01 |
| 4 | PENDING → PENDING | false | inválido (mesmo status) | RN01 |
| 5 | IN_PROGRESS → COMPLETED | true | partição | RN01 |
| 6 | IN_PROGRESS → CANCELLED | true | partição | RN01 |
| 7 | IN_PROGRESS → PENDING | false | inválido (volta atrás) | RN01 |
| 8 | IN_PROGRESS → IN_PROGRESS | false | inválido (mesmo status) | RN01 |
| 9–12 | COMPLETED → cada um dos 4 status | false | inválido (status final) | RN01 |
| 13–16 | CANCELLED → cada um dos 4 status | false | inválido (status final) | RN01 |

### RN03 — `normalizeName(name)`

| # | Entrada | Resultado esperado | Técnica | Regra |
|---|---------|--------------------|---------|-------|
| 1 | `"  Ana  "` | `"ana"` | partição (trim) | RN03.1 |
| 2 | `"\t\nAna\n\t"` | `"ana"` | partição (trim de tab/quebra de linha) | RN03.1 |
| 3 | `"ANA MARIA"` | `"ana maria"` | partição (minúsculas) | RN03.3 |
| 4 | `"Ana Maria"` | `"ana maria"` | valor-limite (1 espaço, nada a colapsar) | RN03.2 |
| 5 | `"Ana  Maria"` | `"ana maria"` | valor-limite (2 espaços) | RN03.2 |
| 6 | `"Ana     Maria"` | `"ana maria"` | partição (vários espaços) | RN03.2 |
| 7 | `"Ana\tMaria"` | `"ana maria"` | partição (tabulação) | RN03.2 |
| 8 | `"Ana\nMaria"` | `"ana maria"` | partição (quebra de linha) | RN03.2 |
| 9 | `"Ana \t\n Maria"` | `"ana maria"` | partição (mistura de espaços em branco) | RN03.2 |
| 10 | `"  Trabalho   da  Faculdade "` | `"trabalho da faculdade"` | exemplo da especificação | RN03 |
| 11 | `""` | `""` | valor-limite (vazio) | RN03 |
| 12 | `" \t\n "` | `""` | valor-limite (só espaços em branco) | RN03 |
| 13 | `"Trabalho   da Faculdade"` vs `"  trabalho da\tFACULDADE "` | mesmo resultado | duplicidade | RN03 |
| 14 | `"Trabalho"` vs `"Estudo"` | resultados diferentes | duplicidade (negativo) | RN03 |

## 2. Prompt utilizado

```
Contexto: funções canTransition (backend/src/utils/taskRules.ts, regra RN01) e
normalizeName (backend/src/utils/normalize.ts, regra RN03) de docs/especificacao.md.
Use a implementação apenas para conhecer a assinatura das funções.

Tarefa: escreva testes unitários em backend/tests/unit/taskRules.test.ts e
backend/tests/unit/normalize.test.ts.

Casos obrigatóriosvalidei: as tabelas da seção 1 deste relatório.

Restrições: siga o AGENTS.md. Não altere src/. Se um teste que segue a
especificação falhar, não o ajuste: marque com it.fails e um comentário com a regra violada.

Saída: execute npm test e liste cada teste com o caso da tabela que ele verifica.
```

## 3. Revisão do teste gerado

| Problema encontrado no teste gerado | Ajuste solicitado ou realizado |
|-------------------------------------|--------------------------------|
| O agente leu a implementação de `canTransition` e `normalizeName` ao inspecionar os arquivos (risco de teste-espelho). | Valores esperados conferidos contra `docs/especificacao.md`; nenhum foi copiado do código. Foi isso que expôs o defeito de `PENDING → CANCELLED`. |
| O caso `PENDING → CANCELLED` (falha pela especificação) não pode ficar dentro do `it.each`, pois `it.fails` se aplicaria à tabela inteira. | Caso isolado em um `it.fails` próprio, com comentário da regra violada (RN01); valor esperado mantido (`true`), sem ajuste para passar. |
| Os nomes dos testes de tabela (`... retorna true/false`) descrevem o resultado, não o comportamento esperado em português como pede o `AGENTS.md`. | Não ajustado: os nomes de `taskRules.test.ts` seguem a tabela da especificação e estão rastreáveis a cada caso. Candidato a reescrita se o professor exigir. |
| Os 6 mutantes sobreviventes em `taskRules.ts:5` poderiam sugerir testes faltando. | Analisados: guard redundante (mutantes equivalentes), nenhum caso novo necessário. |

## 4. Resultados

- Testes criados: 33 (RN01: 15 + 1 `it.fails`; RN03: 14; RN02 já existente: 3 — total do projeto) | aprovados: 32 | reprovados: 0 (1 falha esperada, `it.fails`)
- Cobertura de linhas da unidade: 100 % (`src/utils`: 6/6 linhas, 13/13 branches)
- Score de mutação (backend): 87,23 % total — `categoryRules.ts` 100 %, `normalize.ts` 100 %, `taskRules.ts` 83,78 % (31 mortos, 6 sobreviventes)

**Mutantes sobreviventes (6, todos em `taskRules.ts:5`):** o guard
`if (from === 'COMPLETED' || from === 'CANCELLED') return false` é redundante: sem ele, as
linhas seguintes já retornam `false` para esses status. Remover ou alterar o guard não muda
nenhum resultado observável, logo são **mutantes equivalentes** e nenhum caso novo os mata.

## 5. Defeitos encontrados (divergências entre especificação e código)

| Regra | Comportamento especificado | Comportamento observado | Teste que evidencia |
|-------|----------------------------|-------------------------|---------------------|
| RN01 | `PENDING → CANCELLED` é permitido ("uma tarefa pendente pode ser cancelada antes de ser iniciada") | `canTransition('PENDING', 'CANCELLED')` retorna `false` | `taskRules.test.ts` › `it.fails('permite cancelar uma tarefa pendente (PENDING -> CANCELLED)')` |

---

# Parte 2 — Testes de integração com IA generativa

**Unidades testadas:** backend API03, API04 e API05 (+ API02, caso criado pela sabotagem);
frontend RF08 e RF09 (componente `Users`).

## 1. Tabela de casos (a partir de `docs/especificacao.md`)

### Backend (Supertest + PostgreSQL de teste `teste_software_test_db`)

| # | Estado inicial | Requisição | Resposta esperada | Efeito no banco | Regra |
|---|----------------|------------|-------------------|-----------------|-------|
| 1 | categoria sem tarefas | `DELETE /api/categories/:id` | 200 | categoria removida | API03 |
| 2 | categoria com 1 tarefa (valor-limite) | `DELETE /api/categories/:id` | 400 | categoria e tarefa mantidas | API03 / RN02 |
| 3 | 1 categoria qualquer | `DELETE /api/categories/inexistente` | 404 | nenhum (count = 1) | API03 |
| 4 | banco vazio | `POST /api/categories` `{name:"Estudo"}` | 201 | categoria criada (count = 1) | API04 |
| 5 | existe `trabalho` | `POST` `{name:"Estudo"}` | 201 | count = 2 | API04 |
| 6 | existe `trabalho` | `POST` `{name:"trabalho"}` | 409 | nenhuma criada (count = 1) | API04 |
| 7 | existe `" trabalho "` | `POST` `{name:"Trabalho"}` | 409 | nenhuma criada (count = 1) | API04 / RN03 |
| 8 | existe `trabalho da faculdade` | `POST` `{name:"  Trabalho   da\tFaculdade "}` | 409 | nenhuma criada (count = 1) | API04 / RN03 |
| 9–12 | tarefa em `PENDING`, `IN_PROGRESS`, `IN_PROGRESS`, `PENDING` | `PUT /api/tasks/:id` com `IN_PROGRESS`, `COMPLETED`, `CANCELLED`, `CANCELLED` | 200 | novo status gravado | API05 / RN01 |
| 13–16 | tarefa em `COMPLETED`, `CANCELLED`, `PENDING`, `IN_PROGRESS` | `PUT` com `PENDING`, `IN_PROGRESS`, `COMPLETED`, `PENDING` | 400 | tarefa inalterada (status e `updatedAt`) | API05 / RN04 |
| 17 | banco vazio | `PUT /api/tasks/inexistente` | 404 | nenhum | API05 |
| 18 | Ana com 1 tarefa, Bruno sem tarefas | `GET /api/users` | 200, `count` 2, `tasks` com 1 item / `[]` | nenhum | API02 (novo, sabotagem S3) |

### Frontend (Testing Library + MSW)

| # | Estado inicial (handler MSW) | Ação do usuário | Resultado esperado | Requisição verificada | Regra |
|---|------------------------------|-----------------|--------------------|-----------------------|-------|
| 1 | `GET` vazio; após `POST` (201) passa a devolver o novo usuário | Adicionar Usuário → Nome, Email → Criar | formulário fechado; lista recarregada mostra o usuário | corpo do `POST` = `{name, email}` digitados | RF08 / API01 |
| 2 | `POST` responde 409 | idem | mensagem "Email já cadastrado" | — | RF09 |
| 3 | `POST` responde 409 | idem | formulário aberto com Nome e Email preenchidos | — | RF09 |

## 2. Prompts utilizados

```
Contexto: rotas DELETE /api/categories/:id, POST /api/categories e PUT /api/tasks/:id,
contratos API03, API04 e API05 e regras RN01–RN04 de docs/especificacao.md.
Tarefa: escreva testes de integração em backend/tests/integration/categories.int.test.ts
e backend/tests/integration/tasks.int.test.ts.
Casos obrigatórios (definidos por mim): tabela "Backend" da seção 1 (casos 1–17).
Restrições: siga o AGENTS.md (seção Testes de integração). Use request(app) e os helpers
de helpers/db.ts. Não use vi.mock. Não altere src/.
Saída: execute npm run test:integration e relacione cada teste a uma linha da tabela.
```

```
Contexto: componente Users (frontend/src/components/Users.tsx), requisitos RF08 e RF09
e contrato API01 de docs/especificacao.md.
Tarefa: escreva testes de integração em frontend/tests/integration/Users.create.int.test.tsx.
Casos obrigatórios (definidos por mim): tabela "Frontend" da seção 1.
Restrições: siga o AGENTS.md (seção Testes de integração). Simule a API com MSW no
formato do contrato ({ success, data }); não use vi.spyOn(api). Verifique o corpo do POST.
Não altere src/.
Saída: execute npm run test:integration e relacione cada teste a uma linha da tabela.
```

## 3. Revisão do teste gerado

| Problema encontrado no teste gerado | Ajuste solicitado ou realizado |
|-------------------------------------|--------------------------------|
| Frontend: `getByLabelText('Nome')` não encontrava o campo, pois o rótulo é `"Nome:"` (com dois-pontos). | Localizador trocado por `/^nome/i` e `/^email/i`. Só o localizador mudou, nenhuma asserção. |
| Frontend: sem `globals` no Vitest, o Testing Library não desmontava o componente entre testes e o render do RF08 vazava para o RF09. | `afterEach(() => cleanup())` no arquivo de teste. |
| Frontend: o teste do RF09 verificava mensagem e formulário juntos; com a mensagem errada (defeito), a verificação do formulário nem rodava. | Separado em dois testes: mensagem (`it.fails`) e formulário aberto (passa). O segundo espera a tela reagir ao 409 antes de verificar, para não passar antes da resposta. |
| Backend: `PENDING → CANCELLED` foi escrito como `it.fails` supondo o defeito da unidade `canTransition`, mas a API não aplica a RN01 e aceitou a transição. | Movido para a tabela de transições aceitas (teste normal). Defeito real registrado na seção 5. |
| Frontend: o handler de 409 do MSW poderia ter a mensagem da especificação no corpo e esconder o defeito do RF09. | Corpo do 409 usa uma mensagem neutra (`email already registered`) no formato do contrato, para que só o componente produza "Email já cadastrado". |
| Teste novo de API02 falhou sem sabotagem (`seedUserAndCategory` não importado). | Import corrigido; reexecutado sem sabotagem (passa) e com S3 (falha). |

## 4. Resultados

- Backend (`npm run test:integration`): 20 testes, 12 aprovados, 8 falhas esperadas (`it.fails`), 0 reprovados.
- Frontend (`npm run test:integration`): 4 testes, 3 aprovados, 1 falha esperada (`it.fails`), 0 reprovados.
- Testes unitários do backend continuam passando (`npm test`: 32 aprovados, 1 falha esperada).

### Sabotagem controlada (uma por vez, desfeita com `git restore src/`)

| # | Sabotagem | Arquivo | Regra | Detectada? | Teste que falhou |
|---|-----------|---------|-------|------------|------------------|
| S1 | Remover a checagem `canDeleteCategory` | `categoryController.ts` | API03 | Sim | `recusa excluir uma categoria com uma tarefa, responde 400 e mantém categoria e tarefa` |
| S2 | Trocar 409 por 400 | `userController.ts` | API01 | Sim | `responde 409 ao repetir um email já cadastrado` |
| S3 | Remover `include: { tasks }` de `getUsers` | `userController.ts` | API02 | **Não** na 1ª rodada → novo caso 18. Sim após o caso novo | `GET /api/users (API02) › responde 200 com count e cada usuário com sua lista tasks` |
| S4 | Remover `fetchUsers()` após salvar | `Users.tsx` | RF08 | Sim | `envia os dados digitados, fecha o formulário e exibe o novo usuário na lista recarregada (RF08)` |

## 5. Defeitos encontrados (divergências entre especificação e código)

| Regra | Comportamento especificado | Comportamento observado | Teste que evidencia |
|-------|----------------------------|-------------------------|---------------------|
| API03 | Categoria inexistente: `404` | `500` | `categories.int.test.ts` › `it.fails('responde 404 para uma categoria inexistente')` |
| API04 / RN03 | Nome que coincide após normalização: `409`, nenhuma categoria criada | `201` e categoria duplicada gravada (só nomes idênticos dão 409) | `categories.int.test.ts` › `it.fails.each(... nome normalizado já existe ...)` (2 casos) |
| API05 / RN04 | Transição proibida pela RN01: `400`, tarefa inalterada | `200` e o novo status é gravado (ex.: `COMPLETED → PENDING`) | `tasks.int.test.ts` › `it.fails.each('recusa $de -> $para ...')` (4 casos) |
| API05 | Tarefa inexistente: `404` | `500` | `tasks.int.test.ts` › `it.fails('responde 404 para uma tarefa inexistente')` |
| RF09 | 409 ao criar usuário exibe "Email já cadastrado" | exibe "Erro ao salvar usuário" | `Users.create.int.test.tsx` › `it.fails('exibe a mensagem "Email já cadastrado"')` |

Observação: na API, `PENDING → CANCELLED` é aceito (como a especificação manda), ao contrário da
unidade `canTransition`. Pelo comportamento observado, a API não aplica a RN01, o que esconde esse defeito da unidade e
expõe o defeito mais grave da RN04.

---

# Parte 3 — Testes unitários do frontend com IA generativa

**Unidade testada:** componente `Users` (`frontend/src/components/Users.tsx`) — RF01, RF02,
RF04, RF05, RF06 e RF07 (RF03 é o teste de referência).

## 1. Tabela de casos (a partir de `docs/especificacao.md`)

| # | Preparação (mock de `api.get`) | Ação do usuário | Resultado esperado | Técnica | Regra |
|---|--------------------------------|-----------------|--------------------|---------|-------|
| 1 | promessa que nunca resolve | — | "Carregando usuários..." visível | estado intermediário | RF01 |
| 2 | 1 usuário | — | texto de carregamento some | transição | RF01 |
| 3 | usuário com `tasks: []` | — | linha com nome, email e `0` | valor-limite | RF02 |
| 4 | usuário sem o campo `tasks` | — | linha com `0` | inválido / ausente | RF02 |
| 5 | usuário com 2 tarefas | — | linha com `2` | partição | RF02 |
| 6 | 2 usuários | — | cada dado na linha do seu usuário | partição | RF02 |
| 7 | 2 usuários | clicar "Adicionar Usuário" | Nome e Email vazios e botão "Criar" | partição | RF04 |
| 8 | 2 usuários | abrir → "Cancelar" | formulário fechado | partição | RF05 |
| 9 | 2 usuários | abrir → digitar → "Cancelar" → abrir | campos limpos | partição | RF05 |
| 10–11 | 2 usuários | "Editar" na linha de cada um | campos com os dados da linha; botão "Atualizar" | partição (1ª e 2ª linha) | RF06 |
| 12 | 2 usuários | "Editar" → "Cancelar" → "Adicionar Usuário" | campos vazios e botão "Criar" | transição entre modos | RF05 / RF06 |
| 13–14 | 2 usuários | abrir formulário | Nome e Email localizáveis pelo rótulo | acessibilidade | RF07 |

## 2. Prompt utilizado

```
Contexto: componente frontend/src/components/Users.tsx, requisitos RF01, RF02, RF04,
RF05, RF06 e RF07 de docs/especificacao.md.
Tarefa: escreva testes em frontend/tests/unit/Users.list.test.tsx (RF01, RF02) e
frontend/tests/unit/Users.form.test.tsx (RF04 a RF07).
Casos obrigatórios (definidos por mim): a tabela da seção 1.
Restrições: siga o AGENTS.md. Use getByRole ou getByLabelText e userEvent; substitua a
API com vi.spyOn(api, ...). Não altere src/. Se algum teste não puder passar sem alterar
src/, interrompa e explique o motivo.
Saída: execute npm test e relacione cada teste a uma linha da tabela.
```

## 3. Revisão do teste gerado

| Problema encontrado no teste gerado | Ajuste solicitado ou realizado |
|-------------------------------------|--------------------------------|
| Risco de busca exata por rótulo falhar, pois os rótulos terminam em ":" (visto na Parte 2). | Localizadores por regex (`/^nome/i`, `/^email/i`). |
| Sem `globals` no Vitest, o componente não é desmontado entre testes. | `afterEach(() => cleanup())` nos dois arquivos. |
| Procurar a quantidade de tarefas por texto na página toda poderia casar com outro elemento. | Busca da célula (`getByRole('cell')`) dentro da linha do usuário. |
| Os testes usam `closest('tr')` para chegar à linha, um acesso à estrutura do HTML. | Mantido: mesmo padrão do teste de referência de RF02 do professor. |

## 4. Resultados

- Testes novos: 14, todos aprovados. Suíte do frontend (`npm test`): 19 testes, 18 aprovados, 1 falha esperada (`it.fails` do RF09, Parte 2), 0 reprovados.
- Cobertura de linhas de `Users.tsx` só com os testes unitários: 66,66 % (36/54; branches 71,42 %). O que fica de fora é envio e exclusão (linhas 56–69, 80–86 e 173), fora dos requisitos desta parte; o envio é coberto pela integração (RF08/RF09).

### Sabotagem 

| # | Sabotagem em `Users.tsx` | Regra | Detectada? | Testes que falharam |
|---|--------------------------|-------|------------|---------------------|
| S1 | Remover `setShowForm(false)` de `handleCancel` | RF05 | Sim | `fecha o formulário ao clicar em "Cancelar"` |
| S2 | Trocar "Criar" por "Salvar" | RF04 | Sim | 4: RF04, RF05/RF06 e 2 de integração (RF08, RF09) |
| S3 | Trocar `user.tasks?.length \|\| 0` por `1` | RF02 | Sim | 5: 4 casos de RF02 e 1 de integração |
| S4 | Alterar a mensagem de erro de carregamento | RF03 | Sim | `exibe mensagem de erro quando a API falha` |

## 5. Defeitos encontrados (divergências entre especificação e código)

Nenhum em RF01, RF02, RF04, RF05, RF06 e RF07.

---

# Parte 4 — Testes E2E (Playwright) com IA generativa

**Jornadas:** J03, J04, J05, J06 (obrigatórias), J07 e J08 (complementares). J01 e J02 são os
testes de referência. Aplicação completa em `docker compose`.

## 1. Tabela de casos (a partir de `docs/especificacao.md`)

| # | Jornada | Preparação (API) | Passos do usuário | Resultado visível | Após recarregar |
|---|---------|------------------|-------------------|-------------------|-----------------|
| 1 | J03 | usuário com nome e email únicos | Editar → alterar nome → Atualizar | linha com o novo nome; anterior some | idem |
| 2 | J04 | usuário único | Excluir → confirmar | linha removida | usuário não aparece |
| 3 | J04 (alternativa) | usuário único | Excluir → cancelar | linha permanece | usuário aparece |
| 4 | J05 | — | Adicionar Categoria → Nome, Descrição → Criar | formulário fecha; linha aparece | categoria aparece |
| 5 | J05 | categoria única | Editar → alterar nome → Atualizar | novo nome | novo aparece; anterior não |
| 6 | J05 | categoria única | Excluir → confirmar | linha removida | categoria não aparece |
| 7 | J05 (alternativa) | categoria única | Excluir → cancelar | linha permanece | categoria aparece |
| 8 | J06 | usuário, categoria e 1 tarefa | Excluir → confirmar | mensagem de erro; linha permanece | categoria aparece |
| 9 | J07 | usuário com email X | cadastrar outro com email X | "Email já cadastrado" | — |
| 10 | J08 | tarefa `COMPLETED` | Editar → Status "Pendente" → Atualizar | alteração recusada | status `COMPLETED` |

## 2. Prompt utilizado

```
Contexto: jornadas J03 a J08 de docs/especificacao.md. A aplicação está em execução
(docker compose).
Tarefa: escreva os testes E2E em frontend/tests/e2e/ (UsersEdit, UsersDelete,
UsersDuplicate, Categories e Tasks .e2e.spec.ts).
Casos obrigatórios (definidos por mim): a tabela da seção 1.
Restrições: siga o AGENTS.md (seção Testes E2E). Use a fixture dados, getByRole/getByLabel
e page.once('dialog'). Sem waitForTimeout. Não altere src/ nem a configuração. Teste que
segue a jornada e falha por defeito é marcado com test.fail().
Saída: execute npm run test:e2e e relacione cada teste a uma linha da tabela.
```

## 3. Revisão do teste gerado

| Problema ou risco na escrita do teste | Ajuste realizado |
|----------------------------------------|------------------|
| Verificar ausência logo após `reload()` passaria com a lista ainda carregando (falso positivo). | Antes de verificar a ausência, o teste espera o botão "Adicionar ..." (só aparece após o carregamento). |
| Em `test.fail()`, esperar um rótulo inexistente com `fill` estouraria o tempo do teste (timeout não conta como falha esperada). | `expect(getByLabel(...)).toBeVisible()` antes de preencher, falhando na asserção. |
| Telas de Categorias e Tarefas sem rótulos associados: daria para contornar com seletor por posição. | Não contornado: mantido `getByLabel`, teste marcado com `test.fail()` e defeito registrado. Efeito colateral: o restante dessas jornadas (J05 criar/editar e J08) não é exercitado até o defeito ser corrigido. |
| No teste de referência J02 (do professor), `registrarUsuarioPorEmail` roda logo após o clique, antes de o `POST` terminar: o usuário criado não é excluído e se acumula no banco. | Não alterado (arquivo de referência). Os testes novos criam os dados pela API; no cadastro de categoria (J05), o registro para limpeza foi movido para depois de o formulário fechar. |

## 4. Resultados

- `npm run test:e2e`: 14 testes (4 de referência e 10 novos); 10 passam, 4 falhas esperadas (`test.fail`), 0 reprovados.
- Estabilidade (`npx playwright test --repeat-each=5`): 70 execuções, 0 falhas inesperadas.

### Sabotagem controlada (uma por vez, desfeita com `git restore`)

| # | Sabotagem | Arquivo | Jornada | Detectada? | Teste que falhou |
|---|-----------|---------|---------|------------|------------------|
| S1 | Remover `fetchUsers()` após salvar | `Users.tsx` | J02, J03 | Sim | os dois testes de J02 e J03 |
| S2 | Trocar o texto do link "Categorias" | `App.tsx` | J01 | Sim | `leva do Dashboard à tela de Categorias` |
| S3 | Ignorar o resultado do `window.confirm` | `Users.tsx` | J04 (alternativa) | Sim | `mantém o usuário quando a confirmação é cancelada` |
| S4 | Remover a checagem `canDeleteCategory` | `categoryController.ts` | J06 | Sim | `exibe erro e mantém a categoria que possui tarefas` |

## 5. Defeitos encontrados (divergências entre especificação e aplicação)

| Regra | Comportamento especificado | Comportamento observado | Teste que evidencia |
|-------|----------------------------|-------------------------|---------------------|
| RNF01 (Categorias) | campos localizáveis pelo rótulo | `<label>` sem associação com o campo | `Categories.e2e.spec.ts`, cadastro e edição (J05) |
| RNF01 (Tarefas) | campos localizáveis pelo rótulo | idem | `Tasks.e2e.spec.ts` (J08) |
| RF09 / J07 | "Email já cadastrado" | "Erro ao salvar usuário" | `UsersDuplicate.e2e.spec.ts` |

A recusa de `COMPLETED → PENDING` (J08 / API05) não chega a ser exercitada aqui por causa do
RNF01; o defeito da API já está registrado na Parte 2.
