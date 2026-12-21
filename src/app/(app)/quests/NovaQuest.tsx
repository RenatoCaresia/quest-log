"use client";

import { useId, useMemo, useRef, useState, useTransition, type FormEvent } from "react";
import { Campo } from "@/components/Campo";
import { problemaDaNovaQuest, PRAZO_DA_QUEST, QUANTIDADE_DA_QUEST, QUESTS_ATIVAS_NO_MAXIMO, type NovaSideQuest } from "@/domain/quests/side-quests";
import type { Midia } from "@/lib/busca/resultado";
import { criarSideQuest } from "@/lib/quests/acoes";
import {
  ANCORA_DA_NOVA_QUEST,
  ERRO_DE_CRIAR,
  explicacaoDaRecompensa,
  fimDaNovaQuest,
  ID_DO_TITULO_DAS_QUESTS,
  MENSAGEM_DO_PROBLEMA,
  recompensaDaNovaQuestNaTela,
  tituloDaQuest,
} from "@/lib/quests/tela";
import { PRAZO_INICIAL } from "@/lib/quests/calendario";
import { useAbrirPeloEndereco } from "./abrir-pelo-endereco";
import { Calendario, type Navegacao } from "./Calendario";
import { Janela } from "./Janela";

const OPCOES: { valor: Midia | null; rotulo: string }[] = [
  { valor: "filme", rotulo: "Filme" },
  { valor: "serie", rotulo: "Série" },
  { valor: "livro", rotulo: "Livro" },
  { valor: "jogo", rotulo: "Jogo" },
  { valor: null, rotulo: "Qualquer uma" },
];

type Props = {
  ativas: number;
  fuso: string;
  /** O instante em que o servidor montou a página, para o servidor e o navegador mostrarem a mesma data. */
  agora: string;
  criar?: typeof criarSideQuest;
};

/**
 * A "+ Nova quest", que abre a janela de criar (docs/features/ql-07-quests-e-metas.feature, "Criar
 * uma side quest"). Com as 3 vagas ocupadas, no lugar do botão fica o porquê. Ao criar, a janela
 * fecha, e o foco vai para o título da lista, que diz quantas ativas há agora.
 */
export function NovaQuest({ ativas, fuso, agora, criar = criarSideQuest }: Props) {
  const [aberta, setAberta] = useState(false);
  const [criada, setCriada] = useState("");
  const janela = useRef<HTMLDialogElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  useAbrirPeloEndereco(ANCORA_DA_NOVA_QUEST, botao);

  function aoCriar(titulo: string) {
    setCriada(`Quest criada: ${titulo}.`);
    // Fechar devolve o foco ao botão; só depois ele pode ir para o título.
    janela.current?.close();
    document.getElementById(ID_DO_TITULO_DAS_QUESTS)?.focus();
  }

  return (
    <>
      {ativas >= QUESTS_ATIVAS_NO_MAXIMO ? (
        <p className="m-0 text-item text-texto-2">{MENSAGEM_DO_PROBLEMA.limite}</p>
      ) : (
        <button
          ref={botao}
          type="button"
          className="botao botao-principal"
          onClick={() => {
            setCriada("");
            setAberta(true);
          }}
        >
          + Nova quest
        </button>
      )}
      {/* A região de status existe sempre, para o leitor de tela anunciar a quest criada. */}
      <p role="status" className="sr-only">
        {criada}
      </p>
      {aberta && (
        <Janela ref={janela} titulo="Nova quest" aoFechar={() => setAberta(false)}>
          <Formulario ativas={ativas} fuso={fuso} agora={agora} criar={criar} aoCriar={aoCriar} aoCancelar={() => janela.current?.close()} />
        </Janela>
      )}
    </>
  );
}

/**
 * A mídia, a quantidade e o prazo, com o resumo, a recompensa e até quando a quest vai. As regras
 * são conferidas aqui, para a tela explicar sem esperar, e de novo no banco.
 */
function Formulario({ ativas, fuso, agora, criar, aoCriar, aoCancelar }: Required<Props> & { aoCriar: (titulo: string) => void; aoCancelar: () => void }) {
  const [midia, setMidia] = useState<Midia | null>("jogo");
  const [quantidade, setQuantidade] = useState(3);
  const [prazo, setPrazo] = useState(String(PRAZO_INICIAL));
  const [navegacao, navegar] = useState<Navegacao | null>(null);
  const relogio = useMemo(() => ({ agora: new Date(agora), fuso }), [agora, fuso]);
  const [erro, setErro] = useState("");
  const [criando, iniciar] = useTransition();
  const idDaQuantidade = useId();

  const dias = Number(prazo);
  const prazoValido = prazo.trim() !== "" && Number.isInteger(dias) && dias >= PRAZO_DA_QUEST.minimo && dias <= PRAZO_DA_QUEST.maximo;
  const nova: NovaSideQuest = { midia, quantidade, dias };

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro("");
    // Um prazo vazio vale como 0: fora do intervalo, como qualquer outro inválido.
    const problema = problemaDaNovaQuest({ ...nova, dias: prazoValido ? dias : 0 }, ativas);
    if (problema === "prazo") return;
    if (problema) return setErro(MENSAGEM_DO_PROBLEMA[problema]);
    iniciar(async () => {
      // Sem rede, a Server Action lança o erro em vez de responder: para a tela, é a mesma falha.
      const resposta = await criar(nova).catch(() => ({ erro: ERRO_DE_CRIAR }));
      if (resposta.erro) return setErro(resposta.erro);
      aoCriar(tituloDaQuest(nova));
    });
  }

  return (
    <form noValidate onSubmit={enviar} className="flex flex-col gap-4 md:gap-6">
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

      <div className="grid grid-cols-2 gap-4">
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
          onChange={(evento) => {
            setPrazo(evento.target.value);
            navegar(null);
          }}
          dica="De 1 a 90 dias. Hoje conta como o 1º dia."
          erro={prazoValido ? undefined : MENSAGEM_DO_PROBLEMA.prazo}
        />
      </div>

      <Calendario
        relogio={relogio}
        prazo={prazoValido ? dias : null}
        navegacao={navegacao}
        navegar={navegar}
        escolher={(valor) => setPrazo(String(valor))}
      />

      <div className="resumo-da-nova-quest">
        <p className="m-0 text-corpo">{prazoValido ? tituloDaQuest(nova) : "Defina o prazo para criar a quest."}</p>
        {prazoValido && <p className="m-0 text-detalhe text-texto-2">{fimDaNovaQuest(relogio, dias)}</p>}
        <p className="m-0 text-subtitulo font-bold">{recompensaDaNovaQuestNaTela(nova)}</p>
        <p className="m-0 text-detalhe leading-[1.5] text-texto-2">{explicacaoDaRecompensa(nova)}</p>
      </div>

      <p className="m-0 text-detalhe leading-[1.5] text-texto-2">Só contam os itens que você concluir depois de criar a quest.</p>
      <div className="flex flex-wrap items-start gap-3">
        <button type="submit" className="botao botao-principal" disabled={criando}>
          {criando ? "Criando…" : "Criar quest"}
        </button>
        <button type="button" className="botao botao-secundario" disabled={criando} onClick={aoCancelar}>
          Cancelar
        </button>
      </div>
      {erro && (
        <p role="alert" className="m-0 text-item text-filme">
          {erro}
        </p>
      )}
    </form>
  );
}
