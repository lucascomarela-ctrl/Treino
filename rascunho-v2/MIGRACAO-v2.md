# Migração do app antigo

App antigo: "Diário de Treino", um `index.html` único (≈2.250 linhas) em
**github.com/lucascomarela-ctrl/Treino**, publicado no GitHub Pages. Guarda tudo no `localStorage`
(`gym-app-standalone-v1`). O diagnóstico de 19/11/2026 está no artefato "Treino · Redesign da interface".

## Formato do backup (`app: "gym-tracker"`) — conferido no código em 02/12/2026

```
sessions: [{ id, data, academia, treinoNome: "Treino B: Coxa, Glúteo, Panturrilha",
             exercicios: [{ nome, sets: [{ carga, reps, warm }] }] }]
measures: [{ id, data, peso, gordura, fitas: { "Bíceps D": 35, "Bíceps E": 36, "Pant. D": 33, … } }]   (sem massa magra)
plan:     { treinos: [{ nome: "Treino A: …", exercicios: [{ nome, esquema: "4x6", tecnica: "GVT" }] }] }
patches, uso   (não migrados: correções internas e registro de uso do app antigo)
```

Alguns backups antigos têm `NaN`/`Infinity` (gerados por script); o importador troca por `null`.

## Como o importador converte (`TR.db.importarAntigo`)
| Antigo | Novo |
|---|---|
| `treinoNome` "Treino B: …" | `planoId: "B"` |
| `exercicios[].nome` | um registro em `exercicios`, com grupamento pelo nome (`TR.grupoDe`) |
| nome com `[barras]` | `fator: 5` (placas), nome sem a etiqueta |
| prancha / isometria / `[seg]` | `tipo: "tempo"`, segundos em `seg` |
| `sets[].warm` | `aquecimento: true` |
| `measures[].gordura`, `magra`, `fitas` | `gorduraPct`, `massaMagra`, `perimetria` (chaves normalizadas) |
| `plan.treinos` | `planos` A/B/C… com esquema e técnica |

Importar duas vezes não duplica (ids estáveis a partir do id antigo ou da data).
**Teste feito:** backup sintético no formato acima → tonelagem e e1RM idênticos às fórmulas do app antigo.
**Teste com o backup real (02/12/2026):** 266 sessões, 78 medidas e 3 treinos do plano; séries e tonelagem batem com o app antigo. Correções no CHANGELOG.

## Falhas do app antigo já resolvidas na base nova
| Falha | Como ficou |
|---|---|
| Carga "37,5" virava 0 kg | `TR.num()` em todo campo digitado |
| `.gbar` duplicada deixava "Todos os grupos" ilegível | CSS com nomes por tela |
| Apagar sessão/medida sem confirmação | Confirmação + desfazer por 6 s |
| Decimal ora com ponto, ora com vírgula | `TR.fmt()` sempre com vírgula |

## Ainda não migrado
- Importar a planilha `.xlsx` do treinador direto na aba Plano (o app antigo faz isso).
- "Enviar para o Claude" (arquivo `.txt` com o backup para o projeto Treino).
- Sugestões de exercício por treino, contador de descanso, badges de técnica.
