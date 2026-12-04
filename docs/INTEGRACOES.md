# Integrações: Apple Saúde / Fitness e bioimpedância

> Apple Saúde: em andamento (04/12/2026), ver ATALHO-SAUDE.md. Bioimpedância por foto: futuro.

## O que vem de onde

| Dado | Origem | Como chega no Treino |
|---|---|---|
| Treinos do Apple Watch (duração, kcal, FC média) | Fitness/Saúde | Atalho diário → Worker |
| Passos, energia ativa, minutos de exercício | Saúde | Atalho diário → Worker |
| FC de repouso, variabilidade (VFC), VO₂ máx. | Saúde (Watch) | Atalho diário → Worker |
| Sono | Saúde | Atalho diário → Worker |
| Peso, % gordura, massa magra, IMC | Balança de bioimpedância → app da balança → Saúde | Atalho diário → Worker |
| Massa muscular, % água, gordura visceral, TMB, idade metabólica | Só no app da balança ou no laudo InBody (o Saúde não guarda) | Foto do laudo → `/laudo` (IA) → tela Corpo |
| Perimetria (fita) | Manual | Tela Corpo → Novo registro |
| Séries, cargas, recordes | O próprio app | Tela Treino |

**Balança:** confira no app dela (Zepp Life, Renpho, Fitdays, Omron, Withings…) a opção
"Conectar ao Apple Saúde" e libere Peso, Percentual de gordura, Massa magra e IMC.

## Montar o Atalho
Passo a passo atualizado em [ATALHO-SAUDE.md](ATALHO-SAUDE.md) (04/12/2026). O formato antigo abaixo não vale mais.

## Segredos do Worker (Cloudflare → Settings → Variables, como *secret*)
- `TOKEN_SAUDE` — uma frase aleatória longa; é o que o Atalho manda no cabeçalho. Quem tiver o token grava dados.
- `ANTHROPIC_API_KEY` — console.anthropic.com (só para laudo por foto e resumo semanal).

Nenhuma senha do Apple ID passa pelo app nem pelo Worker.

## Por que não outras rotas
| Opção | Por que não (agora) |
|---|---|
| App nativo com HealthKit | Precisa de Mac, Xcode e conta de desenvolvedor paga. Fica como ideia se o app crescer |
| Exportar tudo (Saúde → Exportar dados) | Arquivo XML enorme, manual. Serve só para a carga inicial do histórico (ver roadmap) |
| API da marca da balança | Cada marca tem a sua, quase todas fechadas. O Apple Saúde já é o ponto comum |
