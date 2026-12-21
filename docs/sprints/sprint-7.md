# Sprint 7 · As conquistas secretas

- **Período:** a partir de 16/12/2026; o fim, a combinar com o Renato.
- **Meta:** trocar as dez conquistas por segredos que a pessoa descobre sozinha, com a descoberta como o momento mais especial do app.
- **Cenários:** [`ql-06-conquistas.feature`](../features/ql-06-conquistas.feature), aprovados com as etapas em 16/12/2026.

O catálogo é privado: este repositório é público, e nele só entram o motor, o importador e exemplos inventados. Nomes, frases, condições, códigos, obras e quantidades não aparecem em commit, PR, teste, log nem documento.

## Como estava, e o que muda

| Parte | Antes da sprint | Impacto |
| --- | --- | --- |
| Regras | As dez ficam escritas no banco (`conquistas_cumpridas`) e de novo em `src/domain/conquistas/` | O motor lê as condições de tabelas privadas e fica só no banco: a tela não pode conhecer uma regra secreta |
| Gatilhos | Três caminhos desbloqueiam: o item, o fuso da conta e as side quests | Os três param de conceder; um novo confere só as regras que a mudança toca |
| XP | 500 fixos por conquista | O valor vem de cada descoberta e fica guardado nela |
| Histórico | O resumo tem só mídia, status e datas | O motor precisa do id da obra, do ano, da temporada e de cada sessão |
| XP da ação | Duas leituras, antes e depois: o XP de outra aba pode entrar na conta | A gravação devolve o que ela mesma deu, na mesma transação |
| Progresso | Registrar um episódio não mede XP | Terminar uma temporada pode descobrir, então passa a comemorar |
| Rever | Não existe | Nasce o "Assisti de novo", que registra uma sessão sem dar XP da obra |
| Comemoração | Cada som toca quando a animação chega nele | Imagem e som seguem a mesma partitura, calculada antes de começar |
| Perfil | Dez placas, no fim da página, com "1 de 10" e o placar | Só as descobertas, logo abaixo do nível; sem nenhuma, a seção não existe |

## Etapas

Cada etapa é um PR, menos a 1, que é só um protótipo, e a 6, que é privada.

1. **O protótipo audiovisual** (aprovado em 16/12/2026), antes de qualquer tela definitiva. Uma prévia privada, com nomes inventados e sem gravar XP, para o Renato ouvir e comparar:
   - a conclusão de hoje e só a subida de nível;
   - as quatro raridades separadas;
   - a conclusão, o nível e a Lendária numa cena só;
   - duas descobertas juntas;
   - o movimento reduzido e o som desligado.
2. **O motor no banco** (pronto em 16/12/2026), com o pgTAP antes: as tabelas privadas, a descoberta e o XP na mesma transação, a chave única por conta, o resultado da ação e três tipos de regra (combinação, data e mídias diferentes). Entra sem nenhuma conquista ativa, então nada muda para quem usa.
   - O catálogo fica no schema `segredos`, que a API não expõe e nenhum papel do app lê. Cada descoberta guarda uma cópia do nome, da frase, do XP e das obras, então continua igual se o catálogo mudar.
   - `sessoes` guarda a primeira vez que a pessoa viu cada obra, com o dia no fuso dela. O que já estava concluído entra com a data do primeiro XP de conclusão.
   - "Mídias diferentes" não precisou de um tipo próprio: é uma combinação com obras de mídias diferentes.
   - `mudar_item` grava e devolve só o XP e as descobertas daquela gravação. O app passa a usá-la na etapa 4.
   - Duas abas que concluem ao mesmo tempo as duas metades de uma combinação esperam uma pela outra. Conferido com duas conexões de verdade, porque o pgTAP roda numa só.
   - Cada conclusão confere só as conquistas que ela pode completar, e o tempo não cresce com o histórico da pessoa.
3. **A troca no Perfil** (concluída em 16/12/2026, #174): as dez saem de todos os caminhos, com o histórico e o XP guardados no banco, e entram a seção nova, a coleção e o detalhe. Os cenários da QL-04, da QL-07 e da QL-08 que citavam as dez mudaram junto.
   - A migration tira os gatilhos e as funções das dez e não toca em nenhum evento de XP. O saldo das 1.428 contas do banco local, 1.317 delas com conquistas antigas, ficou idêntico antes e depois.
   - A leitura de `public.conquistas` continua aberta, cada um só com as próprias, porque o app publicado ainda a lê até o PR ser juntado. Ela fecha na migration da etapa 4.
   - **Na produção, a migration e o PR entram juntos:** o Início publicado chama uma função que a migration apaga. Entre uma coisa e outra, o aviso das retroativas só deixa de ser marcado como visto; nada quebra nem se perde.
   - O app ainda não descobre nada, porque nenhuma conquista está ligada. Na prévia, a seção só aparece para quem tiver uma descoberta no banco.
4. **A descoberta na ficha** (concluída em 16/12/2026, #175), com a partitura nascida de TDD: o som de cada raridade, a telinha da conquista, a mesma para as quatro raridades, e todos os caminhos que gravam.
   - O status e a nota gravam por `mudar_item`, e a comemoração mostra só o que aquela gravação deu. Antes, a ficha lia o XP antes e depois, e o de outra aba podia entrar na conta.
   - A partitura (`src/lib/conquistas/partitura.ts`) calcula a cena inteira antes de começar: cada nota, cada degrau da barra e a hora da estrela. O som é marcado de uma vez, e a tela segue o relógio dele: num aparelho lento, a imagem perde quadros, mas não sai do tempo.
   - Sem descoberta, a comemoração é a de antes, com o mesmo som e os mesmos tempos.
   - A migration fecha a leitura de `public.conquistas`: o registro das antigas fica guardado, e só o banco o vê.
   - Entra sem nenhuma conquista ativa: para quem usa, a ficha continua igual até o primeiro grupo do catálogo.
   - **Na produção, a ordem importa:** a etapa 3 publicada, a migration desta etapa e só então o PR. O app de antes da etapa 3 ainda lê a tabela que esta migration fecha, e o desta etapa grava por `mudar_item`, que o motor criou.
   - Para testar na prévia, há conquistas inventadas em `supabase/exemplos/`, só para o staging, com outro arquivo que as apaga.
5. **As outras regras,** um PR para cada parte:
   - **O "Assisti de novo"** (na produção desde 16/12/2026, #176 e #182): na ficha do concluído, registra a sessão de hoje, no máximo uma por dia de cada obra, com "Desfazer". Não dá de novo o XP da obra nem conta para quests e metas, mas, no dia certo, descobre, com a mesma cena. Quem garante a sessão única é uma chave no banco, então dois toques ao mesmo tempo também dão uma só. A migration entra antes do PR, e o app de antes continua funcionando com ela.
   - **As temporadas** (pronto em 17/12/2026), pelo progresso que o app já guarda. Terminar uma conta sem a série inteira, e a ficha comemora logo abaixo do progresso, só quando ela descobre alguma coisa.
     - O progresso passa a gravar por `mudar_item`, como o status e a nota. O último episódio e a conclusão são duas gravações, e a ficha soma as duas numa cena só.
     - `temporadas_terminadas` guarda a primeira vez que cada temporada terminou, com o dia no fuso da pessoa, para as conquistas de data. As que já estavam terminadas entram com a data do último progresso, sem descobrir nada nem dar XP.
     - Terminar a temporada numa aba e concluir a outra metade da combinação noutra dá uma descoberta só. Conferido com duas conexões de verdade.
     - A migration entra antes do PR, e o app de antes continua funcionando com ela.
   - Anos, contagens, sequências, janelas de dias, pares e franquias.
6. **O catálogo, em privado:** o importador confere, liga cada obra ao id da fonte e faz um relatório por conquista. Ler, ligar, validar e ativar são passos separados. O primeiro grupo, o das regras que o motor já conhece, está ligado na produção desde 16/12/2026, depois do teste do Renato na prévia e de uma simulação em que ninguém ganhava XP. Os outros esperam a etapa 5.
7. **O que a pessoa já tinha visto:** primeiro uma simulação, com o XP que cada conta ganharia; depois do OK do Renato, as descobertas e o aviso único no Início.

## Cuidados

- **Sem conceder em dobro:** o caminho antigo é desligado na mesma migration que liga o novo, e o saldo de cada conta é comparado antes e depois.
- **O catálogo entra no staging e na produção pelo terminal do Renato**, como as migrations.
- **O código de uma conquista não vai para o navegador:** um número de ordem contaria quantas existem. A tela recebe um id sem significado.
- **Obras com mais de um id:** edições de livros e relançamentos de jogos aparecem separados nas fontes. O catálogo reconhece os equivalentes; o que faltar fica pendente, sem adivinhação.

## Trabalho fora da meta da sprint

- Em 18/12/2026, o Renato aprovou a busca de livros em português com uma segunda fonte (#121). Os critérios de identificação por ISBN e de agrupamento dos resultados estão na [QL-02](../backlog/QL-02.md).
- Em 19/12/2026, preparação dos [e-mails de conta](../emails-da-conta.md) para a abertura a outras pessoas (QL-01 e QL-12). O envio real requer configuração e teste pelo Renato nos dois ambientes.

## Acabamento do Backlog em paralelo à sprint (21/12/2026)

A [QL-04](../backlog/QL-04.md) abre em **Na lista** e reúne os concluídos em **Minha estante**, uma prateleira contínua por mídia. O ano de conclusão fica na estante. Os status e os dados gravados permanecem iguais.

## A comemoração das quests e das metas, em paralelo à sprint (21/12/2026)

Completar uma quest ou uma meta anual ganha uma cena própria, com as capas e a estante do ano da pessoa e uma música para cada uma. As decisões estão na [QL-07](../backlog/QL-07.md).

## Fichas das obras (21/12/2026)

A [QL-04](../backlog/QL-04.md) ganha detalhes por mídia, diário e histórico local. A mudança fica restrita às fichas e preserva a evolução do perfil em paralelo.

## O perfil completo, em paralelo à sprint (21/12/2026)

O Renato aprovou a proposta visual do Perfil. A [QL-13](../backlog/QL-13.md) tem as decisões e as cinco partes, e a primeira é a do cartão e dos favoritos. A etapa 5 das conquistas continua em pausa, a pedido do Renato.
