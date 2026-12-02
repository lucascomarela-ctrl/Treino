# IA e custos

| Tarefa | Ferramenta | Custo |
|---|---|---|
| Ler foto do laudo de bioimpedância / tela do app da balança | Claude Haiku 5.5 (visão) | ~US$ 0,0006 por foto |
| Resumo semanal com análise (texto) | Claude Haiku 5.5 | ~US$ 0,001 por semana |
| Dados do iPhone | Atalhos + Worker | Grátis |
| Banco e servidor | Cloudflare Workers + D1 | Grátis (100 mil req/dia, 5 GB) |
| Hospedagem do app | GitHub Pages | Grátis |

Conta da foto: imagem a 1024 px ≈ 1.400 tokens + prompt 500 + resposta 400 →
(1.900 × 0,10 + 400 × 0,50) / 1.000.000 ≈ US$ 0,0004–0,0006. Um laudo por mês e 4 resumos ≈ **menos de 1 centavo de dólar por mês**.

Preços de 02/12/2026 (Haiku 5.5: US$ 0,10 / 0,50 por milhão de tokens). Conferir antes de trocar de modelo.

**O que não vai para a IA:** cálculo de tonelagem, e1RM, recordes, comparativos — tudo é conta exata no aparelho.
