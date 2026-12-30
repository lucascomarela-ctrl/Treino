# Changelog

## 30/12/2026 · Botões − e + da carga seguem o histórico (publicado no oficial)
- O − e o + da carga vão para a próxima carga já usada naquele exercício na academia do treino (ex.: Elevação Lateral Halteres na Prime: 8, 10, 12), em vez de um passo fixo por faixa. Além da maior carga usada, somam o salto típico do exercício (12 vai para 14). Carga fora do padrão (14,5) volta para a sequência no primeiro toque.
- Sem histórico na academia: halteres já usados nela (5 cargas ou mais), depois o exercício em qualquer lugar e, por fim, o passo antigo (`proximaCarga`, `escadaCarga`, `saltoTipico`). Carga que só apareceu em uma série é ignorada. `[barras]` segue de 1 em 1.
- Carga vazia na primeira série: o + traz a última carga do exercício naquela academia.

## 28/12/2026 · Janela de concluir exercício não encolhe mais (publicado no oficial)
- Às vezes o iPhone informa uma área visível minúscula sem o teclado aberto, e a folha "Concluir exercício" virava uma faixa no topo, sem os botões. Agora as folhas ocupam a tela toda pelo CSS e só seguem a medida do iPhone com o teclado aberto (e se a medida for plausível, 120 px ou mais). Vale para todas as janelas do app.

## 24/12/2026 · Nomes dos exercícios: palavras de ligação em minúsculas (publicado no oficial)
- "de", "da", "com", "na", "em", "ou" e parecidas ficam em minúsculas no meio do nome ("Flexão de Punho Barra"), a pedido do Lucas (`LIGACAO`). No começo do nome seguem com maiúscula.

## 23/12/2026 · Nomes dos exercícios com iniciais maiúsculas (publicado no oficial)
- Cada palavra do nome começa com maiúscula ("Agachamento livre" vira "Agachamento Livre"), no histórico, no plano, no treino em andamento, nas sugestões e nos nomes novos (`maiusc` dentro de `normNome`). Marcadores `[barras]` e `[seg]` não mudam.
- Os dados salvos são acertados ao abrir o app e sobem para a nuvem uma vez, só depois de conferir a versão da nuvem (`nomesMudaram`). Grupamento, família, recordes e volume conferidos iguais com o backup de 267 sessões.

## 23/12/2026 · Medidas: pesagem errada não valida mais outra pesagem errada (publicado no oficial)
- O filtro de 20/12 comparava cada leitura com os dias vizinhos. Com três pesagens altas em dezembro, elas viraram maioria na quinzena: passaram a valer e a certa era descartada.
- Agora (`diasSaudeOk`) cada leitura do Saúde é comparada com a última aceita e com a mediana das 5 últimas aceitas; cai se fugir das duas (peso 6%, gordura 4 p.p., com folga maior depois de 30 dias sem leitura válida). Peso lançado à mão sempre vale. O dado bruto do Saúde não é alterado.
- A aba Saúde (cartão de peso e análises) usa o mesmo filtro; antes mostrava a leitura bruta.

## 20/12/2026 · Medidas: descarta pesagem fora da curva do Saúde (publicado no oficial)
- Peso do Apple Saúde mais de 6% longe da mediana dos 15 dias antes e depois (gordura: 4 p.p.) é ignorado nas Medidas, na Evolução e na Dieta. Caso real: 87,2 kg em 18/12 entre dias de ~80 kg.

## 20/12/2026 · Medidas com Apple Saúde e déficit real na Dieta (publicado no oficial)
- Medidas, Evolução, Início e o peso da Dieta passam a usar também peso, % de gordura e massa magra do Apple Saúde (`medidasTodas`). Mesmo dia: vale o lançado à mão, o Saúde completa o que faltar; sem % de gordura, sai da massa magra. Registros do Saúde têm a etiqueta "Saúde" e não se apagam aqui.
- Dieta: cartão **Déficit real** = gasto do Apple Saúde (ativa + repouso) − consumo registrado. Semana seg a dom com total, média por dia contra o alvo, estimativa em kg de gordura (7.700 kcal/kg), barras por dia (verde déficit, dourado superávit, hoje parcial), detalhe do dia escolhido e as 4 semanas anteriores.

## 20/12/2026 · Dieta: álcool nas calorias, ml para bebidas e fotos em boa resolução (publicado no oficial)
- Álcool conta 7 kcal/g. Campo `alc` no item (vem da IA quando ela mandar `alcoolG`). Sem o campo, em bebida alcoólica o app usa a diferença entre a kcal informada e os macros, ou volume × teor típico (cerveja 4,5%, vinho 12%, destilado 40%). Corrige as cervejas que davam 114 kcal em vez de ~470. Mostrado discreto no item ("Álc.") e no cartão do dia.
- Bebidas aparecem em ml em vez de g (mesmo número).
- Fotos da refeição em 1280 px guardadas no IndexedDB do aparelho por 60 dias: ampliar fica nítido e reanalisar manda a foto boa. Nuvem e backup seguem só com a foto pequena.

## 20/12/2026 · Dieta: foto salva vai para a IA e foto ampliada (publicado no oficial)
- Ao abrir uma refeição já salva e tocar em "Calcular com IA", a foto guardada agora vai junto (antes só iam fotos novas e a IA respondia que não recebeu foto).
- A foto guardada por refeição passou de 160 px para 360 px, para a IA conseguir ler rótulos e para ampliar.
- Tocar na foto da refeição abre em tela cheia; tocar de novo aproxima (arraste para ver), ✕ ou tocar fora fecha.

## 20/12/2026 · Dieta: g/kg nas barras de macros (publicado no oficial)
- Ao lado de Proteína, Carboidrato e Gordura, em cinza discreto: quanto já foi consumido e a meta em gramas por kg de peso (ex.: "2,0 de 2,2 g/kg"). Peso de Medidas ou o digitado em Metas.

## 20/12/2026 · App se atualiza sozinho (publicado no oficial)
- O workflow carimba o commit em `VERSAO_APP` (no `app/index.html`) e em `app/versao.json`. Ao abrir ou voltar ao app, ele busca o `versao.json` sem cache; se a publicação for mais nova, recarrega sozinho (uma vez por versão, depois de subir o que estiver pendente para a nuvem). Não precisa mais do `?v=` no endereço.

## 20/12/2026 · Dieta: calorias coerentes com os macros (publicado no oficial)
- As calorias de cada alimento passam a ser calculadas pelos macros (4 kcal/g de proteína e carbo, 9 kcal/g de gordura). A IA às vezes mandava kcal fora dessa conta e a barra de calorias enchia antes das de macros. Vale também para as refeições já salvas e para Meus alimentos.
- Alimento lançado só com kcal (sem macros) continua contando nas calorias; o cartão do dia avisa quantas kcal estão nessa situação.
- Correção: o commit de Meus alimentos (17/12) tinha deixado um trecho de código solto no começo do arquivo, antes do DOCTYPE, e a junção de Meus alimentos com a nuvem não estava ativa. Removido e ligado.

## 18/12/2026 · Botões − e + sem disparo sozinho (publicado no oficial)
- O Lucas viu o − disparar sozinho duas vezes. Causa provável: a repetição ao segurar dependia de o iPhone avisar que o dedo saiu; quando o aviso se perdia (ou o dedo parava um instante antes de rolar a tela), a repetição seguia sozinha.
- Tirado o "segurar para repetir". Agora é um passo por toque, no clique: rolar a tela ou arrastar a série começando num botão não muda nada.

## 18/12/2026 · Dieta: janela da refeição fecha fácil e foto em cima (publicado no oficial)
- Todas as folhas (janelas que sobem de baixo) fecham ao arrastar para baixo pelo topo, como o tracinho sugeria. Só quando a folha está no começo da rolagem; campos de texto e fileiras de chips não disparam.
- Janela da refeição ganhou um ✕ no topo (o Fechar ficava lá embaixo, depois da lista).
- Ordem nova da refeição: tipo, dia e hora, fotos, detalhes, Calcular com IA e alimentos; "Repetir uma refeição anterior" e "Meus alimentos" vão para o fim.

## 17/12/2026 · Dieta: repetir refeição (publicado no oficial)
- Na refeição nova, "Repetir uma refeição anterior" lista as últimas refeições salvas sem repetir o mesmo prato (as do mesmo tipo primeiro, "Ver mais" para até 30). Um toque copia alimentos, gramas e miniatura; dá para ajustar antes de salvar.
- Refeição aberta ganhou o botão **Repetir hoje**: cria uma cópia com a data de hoje e a hora atual.

## 17/12/2026 · Dieta: meus alimentos (publicado no oficial)
- Todo alimento salvo numa refeição (da foto, da IA ou à mão) fica guardado em "Meus alimentos" com os macros por 100 g e a última quantidade. As refeições já lançadas entram na lista na primeira abertura.
- Na refeição, campo de busca e atalhos dos mais usados: toque no alimento, informe as gramas e pronto, sem foto (ex.: whey, creatina). Os macros são recalculados pelas gramas.
- Botão **Alimentos** no topo da Dieta lista o que está guardado (por 100 g) e permite apagar. Mesmo nome = mesmo alimento; o lançamento mais recente atualiza os valores. Junta com a nuvem e com o backup.
- Ao mudar as gramas, a medida caseira some (deixava de valer).

## 17/12/2026 · Dieta: saldo semanal (publicado no oficial)
- Cartão **Semana** (segunda a domingo) na aba Dieta: saldo até ontem (kcal abaixo ou acima da meta), média por dia para fechar a semana na meta nos dias que faltam (hoje incluso), gráfico de seg a dom com a diferença de cada dia fechado, total da semana contra 7 × meta e proteína média.
- No cartão do dia, quando o saldo da semana muda a conta: "Pelo saldo da semana, hoje cabem X kcal".
- Dia passado sem registro conta como na meta (não vira saldo). Se compensar tudo ficar abaixo de 80% da meta, aparece aviso para não apertar demais. Semana passada mostra "Semana fechada" com o saldo final.

## 17/12/2026 · Página Dieta com fotos (publicado no oficial)
- Aba nova **Dieta** no rodapé e atalho no Início. Meta do dia = gasto do dia (média de 14 dias do Apple Saúde, ativa + repouso, ou fórmula de Mifflin com idade, altura, peso e atividade) menos o déficit ou mais o superávit escolhido (leve, moderado, forte). Proteína e gordura em g por kg de peso (padrão por objetivo, editável); o carboidrato completa as calorias. Peso vem da aba Medidas.
- Registrar refeição: tipo, dia e hora, até 3 fotos da mesma refeição e um texto opcional. "Calcular com IA" manda as fotos reduzidas (1024 px) para o servidor de IA do Jardim Digital (rota `refeicao`, Claude Haiku 5.5), que devolve cada alimento com gramas, medida caseira e macros (Tabela TACO), uma observação frente à meta e o que não deu para ver. Gramas editáveis (macros recalculam na hora), itens removíveis e alimento à mão.
- Tela do dia com calorias e barras de proteína, carbo e gordura contra a meta, lista das refeições e gráfico dos últimos 7 dias.
- Dados em `DB.dieta` (nuvem, backup e Restaurar juntam por id; apagadas não voltam). Só 1 miniatura de 160 px por refeição, guardada por 14 dias.

## 16/12/2026 · Botões − e + mais confiáveis (publicado no oficial)
- Os botões saíram de dentro do <label> do campo: no iPhone o toque às vezes ia para o campo em vez do botão. Agora o toque nunca abre nem fecha o teclado.
- O passo é dado ao soltar o dedo; arrastar a série para apagar ou rolar a tela começando num botão não muda o valor. Segurar o botão repete o passo.
- Área de toque um pouco maior (30 px, mais 5 px para fora da borda) e o campo pisca em laranja a cada passo.
- Na série marcada, a diferença para a última vez agora mostra a unidade e a cor ("−15 kg" em vermelho, "+10 reps" em verde) e se atualiza na hora ao usar − e +. Antes aparecia só "−15", parecendo o passo do botão.

## 12/12/2026 · Esqueci a senha na conta
- Tela de entrar com a conta ganhou "Esqueci a senha": manda o e-mail de recuperação pelo servidor de contas (`conta/recuperar`). O link abre o Jardim Digital, que pede a senha nova; a mesma senha vale aqui. Aplicado na cópia de testes e no oficial. Depende do envio de e-mail ligado no Supabase do Jardim.

## 12/12/2026 · Botões − e + nas séries (publicado no oficial)
- Na tela Treino, cada campo de carga e de reps ganhou um − à esquerda e um + à direita, discretos (cinza, acendem em laranja ao tocar). O número fica no centro e a unidade (kg, reps, s ou a diferença para a última vez) passa para baixo dele.
- Reps: de 1 em 1. Exercício por tempo: de 5 em 5 s.
- Carga com passo proporcional: abaixo de 10 kg, 1 kg; de 10 a 29,5 kg, 2,5 kg; de 30 a 99,5 kg, 5 kg; a partir de 100 kg, 10 kg. Descendo, vale o passo da faixa de baixo (100 → 95, 30 → 27,5). Exercício com `[barras]` sobe de 1 em 1 placa.
- Campo vazio: o + copia o valor da série anterior. Os botões não abrem o teclado.

## 06/12/2026 · Evolução: filtros parados e valores nos gráficos (publicado no oficial)
- As fileiras de chips da Evolução (grupamentos e exercícios) guardam a rolagem lateral: tocar num chip não faz a fileira voltar ao começo.
- Todos os gráficos de linha e barras (volume, média móvel, carga máx, e1RM, tonelagem, frequência, peso, gordura e os do Saúde) mostram data e valores ao encostar ou arrastar o dedo. Tocar fora esconde.
- Rótulos do eixo X não se sobrepõem mais no fim (era o "02/1202/12").
- "Últimos treinos": tocar numa linha abre o treino logo abaixo (exercícios, séries e volume de cada um), com os do grupo filtrado destacados na cor do grupo. Botão "Abrir no Histórico" leva à sessão completa.
- Menu de baixo ganhou a aba Saúde (entre Medidas e Backup); com 7 abas, o fundo do ícone ativo ficou um pouco mais estreito para caber no iPhone.

## 05/12/2026 · Conta única (a mesma conta do Jardim Digital)
- Tela Backup ganhou o botão "Conta": entrar com e-mail e senha ou com Google (o botão do Google aparece quando o provedor estiver ligado no Supabase do Jardim). Com a conta ligada, o aparelho acessa a nuvem e a busca do Saúde sem a senha do servidor.
- Ligar a conta: entrar com ela uma vez num aparelho que já tem a senha do servidor (o app faz isso sozinho). Em aparelho novo, basta entrar com a conta já ligada.
- Worker: aceita a sessão da conta (conferida na função `ia` do Jardim, rota `conta/sessao`) além da senha; rotas `POST /conta/vincular` e `GET /conta`; tabela `contas` no D1 (até 3 contas). O Atalho do iPhone continua com a senha.
- Aplicado na cópia de testes e no oficial; quem usa só a senha não percebe diferença.

## 05/12/2026 · Gnosys publicado no oficial
- Aprovado pelo Lucas ("vamos"). Logo revisada: estrela 20% menor, com margem de respiro para a borda arredondada do iPhone, setas e anilha mais grossas.
- `app/index.html` = teste (com o link do manifest), `app/icones/` com a logo nova, manifest `name`/`short_name` = Gnosys.
- No iPhone: apagar o atalho antigo, adicionar de novo pelo Safari e colar a senha do servidor uma vez.

## 05/12/2026 · Nome Gnosys (em teste em /Treino/teste-saude/)
- Lucas escolheu o nome **Gnosys** (tema Magia do Caos). Ícone: Estrela do Caos com uma anilha no centro, setas em brasa, fundo grafite.
- Teste: `<title>` e `apple-mobile-web-app-title` = Gnosys, abertura "GNOSYS · Treino é ritual.", ícones em `app/teste-saude/icones/`.
- O endereço e o armazenamento continuam os mesmos (`/Treino/`), então nenhum dado muda. Ícone e nome no iPhone só trocam reinstalando o atalho (uma vez, levando ao oficial).

## 05/12/2026 · Marca "Brasa refinada" (em teste em /Treino/teste-saude/)
- Escolhida pelo Lucas entre 3 direções (proposta no artifact "Marca do Treino"). Base: Pulso e halter, nome Treino, frase "Mais forte que ontem.".
- Ícone redesenhado: traço mais grosso, um pico alto, anilhas maiores, brilho brasa no fundo. Só em `app/teste-saude/icones/` por enquanto; o oficial segue com `app/icones/`.
- Tela de abertura (ícone + TREINO + frase, some em 0,7 s), logo pequena no topo do Início, saudação "Bom treino, Lucas".
- Paleta: Grafite #0E0F0D, Brasa #FF8A3D, Osso #F3F1EA, Recorde #F2C14E, Evolução #5FD08A. Barlow Semi Condensed para marca, títulos e números.
- Ao levar para o oficial: copiar os ícones para `app/icones/` e preservar o head do `app/index.html`. No iPhone o ícone novo exige remover e adicionar o atalho (e colar a senha do servidor de novo).

## 05/12/2026 · Logo do app (Pulso e halter)
- Escolhida pelo Lucas entre 3 opções: linha de batimento com anilhas nas pontas (treino + Apple Saúde), fundo grafite e laranja Brasa.
- `app/icones/` (SVG, 32, 192, 512 e `apple-touch-icon` 180) + `app/manifest.webmanifest`. Só linhas novas no `<head>`, o resto do app não mudou.
- No iPhone o ícone da Tela de Início só troca ao remover e adicionar de novo (e o ícone novo começa sem a senha do servidor).

## 05/12/2026 · Saúde no endereço oficial + todos os dados na nuvem
- Aprovado pelo Lucas: `app/index.html` (oficial) passa a ser a versão com a tela Saúde (`app/teste-saude/` fica igual, para testes).
- Nuvem: `GET/POST /dados` e `GET /dados/versoes` no Worker (mesmo token do Saúde). O app sobe tudo (sessões, medidas,
  plano, saúde) 3 s depois de cada mudança e traz a versão da nuvem ao abrir e ao voltar para o app. Conflito entre
  aparelhos: junta sessões e medidas por id. O servidor guarda as 10 últimas versões (tabelas `dados_partes`, `dados_versoes`).
  O aparelho continua com uma cópia local, para abrir rápido e funcionar sem internet. Aba Backup mostra o estado da nuvem.
- Importar backup substitui também a versão da nuvem.
- Saúde: valor "210.146" vinha sendo lido como 210 mil (agora ponto = decimal) e o mesmo dia somado em dobro (agora fica o maior).

## 04/12/2026 · busca automática do Apple Saúde (em teste em /Treino/teste-saude/)
- Servidor: `POST /saude` recebe o envio do Atalho do iPhone (listas paralelas por tipo, ver `docs/ATALHO-SAUDE.md`)
  e guarda as amostras na tabela `amostras`; `GET /saude` passou a exigir o token; `GET /saude/ultimo` mostra o último envio.
- Workflow: o job do Worker cria o banco D1 na primeira vez, aplica o schema, publica e grava a senha `TOKEN_SAUDE`.
- App (teste): *Busca automática do iPhone* na tela Saúde (endereço + senha). Busca sozinho ao abrir e ao voltar para o app.

## 04/12/2026 · Apple Saúde (em teste em /Treino/teste-saude/)
- Nova tela **Saúde** (tile na tela Início): importa o `exportar.zip` do app Saúde e mostra sono com fases,
  horário de dormir e acordar, gasto calórico ativo e em repouso, meta de movimento, passos, minutos de exercício,
  FC de repouso, VFC, VO₂ máx., peso do Saúde e a lista de treinos do Apple Watch, em 7, 30, 90 dias ou 1 ano.
- O arquivo é lido no próprio iPhone, em pedaços (aguenta arquivos de GB). Fica guardado só o resumo por dia em
  `treino-saude-v1`, separado dos treinos. Quando iPhone e Watch medem a mesma coisa, vale a origem com o maior total do dia.
- Histórico: a sessão aberta mostra o treino do Watch do mesmo dia (duração, kcal, FC média e máxima).
- Backup exportado passa a levar os dados do Saúde (`saude`); restaurar continua aceitando backups antigos.
- `app/index.html` (endereço oficial) ainda não mudou: a versão nova está em `app/teste-saude/` para aprovação.

## 03/12/2026 · app antigo: tela sem tremida e sem faixa preta
- Refeita a arquitetura de posicionamento: o JS não mede nem mexe mais no layout. O `#shell` fica fixo nas
  quatro bordas da tela (some a faixa preta embaixo das abas, que vinha de uma altura menor que a tela) e,
  ao tocar num campo, quem leva o campo para cima do teclado é o próprio iOS, num movimento só (some a
  tremida, que vinha de vários reajustes seguidos de altura, posição e rolagem). Visual e funções iguais.

## 03/12/2026 · app antigo: arrastar a série para apagar
- `app/index.html` (app antigo) ganhou só isto: arrastar a série para a direita apaga, com "Desfazer" por 5 s.
  Arrasto curto volta ao lugar; toque no ✓ e nos campos continua igual. Nada mais mudou no app.
- A v2 de teste passa a ser publicada junto, em `app/v2/` (endereço `/Treino/v2/`).

## 03/12/2026 · viewport do iPhone igual ao app antigo (v0.1.8)
- Portada do app antigo a arquitetura de viewport (página fixa, #shell com a altura do visualViewport, só o #app
  rola, zoom desligado): tira o "repique" ao tocar num campo e a faixa preta embaixo da barra de abas.

## 03/12/2026 · dados de exemplo não se misturam (v0.1.7)
- O app da Tela de Início do iPhone ficou com os dados de exemplo e um treino em andamento feito com eles,
  e a "última vez" vinha do exemplo. Agora importar um backup apaga os dados de exemplo e descarta esse
  treino em andamento; um rascunho com exercício que não existe mais também é descartado.

## 03/12/2026 · editar série marcada e nome do exercício (v0.1.6)
- Série já marcada (✓) pode ser editada: carga e reps salvam a cada dígito e a variação e o total do topo
  se recalculam na hora.
- Tocar no nome do exercício (✎) abre a edição: renomear em todo o histórico (as sessões continuam ligadas,
  o id não muda), trocar por um exercício que já existe (a comparação passa a usar o histórico dele) ou
  usar como exercício novo só neste treino.

## 03/12/2026 · arrastar para apagar série (v0.1.5)
- Arrastar uma série para a direita apaga (a linha fica vermelha com "Apagar" a partir de ~90 px).
  Arrasto curto volta ao lugar. Aparece "Desfazer" por 6 s. Toque no ✓ e nos campos continua igual.

## 03/12/2026 · concluir série e variação (v0.1.4)
- De volta do app antigo: ao marcar uma série, aparece a diferença para a mesma série da última vez
  (carga primeiro; se a carga é igual, reps), por exemplo "▲ +5 kg vs 25×12".
- De volta: botão "Concluir exercício" com séries efetivas, carga máxima, volume e melhor e1RM contra a última vez,
  tabela série a série e aviso de recorde. Ao concluir, o cartão recolhe com o resumo (e "Editar" para reabrir).
- Aquecimento aparece como "AQ" e fica fora da numeração e da comparação.

## 03/12/2026 · resumo da importação (v0.1.3)
- O iPhone tinha recebido um backup antigo (até 12/07/2026, com Treino D). Agora, ao importar, aparece um resumo
  com o período das sessões e a data em que o arquivo foi exportado, para perceber na hora se o arquivo é antigo.
- Importar um backup mais novo substitui o plano importado antes (o Treino D antigo não fica sobrando).

## 03/12/2026 · importar backup no iPhone (v0.1.2)
- Corrigido: no Safari do iPhone, escolher o .json não fazia nada. O seletor de arquivo agora fica dentro da
  página e sem filtro de tipo (o iOS deixava o backup cinza ou não avisava a escolha), e a leitura usa FileReader.
- Cada etapa avisa ("Lendo…", "Importando…") e qualquer falha mostra o motivo. Ao terminar, abre o Histórico.
- O botão "Importar backup" da tela inicial já abre o seletor, sem passar pelo Perfil.

## 02/12/2026 · importação do backup real no rascunho-v2
Testado com o backup real do iPhone (`backup-treino-2026-12-02.json`: 266 sessões, 78 medidas, plano PPL).
O backup não foi para o repositório (é público).
- Corrigido: reimportar trocava "Tríceps corda" (kg) por "Tríceps corda [barras]" (placas) e multiplicava a
  carga por 5. Agora cada exercício guarda a chave do nome original. Os de placas aparecem como "… (placas)".
- Corrigido: sessões de mesociclos antigos ("Treino A: Peitoral…") viravam o "A" do plano atual ("Treino A: Perna").
  Só ligam ao plano quando o nome bate; as outras mostram o nome original no Histórico.
- Corrigido: fita por lado ("Bíceps D/E", "Coxa D/E", "Pant. D/E") virava chave errada e a Perimetria não aparecia
  (a tela procurava "cintura"). Agora guarda cada lado e a média; tela Corpo mostra qualquer medida de fita, com Glúteo.
- Massa magra calculada por peso × (1 − gordura%) quando o backup não traz.
- Técnica por exercício e observação da sessão passam a ser importadas.
- Conferência: 6.243 séries válidas e 2.835,6 t no total, iguais às fórmulas do app antigo; importar duas vezes não duplica.


## 02/12/2026 — hospedagem
- App movido de `index.html` (raiz) para `app/index.html`, sem alteração de conteúdo.
- Publicação no GitHub Pages por GitHub Actions (só a pasta `app/`); endereço e dados do iPhone mantidos.
- Adicionados `worker/` (Cloudflare Worker + D1, ainda sem uso), `docs/` e `CLAUDE.md`.
- Proposta de reestruturação guardada em `rascunho-v2/`, fora da publicação.

## 05/12/2026 (05/12d)
- Importar backup com a nuvem ligada agora JUNTA com os dados existentes (por id e por dia + treino), sem duplicar.
- Rodapé: no ícone da Tela de Início (iOS 26) o app ocupa a tela toda, sem a faixa preta embaixo da barra de abas.

## 05/12/2026 (05/12f)
- Importar o exportar.zip do Saúde junta com os dias que já existiam (Atalho) e o histórico sobe para a nuvem.
- Se o histórico não couber no aparelho, fica só na nuvem e o app busca de lá ao abrir (nunca sobe versão sem ele).
- Aba Backup mostra uma linha de diagnóstico da tela (investigação da faixa do rodapé).

## 05/12/2026 (05/12g)
- Saúde: card "Análises do histórico" com frases automáticas, tendência mensal de 24 meses (sono, FC repouso, VFC, peso, kcal, passos, VO2, treinos/mês), comparativo 30 dias x 30 anteriores x há 1 ano e treino x recuperação.
- Importar backup que traz o Saúde junto agora junta com os dias que já existiam (Atalho), em vez de substituir.
- Novos campos diários vindos do histórico: andares, luz do dia, SpO2, respiração, temperatura do pulso, FC mín./máx. do dia, FC caminhando.

## 05/12/2026 (05/12h)
- Grupamento: nenhum exercício do histórico cai mais em Outros (Manguito e Elevação unilateral polia em Ombros; Supra e Infra em Abdome; Flexor Vertical em Coxa; Puxador, Pull-Down e Depressão escapular em Dorsais; Crussifixo em Peitoral).

## 05/12/2026 (05/12i)
- Saúde: botão "Média móvel" (7 dias nos períodos curtos, 30 dias em 90 dias e 1 ano) em sono, gasto calórico, passos, FC de repouso e peso.
- Rodapé: no ícone, html e body também passam a ter a altura da tela inteira.

## 05/12/2026 (05/12k)
- Backup: cartão "Ligar a nuvem neste aparelho" com botão Colar senha (uma vez só, sem digitar). Linha "Tela:" no topo da aba.
- Medidas da tela vão para a nuvem junto com o uso (workflow mostra), para resolver o rodapé sem print.
- Histórico do Saúde (2.654 dias) gravado na nuvem pela carga pendente (versão 19).

## 05/12/2026 (05/12m)
- Nuvem nunca é sobrescrita: importação e aparelho novo sempre juntam com a nuvem (servidor responde 409 e o app junta); Saúde junta por dia.
- Senha errada: o cartão volta como "Senha da nuvem errada" com o botão de colar; o colar limpa Bearer, crases e espaços invisíveis.

## 05/12/2026 (05/12o)
- Rodapé: medido no ícone (área visível 812 de 874 pt; o iOS não desenha abaixo). Barra de status passa a "black" para a página ocupar até o fim; se faltar tela, a barra de abas fica inteira (sem recuo) em vez de cortada.

## 06/12/2026 (06/12b)
- Saúde: o Atalho agrupado por dia somava leituras pontuais (FC repouso 212 bpm, VFC 1.600 ms, peso 1.368 kg). Agora o app desfaz a soma pela mediana do último ano (até 6 leituras) e descarta o que for impossível; os dias já gravados são corrigidos ao abrir e a correção sobe para a nuvem.
- Análises: opção "Tudo" no gráfico mensal, com todo o histórico desde 08/2019.
