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
- Depois de publicar, abrir o app com `?v=` e um número maior que o anterior para limpar o cache do iPhone. Desde 20/12/2026 o app se atualiza sozinho (`VERSAO_APP` carimbado pelo workflow + `versao.json`); o `?v=` só é preciso para a versão em que o carimbo entrou.
- Chaves de API **nunca** no front. Tudo que precisa de chave passa pelo Worker.
- Mobile first: testar a 390 × 844 (iPhone). Alvos de toque ≥ 44 px. Campos com fonte ≥ 16 px.
- Ao terminar um ajuste: anotar no `docs/CHANGELOG.md` e atualizar o `docs/ROADMAP.md`.

## Regras de dados do app (não quebrar)
- Carga aceita vírgula; aquecimento (`warm`) fora de todas as métricas.
- `[barras]` no nome = placas da máquina; o app multiplica por 5 kg (`FATOR_BARRA`) nas métricas.
  As instruções do projeto Treino no Claude dizem "não converter": divergência em aberto, perguntar antes de mudar.
- Exercício por tempo (prancha, isometria, `[seg]`): segundos no campo reps; volume = kg × minutos; fora do e1RM.
- Grupamento pelo nome (`GRUPOS`); remada alta = Dorsais.
- Nome de exercício: cada palavra começa em maiúscula, menos as de ligação no meio do nome ("de", "com", "na"; lista `LIGACAO`) (`normNome`, 24/12/2026); `[barras]`/`[seg]` ficam em minúsculas. Comparar nomes sempre com `normNome` ou `familiaDe`.
- Backup `.json` (`app: "gym-tracker"`) tem que continuar compatível com a função Restaurar.

## Restrições da máquina do Lucas
- **Nunca PowerShell nem Python.** Usar Git Bash (Perl incluso), o navegador, ou GitHub Actions.
- Para testar o app: abrir `app/index.html` no navegador do painel do Claude.

## Decisão de 03/12/2026
- O Lucas quer **exatamente o app antigo** (`app/index.html`) na arquitetura de hospedagem nova (Pages por
  GitHub Actions a partir de `app/`, Worker pronto). A v2 fica em `app/v2/` só para consulta, sem prioridade.
- Única mudança pedida no app antigo até aqui: arrastar a série para a direita apaga, com "Desfazer" (03/12/2026).
- Ao mudar `rascunho-v2/app/`, copiar para `app/v2/` e subir a `VERSAO` do `sw.js`.
- O Lucas trabalha 100% na nuvem: a pasta local Documentos\Treino não é mais a fonte. Nunca subir backup `.json` (repo público).

## Apple Saúde (04/12/2026)
- 05/12/2026: tela Saúde aprovada e publicada no `app/index.html` (oficial). **Desde 06/12/2026 o Lucas quer tudo direto no oficial e publicado** (não quer salvar outro link). `app/teste-saude/` fica só como cópia, sincronizada com o oficial (sem a linha do manifest).
- Caminho: importar o `exportar.zip` (histórico) + busca automática: Atalho do iPhone grátis → Worker `/saude` → app busca ao abrir. Passo a passo em `docs/ATALHO-SAUDE.md`.
- fflate 0.8.2 via jsDelivr, carregado só na hora de importar um .zip.
- Worker no ar desde 04/12/2026: https://treino.lucas-comarela.workers.dev (D1 "treino" criado pelo workflow).
- `GET /saude` exige token desde 04/12/2026. `/laudo` ainda não exige (sem chave da Anthropic configurada, responde demo).
- 05/12/2026: todos os dados do app ficam na nuvem (Worker `/dados`, D1 `dados_partes`/`dados_versoes`, 10 últimas versões, mesmo token do Saúde). O aparelho guarda só uma cópia local. Ver bloco "nuvem" no `app/index.html`.
- Atalho do Lucas: valores chegam com ponto decimal ("1784.686"); totais diários agrupados por Dia; automação "ao fechar o WhatsApp".

## Conta única (05/12/2026)
- A conta é a do Supabase Auth do Jardim Digital (`jlsgozzuoakjfiqzatid`); o login passa pela função `ia` de lá (`CONTAS_URL` no app e no Worker). Bloco "conta única" no `app/index.html`, chave `treino-conta-v1`.
- O Worker aceita a senha (`TOKEN_SAUDE`) ou a sessão de uma conta ligada (tabela `contas`). Só quem tem a senha liga uma conta (`POST /conta/vincular`). O Atalho do iPhone segue com a senha: não trocar.
- A volta do Google chega em `#access_token=...`: não usar `location.hash` para navegação.

## Marca (05/12/2026)
- Nome escolhido: **Gnosys** (tema Magia do Caos; o Lucas trabalha com a servidora Mani). Ícone: Estrela do Caos com anilha no centro, setas em brasa, fundo grafite. Frase: "Treino é ritual.". Tom: parceiro de treino, curto, sem sermão.
- Paleta Brasa mantida (Grafite #0E0F0D, Brasa #FF8A3D, Osso #F3F1EA, Recorde #F2C14E). Barlow Semi Condensed para marca, títulos e números.
- 05/12/2026: publicada no oficial (`app/icones/`, manifest e head). Repo e endereço continuam "Treino". Lucas reinstala o atalho uma vez.

## Dieta (17/12/2026)
- Aba Dieta no `app/index.html` (bloco "Dieta"). Dados em `DB.dieta` {perfil, refeicoes, apagadas}; vão na nuvem e no backup (`juntarDieta`).
- IA: rota `refeicao` do servidor de IA do Jardim Digital (`CONTAS_URL + "/refeicao"`, mesma origem github.io, sem senha). Lógica em `jardim-digital/supabase/functions/_shared/nucleo.js`.
- Até 3 fotos por refeição (1024 px para a IA); guarda 1 foto de 360 px em DB.dieta (14 dias) e as fotos de 1280 px no IndexedDB `treino-fotos-dieta` (60 dias, só no aparelho; ampliar e reanalisar). Álcool: `alcItem` (7 kcal/g); bebidas em ml (`unidade`).
- Saldo semanal (seg a dom, `semanaDieta`/`cartaoSemana`): o que vale é fechar a semana em 7 × meta; dia passado sem registro conta como na meta.
- Meus alimentos: `DB.dieta.alimentos` {chave sem acento: {nome, por100, ultimoG, medida, usos, atualizado}}, gravados em `refSalvar` (`guardarAlimentos`); apagados em `alimentosApagados` (data) para não voltarem da nuvem.
- Repetir refeição: `refeicoesParaRepetir`/`copiarRefeicao` (refeição nova) e "Repetir hoje" na refeição aberta. Não há lista separada: usa `DB.dieta.refeicoes`.
