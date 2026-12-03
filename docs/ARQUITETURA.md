# Arquitetura

Mesmo princípio do Prumo e do Jardim Digital: **o mínimo de peças, custo zero, nenhuma chave no celular**.

```
 GitHub (repositório Treino)                         iPhone
 ┌──────────────────────────────┐   GitHub Actions   ┌──────────────────────────────┐
 │ app/index.html  ─────────────┼──────────────────▶ │ lucascomarela-ctrl.github.io │
 │ worker/  docs/  rascunho-v2/ │   (só a pasta app) │ /Treino/  (tela de início)   │
 └──────────────────────────────┘                    │ dados: localStorage + backup │
                                                     └──────────────────────────────┘
 Futuro (quando o app chamar):  Cloudflare Worker + D1  ← Atalho do Apple Saúde, laudo por foto (IA)
```

- **App:** arquivo único, sem build. Tudo roda no aparelho; nada sai do iPhone sem o Lucas exportar.
- **Publicação:** commit na `main` → workflow "Publicar" → GitHub Pages. Ver [HOSPEDAGEM.md](HOSPEDAGEM.md).
- **Servidor:** `worker/` pronto e parado. Entra quando houver integração com o Apple Saúde
  ([INTEGRACOES.md](INTEGRACOES.md)) ou IA com chave.
