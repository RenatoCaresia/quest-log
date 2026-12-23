# Regras do jogo

Esta é a fonte da verdade das regras de gamificação. Os valores abaixo foram confirmados pelo Renato em 2026-11-26 e multiplicados por 10 em 2026-11-27, para os números serem mais satisfatórios sem mudar o ritmo de progressão. Na mesma data, a nota e as conquistas ganharam mais peso. Um valor só muda junto com um teste que descreve a mudança. Valor que não está aqui não é inventado no código: vai para "Decisões pendentes" e é decidido antes.

## XP

| Ação | XP |
| --- | --- |
| Concluir um filme | 500 |
| Concluir uma série | 1.500 |
| Concluir um livro | 1.500 |
| Concluir um jogo | 2.000 |
| Dar nota a um item concluído | 200 |
| Descobrir uma conquista | De 500 a 5.000, [conforme a raridade](#conquistas-secretas) |
| Completar uma side quest ou meta | Metade do XP base dos itens pedidos |
| Abandonar ou pausar um item | 0, sem penalidade |
| Adicionar um item ao backlog | 0 |

- Cada item dá XP de conclusão uma única vez. Concluir de novo (reassistir, rejogar, reler) não dá XP. Decidido em 2026-12-01.
- Só a primeira nota de um item dá XP. Mudar a nota depois é livre, mas não dá XP de novo. Decidido em 2026-12-01.
- Desmarcar a conclusão gera eventos negativos que estornam o XP da conclusão e o da nota daquele item. Concluir e avaliar de novo devolve os dois, então no total cada um conta uma vez. Decidido em 2026-12-01.
- Registrar o progresso dentro de um item (página do livro, episódio da série) não dá XP: o XP vem da conclusão. Decidido em 2026-12-02 (QL-10).
- Adicionar um item ao backlog não dá XP, para adicionar à vontade não inflar o nível. Decidido em 2026-12-03 (QL-03).
- Adicionar já como Concluído dá o XP da conclusão, como concluir pela ficha, e conta para as quests, as metas e as conquistas. Desfazer ou tirar do backlog devolve, pela regra de tirar. Decidido em 2026-12-17.
- O XP vale também para o que já estava concluído e avaliado antes de ele existir: ao entrar, a QL-05 dá a cada pessoa o XP das conclusões e das notas que ela já tem. Decidido em 2026-12-07.
- Tirar um item do backlog estorna o XP que ele ainda vale (o da conclusão e o da nota), como desmarcar a conclusão. Assim, adicionar, concluir e tirar várias vezes não acumula XP. Decidido em 2026-12-07.
- Com tudo isso, o XP de cada item é sempre o do estado atual dele: o XP da mídia, se está concluído, mais 200, se tem nota.

## Status de um item

Um item do backlog está sempre em um destes status: Quero, Em andamento, Pausado, Concluído ou Abandonado. Em andamento aparece com o nome da mídia: Lendo, Assistindo ou Jogando. Tabela decidida em 2026-12-01; cada célula vira um teste da QL-04.

| De \ Para | Quero | Em andamento | Pausado | Concluído | Abandonado |
| --- | --- | --- | --- | --- | --- |
| Quero | — | ✓ | ✗ | ✓ | ✓ |
| Em andamento | ✓ | — | ✓ | ✓ | ✓ |
| Pausado | ✓ | ✓ | — | ✓ | ✓ |
| Concluído | ✗ | ✓ (desmarcar) | ✗ | — | ✗ |
| Abandonado | ✓ | ✓ | ✗ | ✓ | — |

- **Pausado** só vem de Em andamento: não dá para pausar o que não começou.
- **Concluído** vem de qualquer outro status.
- **Sair de Concluído** só é possível desmarcando a conclusão, e o item volta para Em andamento, com o estorno do XP.
- As 15 transições permitidas e as 5 proibidas viram testes.
- **Ao adicionar,** o item entra como Quero, ou já como Em andamento, Concluído ou Abandonado, se a pessoa escolher. Pausado não: ele só vem de Em andamento. Decidido em 2026-12-17.
- **A data do status é da pessoa:** ela vem com a de hoje, e dá para trocar por uma anterior, nunca no futuro, em todos os status menos Quero. Ela vale para o que se mostra e para o filtro de ano do Backlog. O XP, as side quests, as metas, as conquistas e as páginas e os episódios do ano contam sempre pelo dia em que a mudança foi registrada, para uma data antiga não dar nem tirar prêmio. Decidido em 2026-12-17.
- **Na trajetória do Perfil,** cada obra concluída conta uma vez, no mês e no ano da data da pessoa. As páginas lidas e os episódios vistos continuam no ano em que foram registrados. Decidido em 2026-12-22 (QL-13).

## Progresso dentro de um item

Só livros (página) e séries (temporada e episódio) têm progresso; filmes e jogos não. Decidido em 2026-12-02 (QL-10). Cenários em [`features/ql-10-progresso.feature`](features/ql-10-progresso.feature).

- O progresso não dá XP: o XP vem da conclusão. Chegar à última página ou ao último episódio só sugere concluir; quem decide é a pessoa. Decidido em 2026-12-02.
- Só se registra com o item em andamento. Em Pausado e Abandonado, o progresso aparece sem poder mudar; em Quero e em Concluído, ele não aparece. Concluir e desmarcar não mexem nele. Decidido em 2026-12-07.
- O progresso se corrige livremente, para frente e para trás. Voltar desconta das páginas lidas ou dos episódios vistos do ano. Decidido em 2026-12-07.
- A página vai de 1 ao total de páginas. O total vem da Open Library, e a pessoa pode corrigir, porque cada edição tem um número de páginas; sem o número na fonte, ela informa. O total vai até 10.000 e não pode ficar menor que a página atual. Sem o total, a página vai até 10.000, sem a barra e sem a sugestão de concluir. Decidido em 2026-12-07.
- Na série, os episódios de cada temporada vêm do TMDB, sem os especiais (temporada 0). Mais um episódio depois do último da temporada leva ao primeiro da próxima.
- Como trava contra números errados, uma série vai até 200 temporadas, e cada temporada vai de 1 a 10.000 episódios. Decidido em 2026-12-07.
- As páginas lidas e os episódios vistos de um ano somam o que o progresso avançou naquele ano, no fuso de quem usa. O primeiro registro de um item conta inteiro: informar a página 120 soma 120 páginas. O total de um ano nunca fica abaixo de zero, e tirar um item do backlog desconta o progresso dele, como o XP é estornado. Decidido em 2026-12-07.
- O zero vale para cada item, dentro de cada ano: voltar ou tirar um item desconta só o que ele mesmo avançou no ano, e nunca as páginas ou os episódios de outro. Ex.: um livro lido até a página 120 em 2026 e tirado do backlog em 2027, num ano em que outro livro teve 50 páginas lidas, deixa 2027 com 50 páginas. Decidido em 2026-12-07.
- As páginas lidas e os episódios vistos desde sempre, no Perfil, são a soma dos anos, de cada ano desde o ano em que a conta foi criada até o de hoje, no fuso de quem usa. Assim, o número de um ano nunca passa o de desde sempre. Decidido em 2026-12-14.

## Níveis

XP total necessário para chegar ao nível *n*:

```
XP(n) = 500 · n · (n − 1)
```

| Nível | XP total |
| --- | --- |
| 1 | 0 |
| 2 | 1.000 |
| 3 | 3.000 |
| 4 | 6.000 |
| 5 | 10.000 |
| 10 | 45.000 |
| 20 | 190.000 |

Nível a partir do XP: `n = piso((1 + raiz(1 + 0,008 · XP)) / 2)`.

Subir do nível *n* para o *n + 1* custa 1.000 · *n* de XP: cada nível pede 1.000 a mais que o anterior.

- Não existe nível máximo: o nível segue a fórmula para qualquer XP. Decidido em 2026-11-27.
- XP negativo é um erro: o XP total nunca fica abaixo de zero, então um valor negativo indica bug em outra parte do sistema. Decidido em 2026-11-27.

Os títulos abaixo são provisórios (ver "Para revisar depois").

| Níveis | Título |
| --- | --- |
| 1 a 4 | Aprendiz |
| 5 a 9 | Aventureiro |
| 10 a 19 | Veterano |
| 20 ou mais | Lenda |

## Conquistas secretas

Aprovadas pelo Renato em 2026-12-16 ([cenários](features/ql-06-conquistas.feature)). O catálogo é privado e fica fora deste repositório, que é público: aqui entram só as regras gerais.

| Raridade | XP |
| --- | --- |
| Incomum | 500 ou 1.000, conforme a conquista |
| Rara | 1.500 |
| Épica | 2.500 |
| Lendária | 5.000 |

- **Nada conta que um segredo existe** antes da descoberta: nem lista, nem total, nem placar, nem pista.
- **Cada conquista se descobre uma vez só.** A descoberta fica para sempre, com a data, o XP daquele dia e as obras que a explicam, mesmo que a pessoa desmarque ou tire as obras, ou que o valor mude no catálogo.
- **Uma combinação pede todas as obras concluídas na mesma conta**, em qualquer ordem e sem prazo, a não ser que a conquista diga outra coisa. Uma edição equivalente vale pela obra; duas edições da mesma obra contam uma vez. Um volume único, um box ou uma coletânea que traz o livro inteiro vale como o livro. Decidido em 2026-12-16.
- **Uma data vale no fuso da conta**, pelo dia em que a pessoa registrou. Mudar de fuso depois não muda esse dia.
- **Uma sessão é a primeira conclusão da obra ou um "Assisti de novo".** Desmarcar e concluir de novo não cria outra. Rever não dá de novo o XP da obra nem o da nota, e não conta para as side quests nem para as metas.
- **Cada obra tem no máximo uma sessão por dia**, contando o dia da conclusão. Um segundo "Assisti de novo" no mesmo dia não cria outra. Decidido em 2026-12-16.
- **Uma temporada termina** quando o progresso chega ao último episódio dela, ou passa dele, ou quando a série é concluída. Voltar o progresso para antes do fim desfaz a temporada, mas não uma conquista já descoberta.
- **Numa data, vale a primeira vez que a temporada terminou.** Voltar e terminar de novo não conta, a não ser que a pessoa tenha voltado no mesmo dia: aí aquele registro é esquecido. Concluir a série inteira, ou vê-la de novo, também vale pela temporada. Uma temporada não vale pela série inteira. Decidido em 2026-12-17.
- **Uma conquista não desbloqueia outra:** nenhuma depende de XP, de nível ou de outra conquista.
- **Várias na mesma ação:** a mais rara conduz a apresentação; no empate, a de maior XP e, depois, a ordem do catálogo.
- **O fuso de quem usa** fica guardado na conta: o app grava o do navegador quando a pessoa entra e quando ele muda. Até gravar, vale America/Sao_Paulo. Os prazos das side quests e das metas usam o mesmo fuso. Decidido em 2026-12-10.
- **As dez conquistas antigas**, de 2026-12-10, não são mais dadas nem aparecem. O histórico e os 500 XP de cada uma ficam com quem as tinha. As regras delas estão no histórico do Git deste arquivo.

## Side quests

- Mídia: filme, série, livro, jogo ou qualquer uma.
- Quantidade: de 1 a 10 itens.
- Prazo: até 90 dias. O prazo termina às 23:59 do último dia, no fuso do usuário.
- Só contam itens concluídos depois da criação da quest. Vale a data da **primeira** conclusão do item: um item concluído antes da quest, desmarcado e concluído de novo depois, não conta. Decidido em 2026-12-01.
- No máximo 3 quests ativas ao mesmo tempo.
- Prazo vencido sem completar: a quest vira "falhou", sem perder XP.
- Recompensa com "qualquer mídia": metade da soma do XP base dos itens que contaram (ex.: 2 filmes e 3 jogos = 7.000 ÷ 2 = 3.500 XP). Até completar, a recompensa aparece como "a calcular". Decidido em 2026-12-01.
- Desmarcar um item que contou para uma quest já completada estorna a recompensa da quest, e ela volta a ficar ativa, ou vira "falhou" se o prazo já passou. Decidido em 2026-12-01.
- **Tirar do backlog** um item que contou para uma quest completada faz o mesmo que desmarcar a conclusão: estorna a recompensa. Concluir de novo, ainda no prazo, completa a quest outra vez, então no total a recompensa conta uma vez. Decidido em 2026-12-10.
- **Hoje conta como o 1º dia do prazo:** uma quest de 30 dias criada em 10/12 vai até 08/01, às 23:59; uma de 1 dia vai até hoje, às 23:59. O prazo vai de 1 a 90 dias. Decidido em 2026-12-10.
- **A contagem do que falta não inclui hoje,** nas quests e nas metas: no penúltimo dia, "Falta 1 dia", e no último, "Termina hoje". O prazo não muda. Decidido em 2026-12-15.
- **Uma conclusão conta para todas as quests ativas em que ela cabe** (ex.: um filme avança "Concluir 2 filmes" e "Concluir 3 itens"), e também para a meta do ano daquela mídia. Decidido em 2026-12-10.
- **Desistir:** dá para desistir de uma quest ativa. Ela sai da lista, sem XP, e libera a vaga. As completadas e as que falharam não têm "Desistir". Decidido em 2026-12-10.
- **O limite de 3 vale para criar:** uma quest completada que volta a ficar ativa (um item desmarcado) continua lá, mesmo passando de 3; até ficar com menos de 3, não dá para criar outra. Decidido em 2026-12-10.
- **A tela de Quests** mostra as ativas em cima, do prazo mais perto para o mais longe, e embaixo todas as completadas e as que falharam, da mais recente para a mais antiga. Decidido em 2026-12-10.

## Quests em conjunto

Decidido em 22/12/2026. Até três vagas independentes das individuais, de duas a seis pessoas e de 1 a 90 dias. O criador inicia depois de ao menos um aceite. Só entram os confirmados. A conversa é privada do grupo. Compartilhar no feed exige consentimento de todos.

Na cooperativa vale a soma das primeiras conclusões elegíveis até atingir a meta. Na mesma obra todos precisam concluí-la. Só contam primeiras conclusões durante a quest, sem itens privados. Uma saída antes do fim retira as contribuições. O bônus de cada participante é metade do XP base dos itens que contou, somente quando o grupo cumpre o objetivo. Desmarcar ajusta o bônus, sem duplicar XP. O catálogo de conquistas permanece privado.

## Metas anuais

- Uma por mídia.
- Quantidade: de 1 a 100 itens.
- Prazo: 31 de dezembro do ano da meta, às 23:59 no fuso do usuário.
- Contam todos os itens concluídos no ano da meta, inclusive os de antes de ela ser criada. Decidido em 2026-12-01.
- **O ano de um item é o da primeira conclusão dele**, como nas side quests: um filme concluído em 2025, desmarcado e concluído de novo em 2026 continua contando para 2025. Assim, concluir de novo não completa uma meta na hora. Decidido em 2026-12-11.
- Ficam fora do limite de 3 quests.
- A meta de leitura também mostra as páginas lidas no ano.
- **Recompensa:** metade do XP base dos itens pedidos, como a side quest (ex.: "Ler 24 livros" = 24 × 1.500 ÷ 2 = 18.000 XP).
- **A meta precisa pedir mais** do que a pessoa já concluiu naquela mídia no ano: com 5 filmes concluídos em 2026, a meta de filmes de 2026 vai de 6 a 100. Assim, criar uma meta nunca dá XP na hora. Decidido em 2026-12-10.
- **O ano da meta:** o ano de hoje, no fuso de quem usa. Em dezembro, dá para criar também a do ano seguinte, que começa do zero. Uma meta por mídia em cada ano. Decidido em 2026-12-10.
- **Apagar:** dá para apagar uma meta ativa, sem XP, e criar outra no lugar, que segue a regra de pedir mais. A meta completada não sai. Decidido em 2026-12-10.
- **Desfazer:** como a side quest. Desmarcar a conclusão ou tirar do backlog um item que contou para uma meta completada estorna a recompensa, e a meta volta a ficar ativa; completar de novo devolve o XP, então no total ele conta uma vez. Decidido em 2026-12-10.
- **A meta completada segue contando** ("31 / 30", com a barra cheia), sem dar XP de novo.
- **Ano encerrado sem completar:** a meta vira "falhou", sem perder XP, como a side quest.

## Itens do Perfil

Aprovados pelo Renato em 23/12/2026 (QL-13, parte 4). São 19 itens que vestem o cartão. Os livres continuam livres: os seis avatares, "Fita virgem", "Telhados", "Simples" e "Quatro cores".

**Por nível:**

| Nível | Item |
| --- | --- |
| 3 | Avatar Fita |
| 5 | Moldura Carretel |
| 8 | Fundo Locadora |
| 10 | Moldura Neon |
| 12 | Avatar Fantasma |
| 15 | Fundo Farol |
| 20 | Fundo Fora do ar e avatar Foguete |
| 30 | Moldura Ouro |

**Por completar uma meta anual,** de qualquer ano, que peça pelo menos:

| Meta | Mínimo | Fundo | Título |
| --- | --- | --- | --- |
| Filmes | 12 | Sala escura | Primeira Fila |
| Séries | 4 | Barras de cor | Só Mais Um Episódio |
| Livros | 4 | Luz de leitura | Rato de Sebo |
| Jogos | 3 | Fliperama | Última Ficha |

**Por completar quests,** individuais ou em conjunto:

| Quests | Item |
| --- | --- |
| 1 | Moldura Película |
| 10 | Avatar Projetor |

- **O mínimo da meta** evita que uma meta de um item dê o prêmio. Os quatro valem o mesmo em obras: 6.000 XP.
- **Conta a quest completada agora:** desfazer e completar de novo a mesma quest conta uma vez só.
- **O item ganho fica para sempre,** mesmo que a pessoa desmarque a obra, o nível volte ou a quest volte a ficar ativa.
- **Quem já cumpriu a condição** quando os itens chegarem ganha na hora, com um aviso só.
- **Os trancados aparecem** com um cadeado e o que falta.
- **O título escolhido** fica no lugar do título do nível no cartão, e os amigos também o veem. Sem escolha, vale o do nível.
- **Nenhum item dá XP.**
- **Nenhum item vem de uma conquista, por enquanto:** este repositório é público, e o nome ou o desenho contaria o segredo.

## Decisões pendentes

Toda regra nova que aparecer sem valor definido entra aqui e é decidida antes do TDD da funcionalidade.

Nenhuma no momento.

Histórico: as decisões de 2026-11-27 (nível máximo e XP negativo) e de 2026-12-01 (transições de status, Maratonista, fuso dos prazos, estorno de quest, troca de nota, concluir de novo, metas no meio do ano, quests de qualquer mídia) e de 2026-12-07 (XP retroativo e tirar do backlog) estão registradas nas seções acima.

## Para revisar depois

Regras que já têm um valor e podem ser usadas no código, mas que o Renato quer rever:

- **Títulos por nível:** o nível 12 parece cedo demais para "Veterano". As faixas e os nomes dos títulos vão ser revistos depois; até lá, a tabela de títulos vale como provisória.
