## O que muda

## Por quê

Closes #

## Migration

Apague se não houver. As regras estão no `CLAUDE.md`, em "Banco (Supabase)".

- [ ] Só acrescenta, e o app publicado continua funcionando com ela: vai para a produção com o CI verde
- [ ] Muda ou apaga algo: este PR começa com "⚠️ Não junte ainda: falta a migration na produção"
- [ ] Aplicada no staging
- [ ] Aplicada na produção, antes de juntar

## Como testar

1.

## Critérios de aceite

- [ ] Cenários em `docs/features/` escritos ou revisados antes do código

## Testes

- [ ] As regras novas nasceram de um teste, e os commits mostram o ciclo red, green e refactor
- [ ] Limites testados com o valor exato, um abaixo e um acima
- [ ] Nenhuma regra usa a data real do sistema (relógio recebido como parâmetro)
- [ ] APIs externas simuladas, incluindo campo faltando, lista vazia, erro 500 e tempo esgotado
- [ ] Bug corrigido tem um teste de regressão
- [ ] Lint, tipos e suíte inteira passando localmente

## Design

Para mudanças visuais, conforme o checklist de [`docs/principios-de-design.md`](../docs/principios-de-design.md):

- [ ] Alinhamento na margem invisível ou no grid, texto à esquerda
- [ ] Um ponto focal e uma ação principal, com a hierarquia clara mesmo em tons de cinza
- [ ] Espaçamentos e tamanhos de texto da escala, com menos espaço dentro dos grupos que entre eles
- [ ] Contraste AA, cor nunca sozinha, alvos de toque de 44 px
- [ ] Animações curtas, com motivo, e respeitando o reduzir movimento

E as [regras de UX](../docs/principios-de-design.md#regras-de-ux):

- [ ] Sem clique a mais: poucas opções ficam à vista, com a de agora destacada
- [ ] A ação responde na hora em todos os lugares que mostram o dado, e volta com um aviso se falhar
- [ ] Blocos vizinhos na mesma linha, título em toda seção e um lugar só marcado na navegação
- [ ] O esqueleto padrão enquanto carrega, sem nada pular de lugar
- [ ] Datas e prazos claros e corrigíveis; ação sem volta com confirmação

## Prints ou vídeo
