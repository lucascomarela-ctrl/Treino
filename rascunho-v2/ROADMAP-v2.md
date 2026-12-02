# Roadmap

## v0.1 — nova base (02/12/2026) ✅
- Estrutura igual à do Jardim Digital: PWA sem build + Worker + docs.
- IndexedDB com sessões, exercícios, planos, medidas, dados de saúde e perfil.
- Telas Treino, Histórico, Evolução, Corpo e Perfil no sistema visual Brasa.
- Regras de dados do app antigo já corrigidas (vírgula, decimal único, aquecimento fora, confirmação ao apagar).
- Importação do backup `.json` do app antigo.
- Worker com `/saude` (Atalho do iPhone), `/laudo` (foto de bioimpedância) e D1.

## v0.2 — migrar de verdade e ligar o iPhone
- [x] Ler o `index.html` atual (lucascomarela-ctrl/Treino) e ajustar o importador ao formato real.
- [ ] Importar o backup real do iPhone e conferir os números com o app antigo.
- [ ] Importar a planilha `.xlsx` do treinador na aba Plano e o "Enviar para o Claude".
- [ ] Fluxo completo do redesign: cartões A/B/C, painel da sessão, descanso, concluir/conferir/salvar, recorde.
- [ ] Publicar o Worker, criar o D1 e cadastrar `TOKEN_SAUDE` e `ANTHROPIC_API_KEY`.
- [ ] Montar o Atalho "Treino · enviar" e a automação diária; confirmar se *Encontrar treinos* existe no iOS.
- [ ] Casar a sessão com o treino do Watch (duração, kcal, FC).

## v0.3 — acompanhamento
- [ ] Resumo semanal no domingo (cron do Worker): sessões, tonelagem, recordes, peso/gordura, sono e VFC; por e-mail ou Telegram (a definir, igual ao Prumo).
- [ ] Metas com prazo (carga × reps, peso, % gordura) e barra de progresso.
- [ ] Sincronização entre aparelhos pelo D1.
- [ ] Carga inicial do histórico do Saúde a partir do "Exportar todos os dados" (processado no navegador).

## v0.4 — inteligência
- [ ] Sugestão de carga da próxima série (progressão dupla) e alerta de estagnação por exercício.
- [ ] Prontidão do dia: VFC + FC de repouso + sono → "dia de puxar" ou "dia de manter".
- [ ] Fotos de progresso com comparação lado a lado.

## Ideias
- App nativo leve (SwiftUI) só para ler o HealthKit em segundo plano, se o Atalho ficar limitado.
- Painel único com Prumo e Jardim Digital (XP somado entre os apps).
