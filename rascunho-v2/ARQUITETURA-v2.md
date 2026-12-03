# Arquitetura

Mesmo princípio do Prumo e do Jardim Digital: **o mínimo de peças, custo zero, nenhuma chave no celular**.

```
 iPhone                                                Cloudflare                    Serviços
 ┌───────────────────────────┐                        ┌────────────────────────┐
 │ App Saúde / Fitness       │                        │ Worker                 │
 │  (Watch, balança, iPhone) │                        │                        │
 │        │ lê               │  POST /saude (token)   │ /saude      ──▶ D1     │
 │ Atalho "Treino · enviar"  │ ─────────────────────▶ │ /saude?desde ◀── D1    │
 │  (automação diária 22h)   │                        │ /sync       ──▶ D1     │
 └───────────────────────────┘                        │ /laudo      ──────────────▶ Claude Haiku 5.5
 ┌───────────────────────────┐   GET /saude, /sync    │ /resumo     ──────────────▶ Claude Haiku 5.5
 │ PWA Treino                │ ◀────────────────────▶ │ cron domingo 20h ──▶ resumo semanal
 │ Treino · Histórico ·      │   foto do laudo        └────────────────────────┘
 │ Evolução · Corpo · Perfil │ ─────────────────────▶
 │ IndexedDB (fonte local)   │
 └───────────────────────────┘
```

**Por que um Atalho e não um app nativo:** um PWA não tem acesso ao HealthKit. Um app nativo exigiria
Mac + Xcode + conta Apple Developer (US$ 99/ano). O app Atalhos do iPhone lê o Apple Saúde de graça e
pode rodar sozinho todo dia (Automação pessoal → Hora do dia → "Executar imediatamente").

## Modelo de dados

### IndexedDB `treino` (no aparelho)

| Store | Campos principais |
|---|---|
| `exercicios` | id, nome, familia (ex.: "supino"), grupamento, equipamento, tipo (`carga`/`isometria`/`placas`), indice (bool: exercício-índice da evolução) |
| `planos` | id, letra (A/B/C…), nome, itens [{exercicioId, series, reps, tecnica (rest-pause, FST-7…)}] |
| `sessoes` | id, data, academia, planoId, inicio, fim, itens [{exercicioId, series [{carga, reps, seg, aquecimento, feita}]}], fonteSaude (id do treino do Watch casado) |
| `medidas` | id, data, origem (`manual`/`saude`/`laudo`), peso, gorduraPct, massaMagra, massaMuscular, aguaPct, gorduraVisceral, tmb, imc, perimetria {braco, ombros, peito, cintura, quadril, coxa, panturrilha}, foto |
| `saude` | id (tipo+data), tipo (`treinoWatch`, `passos`, `energiaAtiva`, `fcRepouso`, `vfc`, `vo2max`, `sono`), data, valor, detalhe |
| `metas` | id, exercicioId ou métrica, alvo {carga, reps} ou valor, prazo |
| `perfil` | xp, nivel, sequencia, conquistas, alturaCm, nascimento, sexo, workerUrl, rascunho |

### D1 `treino` (no Worker)
Mesmas tabelas em forma de linhas JSON (`id`, `tipo`, `data`, `json`, `atualizadoEm`) para servir de
caixa de entrada do Apple Saúde e, na v0.3, de espelho para sincronizar aparelhos (último a gravar vence).

## Regras de cálculo (`js/metricas.js`)
- **Tonelagem** = Σ carga × reps das séries feitas, sem aquecimento e sem isometria.
- **e1RM** (Epley) = carga × (1 + reps/30), só com reps ≤ 12. Recorde = maior e1RM do exercício.
- **Família de exercício:** variações (barra, halter, máquina) somam no grupamento mas têm recorde próprio.
- **Comparativos:** sessão vs a última do mesmo plano; período vs o período anterior de mesmo tamanho.
- **Corpo:** Δ contra o registro anterior; cor verde = direção desejada (braço/ombro sobem, cintura/gordura descem).
- **Casamento com o Watch:** treino do Saúde do tipo "Fortalecimento muscular" no mesmo dia e com
  sobreposição de horário com a sessão → a sessão ganha duração, kcal e FC média do relógio.

## Sistema visual Brasa (do redesign de 19/11/2026)
Fundo #0E0F0D · card #171916 · campo #20231F · linha #2C302A · texto #F3F1EA / #B9B7AD / #8E8D84.
Ação #FF8A3D · melhora #5FD08A · queda/apagar #FF6B5E · recorde/meta #F2C14E.
Números em Barlow Semi Condensed, texto em Inter (SF Pro no iPhone). Cards com canto 20, campos 12.

## Gamificação (`js/gamificacao.js`)
XP: sessão salva 50, recorde 30, registro de medidas 20, laudo de bioimpedância 30, meta batida 100,
semana com ≥ 3 sessões 40. Níveis: Iniciante → Frequentador → Constante → Forte → Atleta → Lenda.
Sequência conta **semanas** seguidas com a meta de sessões batida (dia de descanso não quebra).
