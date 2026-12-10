"use client";

import { useId, useState, useTransition, type FormEvent } from "react";
import { Campo } from "@/components/Campo";
import { problemaDaNovaQuest, PRAZO_DA_QUEST, QUANTIDADE_DA_QUEST, QUESTS_ATIVAS_NO_MAXIMO, type NovaSideQuest } from "@/domain/quests/side-quests";
import type { Midia } from "@/lib/busca/resultado";
import { criarSideQuest } from "@/lib/quests/acoes";
import {
  ERRO_DE_CRIAR,
  explicacaoDaRecompensa,
  fimDaNovaQuest,
  MENSAGEM_DO_PROBLEMA,
  recompensaDaNovaQuestNaTela,
  tituloDaQuest,
} from "@/lib/quests/tela";

const OPCOES: { valor: Midia | null; rotulo: string }[] = [
  { valor: "filme", rotulo: "Filme" },
  { valor: "serie", rotulo: "Série" },
  { valor: "livro", rotulo: "Livro" },
  { valor: "jogo", rotulo: "Jogo" },
  { valor: null, rotulo: "Qualquer uma" },
];

/**
 * A nova side quest (docs/features/ql-07-quests-e-metas.feature, "Criar uma side quest"): a mídia,
 * a quantidade e o prazo, com o resumo, a recompensa e até quando ela vai. As regras são
 * conferidas aqui, para a tela explicar sem esperar, e de novo no banco.
 */
export function NovaQuest({
  ativas,
  fuso,
  agora,
  criar = criarSideQuest,
}: {
  ativas: number;
  fuso: string;
  /** O instante em que o servidor montou a página, para o servidor e o navegador mostrarem a mesma data. */
  agora: string;
  criar?: typeof criarSideQuest;
}) {
  const [midia, setMidia] = useState<Midia | null>("jogo");
  const [quantidade, setQuantidade] = useState(3);
  const [prazo, setPrazo] = useState("30");
  const [erroDoPrazo, setErroDoPrazo] = useState("");
  const [erro, setErro] = useState("");
  const [criada, setCriada] = useState("");
  const [criando, iniciar] = useTransition();
  const idDaQuantidade = useId();

  const dias = Number(prazo);
  const prazoValido = prazo.trim() !== "" && Number.isInteger(dias) && dias >= PRAZO_DA_QUEST.minimo && dias <= PRAZO_DA_QUEST.maximo;
  const nova: NovaSideQuest = { midia, quantidade, dias };

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro("");
    setErroDoPrazo("");
    setCriada("");
    // Um prazo vazio vale como 0: fora do intervalo, como qualquer outro inválido.
    const problema = problemaDaNovaQuest({ ...nova, dias: prazoValido ? dias : 0 }, ativas);
    if (problema === "prazo") return setErroDoPrazo(MENSAGEM_DO_PROBLEMA.prazo);
    if (problema) return setErro(MENSAGEM_DO_PROBLEMA[problema]);
    iniciar(async () => {
      // Sem rede, a Server Action lança o erro em vez de responder: para a tela, é a mesma falha.
      const resposta = await criar(nova).catch(() => ({ erro: ERRO_DE_CRIAR }));
      if (resposta.erro) return setErro(resposta.erro);
      setCriada(`Quest criada: ${tituloDaQuest(nova)}.`);
    });
  }

  return (
    <section aria-labelledby="titulo-da-nova-quest" className="nova-quest">
      <h2 id="titulo-da-nova-quest" className="m-0 text-subtitulo font-bold">
        Nova quest
      </h2>
      <form noValidate onSubmit={enviar} className="flex flex-col gap-6">
        <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
          <legend className="mb-3 p-0 text-rotulo font-bold tracking-[3px] text-texto-2 uppercase">Mídia</legend>
          <div className="flex flex-wrap gap-2">
            {OPCOES.map((opcao) => (
              <label key={opcao.rotulo} className="opcao-de-midia">
                <input
                  type="radio"
                  name="midia"
                  className="sr-only"
                  checked={midia === opcao.valor}
                  onChange={() => setMidia(opcao.valor)}
                />
                {opcao.rotulo}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <span id={idDaQuantidade} className="campo-rotulo">
              Quantidade
            </span>
            <div role="group" aria-labelledby={idDaQuantidade} className="contador-da-quest">
              <button
                type="button"
                aria-label="Diminuir a quantidade"
                disabled={quantidade <= QUANTIDADE_DA_QUEST.minima}
                onClick={() => setQuantidade(quantidade - 1)}
              >
                −
              </button>
              <output aria-live="polite">{quantidade}</output>
              <button
                type="button"
                aria-label="Aumentar a quantidade"
                disabled={quantidade >= QUANTIDADE_DA_QUEST.maxima}
                onClick={() => setQuantidade(quantidade + 1)}
              >
                +
              </button>
            </div>
            <p className="m-0 text-detalhe text-texto-2">De 1 a 10</p>
          </div>
          <Campo
            rotulo="Prazo em dias"
            type="number"
            inputMode="numeric"
            min={PRAZO_DA_QUEST.minimo}
            max={PRAZO_DA_QUEST.maximo}
            value={prazo}
            onChange={(evento) => setPrazo(evento.target.value)}
            dica="De 1 a 90 dias. Hoje conta como o 1º dia."
            erro={erroDoPrazo || undefined}
          />
        </div>

        <div className="resumo-da-nova-quest">
          <p className="m-0 text-corpo">{prazoValido ? tituloDaQuest(nova) : "Escolha um prazo de 1 a 90 dias."}</p>
          {prazoValido && <p className="m-0 text-detalhe text-texto-2">{fimDaNovaQuest({ agora: new Date(agora), fuso }, dias)}</p>}
          <p className="m-0 text-subtitulo font-bold">{recompensaDaNovaQuestNaTela(nova)}</p>
          <p className="m-0 text-detalhe leading-[1.5] text-texto-2">{explicacaoDaRecompensa(nova)}</p>
        </div>

        <div className="flex flex-col gap-2">
          <button type="submit" className="botao botao-principal" disabled={criando}>
            {criando ? "Criando…" : "Criar quest"}
          </button>
          {/* A região de status existe sempre, para o leitor de tela anunciar a quest criada. */}
          <div role="status">{criada && <p className="m-0 text-item font-bold text-livro">{criada}</p>}</div>
          {erro && (
            <p role="alert" className="m-0 text-item text-filme">
              {erro}
            </p>
          )}
        </div>
        <p className="m-0 text-detalhe leading-[1.5] text-texto-2">
          Você pode ter até {QUESTS_ATIVAS_NO_MAXIMO} quests ativas. Só contam os itens concluídos depois de criar a quest.
        </p>
      </form>
    </section>
  );
}
