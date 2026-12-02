# Treino — instruções para o Claude

Este repositório é evoluído por conversa: o Lucas pede ajustes no chat e o Claude implementa aqui.
Hospedagem no mesmo molde do Jardim Digital e do Prumo: app estático no GitHub Pages (publicado por
GitHub Actions a partir de `app/`) + Cloudflare Worker para o que precisar de chave ou servidor.

## Estado atual (02/12/2026)
- `app/index.html` é o app "Diário de Treino" **exatamente como estava** na raiz do repositório
  (commit 600a342). Arquivo único, dados no `localStorage` do aparelho (`gym-app-standalone-v1`).
- **Não mexer na estrutura do app sem o Lucas pedir.** A evolução é aos poucos, um ajuste por vez.
- `rascunho-v2/` é uma proposta de reestruturação (PWA em módulos, IndexedDB, Apple Saúde, bioimpedância).
  Serve só de referência: **não é publicado** e não substitui o app.
- `worker/` ainda não é usado pelo app. Fica pronto para quando entrar Apple Saúde / leitura de laudo.

## Como trabalhar neste repo
- Idioma de tudo (UI, comentários, commits, docs): **português do Brasil**.
- O app é HTML + JS puro, sem build, sem npm. Bibliotecas externas só via CDN com versão fixa.
- Publicar = commit na `main`; o workflow `.github/workflows/deploy.yml` sobe `app/` no GitHub Pages.
  O endereço continua `https://lucascomarela-ctrl.github.io/Treino/` (mesma origem: os dados do iPhone não se perdem).
- Depois de publicar, abrir o app com `?v=` e um número maior que o anterior para limpar o cache do iPhone.
- Chaves de API **nunca** no front. Tudo que precisa de chave passa pelo Worker.
- Mobile first: testar a 390 × 844 (iPhone). Alvos de toque ≥ 44 px. Campos com fonte ≥ 16 px.
- Ao terminar um ajuste: anotar no `docs/CHANGELOG.md` e atualizar o `docs/ROADMAP.md`.

## Regras de dados do app (não quebrar)
- Carga aceita vírgula; aquecimento (`warm`) fora de todas as métricas.
- `[barras]` no nome = placas da máquina; o app multiplica por 5 kg (`FATOR_BARRA`) nas métricas.
  As instruções do projeto Treino no Claude dizem "não converter": divergência em aberto, perguntar antes de mudar.
- Exercício por tempo (prancha, isometria, `[seg]`): segundos no campo reps; volume = kg × minutos; fora do e1RM.
- Grupamento pelo nome (`GRUPOS`); remada alta = Dorsais.
- Backup `.json` (`app: "gym-tracker"`) tem que continuar compatível com a função Restaurar.

## Restrições da máquina do Lucas
- **Nunca PowerShell nem Python.** Usar Git Bash (Perl incluso), o navegador, ou GitHub Actions.
- Para testar o app: abrir `app/index.html` no navegador do painel do Claude.

## v0.1 publicada para teste (02/12/2026)
- `rascunho-v2/app/` está publicado como cópia em `v2/` na `main` (Pages ainda sai da branch `main`, raiz),
  no endereço `https://lucascomarela-ctrl.github.io/Treino/v2/`. O app atual na raiz não foi alterado.
- Ao mudar `rascunho-v2/app/`, copiar para `v2/` na `main` e subir a `VERSAO` do `sw.js`.
- Quando `infra/hospedagem` entrar na `main` (publicação por Actions a partir de `app/`), mover `v2/` para `app/v2/`.
- O Lucas trabalha 100% na nuvem: a pasta local Documentos\Treino não é mais a fonte. Nunca subir backup `.json` (repo público).
