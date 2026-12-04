# Busca automática do Apple Saúde (Atalho do iPhone → servidor → app)

Um app de navegador não lê o Apple Saúde. Quem lê é o app **Atalhos** do iPhone: ele roda sozinho
(automação), envia os dados dos últimos dias ao servidor do Treino (Cloudflare Worker + D1) e o app
busca de lá sempre que é aberto. Depois de montado uma vez, não precisa fazer mais nada.

## 1. Servidor (uma vez)
1. Crie uma conta grátis em dash.cloudflare.com. Abra **Workers e Pages** uma vez e escolha o
   subdomínio `workers.dev` que ele pede no primeiro acesso.
2. **Token:** foto do perfil → *Perfil* → *Tokens de API* → *Criar token* → modelo **Editar Cloudflare Workers**.
   Em *Permissões*, adicione **Conta · D1 · Editar**. Crie e copie o token.
3. **ID da conta:** página inicial da conta ou *Workers e Pages* (coluna da direita, "ID da conta").
4. GitHub → repositório Treino → *Settings* → *Secrets and variables* → *Actions*:
   - Secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `TOKEN_SAUDE` (a senha do Atalho).
   - Variables: `PUBLICAR_WORKER` = `sim`.
5. A cada push na `main`, o workflow cria o banco `treino` (só na primeira vez), aplica o `schema.sql`,
   publica o Worker e grava a senha. O endereço fica `https://treino.<subdominio>.workers.dev`.

## 2. Atalho "Treino · Saúde" (uma vez, no iPhone)
Para cada linha da tabela, adicione **Encontrar Amostras de Saúde** com o tipo indicado e o filtro
*Data de Início* **está nos últimos 3 dias**. Renomeie a saída (tocar e segurar na variável → Renomear).

| Tipo no Saúde | Agrupar por | Nome da variável | Campos no corpo (JSON) |
|---|---|---|---|
| Passos | Dia | Passos | `passos_inicio`, `passos_valor` |
| Energia Ativa | Dia | Ativa | `kcalAtiva_inicio`, `kcalAtiva_valor` |
| Energia em Repouso | Dia | Repouso | `kcalRepouso_inicio`, `kcalRepouso_valor` |
| Minutos de Exercício | Dia | Exercicio | `exercicioMin_inicio`, `exercicioMin_valor` |
| Distância de Caminhada + Corrida | Dia | Distancia | `km_inicio`, `km_valor` |
| Frequência Cardíaca em Repouso | (nenhum) | FCRepouso | `fcRepouso_inicio`, `fcRepouso_valor` |
| Variabilidade da Frequência Cardíaca | (nenhum) | VFC | `vfc_inicio`, `vfc_valor` |
| Nível Cardiorrespiratório (VO₂ máx.) | (nenhum) | VO2 | `vo2max_inicio`, `vo2max_valor` |
| Peso | (nenhum) | Peso | `peso_inicio`, `peso_valor` |
| Percentual de Gordura Corporal | (nenhum) | Gordura | `gorduraPct_inicio`, `gorduraPct_valor` |
| Análise do Sono | (nenhum) | Sono | `sono_inicio`, `sono_fim`, `sono_valor`, `sono_fonte` |

No fim, **Obter Conteúdo do URL**:
- URL: `https://treino.lucas-comarela.workers.dev/saude` · Método **POST**
- Cabeçalho: `Authorization` = `Bearer <senha do Atalho>`
- Corpo: **JSON**. Cada campo é do tipo *Texto* e recebe a variável com a propriedade certa
  (toque na variável depois de inserir):
  - `_inicio` → **Data de Início**, com *Formato da Data* = **ISO 8601** e *Incluir hora* ligado
  - `_fim` → **Data de Término** (ISO 8601)
  - `_valor` → **Valor**
  - `_fonte` → **Fonte** (nome da origem)
- Na primeira vez, adicione **Mostrar Resultado** depois: deve aparecer `"ok":true` e quantos dados chegaram de cada tipo.

Treinos do Watch (opcional): se a sua versão do Atalhos tiver uma ação de treinos/exercícios, mande
`treinos_inicio`, `treinos_fim`, `treinos_tipo`, `treinos_kcal`, `treinos_fcMedia`. Sem ela, os treinos
continuam vindo pela importação do arquivo do Saúde.

## 3. Automação (uma vez)
O iPhone só libera os dados do Saúde **desbloqueado**. Uma automação de horário com a tela bloqueada roda,
mas não lê nada. Por isso:
- Atalhos → **Automação** → **+** → **App** → escolha um app que você abre todo dia (ex.: WhatsApp) →
  **Ao Fechar** → **Executar Imediatamente** (e desligue *Notificar ao Executar*) → atalho *Treino · Saúde*.
- Reforço: **Hora do Dia** às 12:00, todo dia, Executar Imediatamente.
Enviar mais de uma vez por dia não duplica nada: o servidor substitui a amostra repetida.

## 4. No app
Tela **Saúde** → *Busca automática do iPhone* → endereço do servidor e a mesma senha. O app busca sozinho
ao abrir (no máximo a cada 15 min) e quando volta para a frente. *Buscar agora* força a busca.

## Formato e regras (servidor e app)
- Servidor guarda cada amostra em `amostras` (id = tipo|início|fonte|valor do sono) e o último envio cru em `bruto`
  (`GET /saude/ultimo` com o mesmo token, para conferir o Atalho).
- `GET /saude?desde=AAAA-MM-DD` exige o token (dado de saúde).
- O app resume por dia com o mesmo leitor da importação do arquivo. Número em português ("8.123", "78,4") é aceito.
  Sono: Núcleo/Leve, Profundo, REM, Acordado, Na Cama, Dormindo (ou em inglês).
