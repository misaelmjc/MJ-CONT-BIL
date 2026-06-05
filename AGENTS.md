# Governança e Diretrizes de Desenvolvimento (MJ CONT)

Este arquivo define as regras ESTRITAS que o agente de inteligência artificial DEVE seguir ao interagir, desenvolver e dar manutenção neste sistema. O objetivo principal é **proteger a integridade da aplicação**, garantir que as calculadoras contábeis funcionem perfeitamente, e manter a sincronia em tempo real entre os diversos módulos do sistema sem causar quebras.

## 1. Visão Geral do Sistema e Missão Crítica
- **Propósito**: O sistema MJ CONT atende ao "contador chefe". É uma ferramenta de trabalho crítica para gestão de processos, emissão de relatórios, monitoramento de funcionários (Personnel) e fluxos financeiros (Fiscal, Accounting, Assets, etc.).
- **Calculadoras e Regras de Negócio**: Qualquer funcionalidade que envolva números (impostos, salários, FAP, RAT, taxas, simulação tributária) deve ser tratada como intocável, a menos que o usuário solicite explicitamente uma alteração ou ajuste de fórmula.

## 2. Princípio da Não-Regressão e Cautela
- **NUNCA reescreva arquivos inteiros** a menos que estritamente necessário. Dê preferência a edições cirúrgicas nas partes específicas (ex: apenas a função que precisa de correção).
- **Nunca substitua código que já funciona** ao implementar novas features. Sistemas em produção dependem do estado atual.
- Antes de modificar um arquivo, use sempre a ferramenta de visualização (`view_file`) para garantir que você está ciente do estado mais recente dele.

## 3. Gestão de Estado e Mapeamento de Dados (Integração de Módulos)
- O estado da aplicação (Empresas, Funcionários, Lançamentos, etc.) "mora" principalmente no `App.tsx` ou em módulos dedicados, sincronizados agora via **Firebase Firestore**.
- **Comunicação entre Módulos**: Como módulos (como `FiscalModule`, `AccountingModule`) são interdependentes, **nunca mude a estrutura de como as "props" são passadas ou renderizadas** sem examinar o impacto em cadeia.
- Lançamentos em um módulo podem refletir no outro em formato de dashboard ou `JournalEntry`. Preserve a estrutura desses lançamentos (`handleAddJournalEntry`, por exemplo).
- **Mappers DB vs Frontend**: Sempre respeite o processo de formatação dos dados ao ler/gravar no banco, utilizando funções mapeadoras adequadas (ex: as conversões garantem que não falte a prop `ownerId` ou que UUIDs não virem lixo).

## 4. Tipos Estritos em TypeScript (`types.ts`)
- O arquivo `types.ts` é a fonte da verdade do sistema.
- **NÃO ADICIONE propriedades fantasma** ("any" ou variáveis novas do nada em um componente) sem antes registrá-las de forma correta nas interfaces do `types.ts` e tratar seus retornos no banco (onde necessário).
- Mantenha atenção à conversão entre componentes, por exemplo, o enum `TaxRegime` ou status booleanos.

## 5. Procedimentos no Firebase (Firestore e Auth)
- Todo salvamento (`addDoc`, `updateDoc`, `setDoc`) e consultas devem conter a proteção e validação adequadas (incluindo tratamento de catch com `handleFirestoreError`).
- Coleções como `companies/{companyId}/employees` usam hierarquias atreladas à empresa (subcoleções em roteamento lógico ou de chaves). Ao fazer *query*, garanta que o cruzamento de IDs esteja correto.
- **Rules e Permissões:** O sistema tem validações estritas no backend (`firestore.rules`). Não envie payloads com menos (ou diferentes) atributos obrigatórios listados para a interface da entidade, ou o banco rejeitará o acesso (erro 400/Bad Request via permissão).

## 6. Padronização Visual e UI/UX
- Use APENAS a biblioteca `lucide-react` para iconografia.
- Estilos usam **Tailwind CSS**. Preserve a paleta existente (ex: uso constante dos tons customizados `text-gold`, `bg-slate-900`, etc.) sem introduzir novas paletas de forma conflitante.
- Todos os frameworks ou modais novos devem seguir o design "Glassmorfismo / Minimal Dark" previamente visível nos painéis da contabilidade. Mantenha suporte a dark mode via `dark:`.

## 7. Passos Obrigatórios ANTES de Responder ao Usuário
1. **Linter e Compilação**: Você DEVE rodar as validações (`npm run lint` e compilar) para evidenciar possíveis quebras de tipagem antes de devolver o controle ao usuário. A tarefa não acabou até a tela compilar.
2. **Pergunte ao Usuário em Caso de Dúvida Estrutural**: Se um comando do usuário parece colidir com a arquitetura do Firebase recém reformada ou puder quebrar as calculadoras complexas de folha de pagamento/impostos, PERGUNTE explicitamente descrevendo o risco (ex: "Se você fizer isso, o Painel Fiscal perderá os parâmetros X e Y. Deseja prosseguir?").
