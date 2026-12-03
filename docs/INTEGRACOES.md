# Integrações: Apple Saúde / Fitness e bioimpedância

> **Futuro.** O app atual ainda não usa nada disto. É o plano para quando a integração for pedida;
> as telas citadas (Ajustes, Corpo) são as do `rascunho-v2/`.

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

## Montar o Atalho "Treino · enviar" (uma vez, no iPhone)

1. Ajustes do app Treino → copie a **URL do Worker** e o **token** (o token é gerado no Worker, ver abaixo).
2. App **Atalhos** → novo atalho com as ações:
   - *Encontrar amostras de saúde* — Tipo: Peso · Data: últimos 2 dias · Ordenar: data. Repetir para
     Percentual de gordura corporal, Massa corporal magra, Frequência cardíaca em repouso,
     Variabilidade da frequência cardíaca, VO₂ máx., Passos, Energia ativa.
   - *Encontrar treinos* (iOS 17+) — últimos 2 dias. **Suposição a confirmar no primeiro teste:** se a
     ação não aparecer na sua versão do iOS, usar o app *Health Auto Export* (exporta treinos por REST; plano pago
     de poucos dólares) apontando para o mesmo endpoint `/saude`.
   - *Dicionário* juntando tudo no formato abaixo → *Obter conteúdo do URL*: POST para `<worker>/saude`,
     cabeçalho `Authorization: Bearer <token>`, corpo JSON = o dicionário.
3. **Automação** → Hora do dia (22:00) → Executar imediatamente → atalho "Treino · enviar".
   Rode também à mão depois de pesar na balança, se quiser ver na hora.

Formato aceito pelo `/saude` (cada lista pode vir vazia):

```json
{
  "peso":        [{"data": "2026-12-02T07:10:00-03:00", "valor": 78.4}],
  "gorduraPct":  [{"data": "...", "valor": 21.0}],
  "massaMagra":  [{"data": "...", "valor": 61.9}],
  "fcRepouso":   [{"data": "...", "valor": 58}],
  "vfc":         [{"data": "...", "valor": 46}],
  "vo2max":      [{"data": "...", "valor": 41.2}],
  "passos":      [{"data": "2026-12-02", "valor": 9120}],
  "energiaAtiva":[{"data": "2026-12-02", "valor": 640}],
  "treinos":     [{"inicio": "...", "fim": "...", "tipo": "Fortalecimento muscular", "kcal": 310, "fcMedia": 118}]
}
```

O Worker aceita o número com vírgula também (o Atalhos em português às vezes manda "78,4").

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
