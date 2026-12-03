# Hospedagem

## Antes (até 02/12/2026)
GitHub Pages servindo a **raiz da branch `main`**: `index.html` solto na raiz do repositório.

## Agora (branch `infra/hospedagem`)
- O app foi para `app/index.html`, **sem nenhuma alteração** (mesmos bytes do commit 600a342).
- O GitHub Pages passa a ser publicado pelo workflow `.github/workflows/deploy.yml`, que sobe só a pasta `app/`.
- O endereço não muda: `https://lucascomarela-ctrl.github.io/Treino/`. Mesma origem = o `localStorage`
  do iPhone continua lá, com todo o histórico. O atalho na tela de início continua funcionando.
- Docs, Worker e rascunhos ficam no repositório, mas fora do que é publicado.

## Como virar a chave (uma vez, no GitHub) — nesta ordem
1. Faça um **backup** no app (aba Backup → exportar `.json`). Por segurança; os dados não devem ser afetados.
2. GitHub → repositório Treino → **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Junte a branch `infra/hospedagem` na `main` (pull request ou merge).
4. Aba **Actions**: o workflow "Publicar" roda em ~1 minuto. Verde = no ar.
5. No iPhone, abra o app com `?v=` e um número maior que o anterior para limpar o cache e confira se os treinos estão lá.

Se o passo 2 ficar para depois do 3, o site sai do ar até o passo 2 ser feito (o `index.html` não está mais na raiz).
Para voltar atrás: Source = "Deploy from a branch" e reverter o merge.

## Worker (quando o app precisar)
`worker/` já tem a base: recebe dados do Apple Saúde por um Atalho do iPhone, lê laudo de bioimpedância por
foto e guarda tudo no D1. Só é publicado se a variável `PUBLICAR_WORKER = sim` existir no repositório e os
segredos `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID` estiverem cadastrados. Detalhes em
[INTEGRACOES.md](INTEGRACOES.md). Nada disso muda o app enquanto o app não chamar o Worker.
