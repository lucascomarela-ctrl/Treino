# v2 (teste)

Cópia publicada de `rascunho-v2/app/` (branch `infra/hospedagem`) para o Lucas testar no celular em
`https://lucascomarela-ctrl.github.io/Treino/v2/`. O app atual (`/Treino/`) não muda.

- Dados ficam no IndexedDB `treino`, separados do app atual (`localStorage` `gym-app-standalone-v1`).
- Para testar com dados reais: no app atual, Backup → Exportar; aqui, Perfil → Importar backup.
- Quando `infra/hospedagem` entrar na `main` (publicação por Actions a partir de `app/`), mover esta pasta para `app/v2/`.
