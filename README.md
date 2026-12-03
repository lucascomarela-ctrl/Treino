# Treino

App "Diário de Treino": registro de musculação no iPhone (séries, cargas, recordes, evolução por
grupamento, medidas e backup), publicado no GitHub Pages em
**https://lucascomarela-ctrl.github.io/Treino/**.

> Evolui conversando com o Claude, um ajuste por vez. Veja [CLAUDE.md](CLAUDE.md).

## Estrutura

```
app/index.html     o app (arquivo único, sem build). É o que vai para o ar.
.github/workflows/ publica app/ no GitHub Pages a cada commit na main (e o Worker, se ligado)
worker/            Cloudflare Worker + D1, ainda sem uso pelo app (futuro: Apple Saúde, laudo por foto)
docs/              arquitetura, hospedagem, roadmap, changelog
rascunho-v2/       proposta de reestruturação do app, só para referência (não é publicada)
```

## Hospedagem

| Peça | Onde | Custo |
|---|---|---|
| App | GitHub Pages, publicado por GitHub Actions a partir de `app/` | Grátis |
| Dados do usuário | No próprio iPhone (`localStorage`), com backup `.json` | Grátis |
| Servidor (futuro) | Cloudflare Workers + D1 | Grátis na escala de uso pessoal |

Passo a passo da troca de hospedagem: [docs/HOSPEDAGEM.md](docs/HOSPEDAGEM.md).
