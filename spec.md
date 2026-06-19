# Technical Specification (Spec Kit) - Research Agent

## 1. Princípios do Produto
- **Objetivo Principal:** Um agente autônomo focado em pesquisas profundas (Deep Research) que pode operar por horas ("overnight") coletando, processando e sumarizando grandes volumes de dados.
- **Interatividade (Steerability):** O usuário nunca perde o controle. Mesmo em modo autônomo, o usuário pode intervir, adicionar direcionamentos (steering) e ajustar a pesquisa em tempo real.
- **Resiliência:** O sistema deve estar preparado para falhas (crash recovery). Nenhum dado pesquisado deve ser perdido se a conexão cair ou a API falhar.

## 2. Decisões Arquiteturais e Stack
- **Linguagem:** TypeScript (Node.js) - Escolhido pela forte tipagem e ecossistema assíncrono.
- **TUI (Text-based User Interface):** Para resolver o problema de logs não-bloqueantes no terminal, usaremos a biblioteca `ink` (que permite escrever UIs de terminal usando componentes React). Isso garante que o input do usuário fique fixo embaixo, enquanto os logs e respostas dos agentes rolam em cima.
- **LLM Provider:** API da Vultr (compatível com o formato OpenAI, usando a chave fornecida).
- **Banco de Dados (Estado Local):** SQLite (via `better-sqlite3`) ou JSONL. Isso garantirá que todos os nós da pesquisa sejam salvos em disco instantaneamente.

## 3. Arquitetura do Sistema (Planner-Executor-Publisher)
O sistema operará de forma Orientada a Eventos (Event-Driven):

1. **Planner Agent:** 
   - Recebe o *prompt* do usuário.
   - Gera um plano de pesquisa contendo múltiplas sub-buscas.
   - Atualiza o plano caso receba eventos de "interrupção/steering" da interface (TUI).
2. **Executor Agents (Pool de Workers):**
   - Pegam tarefas geradas pelo Planner.
   - Fazem chamadas em paralelo (usando `Promise.all` ou filas de concorrência controlada) para raspar a web.
   - Salvam o resultado cru no banco de dados local.
3. **Publisher Agent (Sintetizador):**
   - Acionado ao fim da pesquisa.
   - Utiliza Map-Reduce: Lê os milhares de registros do banco, resume em blocos, e depois une os blocos para criar o documento final sem estourar o limite de tokens da API.

## 4. Estrutura de Diretórios Inicial
```
/src
  /agents      # Lógica do Planner, Executor e Publisher
  /tools       # Integrações de Web Search e Scraper
  /db          # Lógica do SQLite/Persistência
  /ui          # Componentes TUI (Ink)
  /services    # Cliente Vultr API
```
