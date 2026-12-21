"use client";

import { useId, useRef, useState, useTransition, type FormEvent } from "react";
import { Campo } from "@/components/Campo";
import { problemaDaNovaMeta, QUANTIDADE_DA_META, type NovaMeta } from "@/domain/quests/metas";
import type { Midia } from "@/lib/busca/resultado";
import { criarMetaAnual } from "@/lib/quests/acoes";
import { explicacaoDaRecompensa } from "@/lib/quests/tela";
import {
  ancoraDaNovaMeta,
  ERRO_DE_CRIAR_META,
  fimDaNovaMeta,
  idDoTituloDoAno,
  mensagemDoProblemaDaMeta,
  nomeDoLugar,
  recompensaDaNovaMetaNaTela,
  tituloDaMeta,
} from "@/lib/quests/tela-das-metas";
import { useAbrirPeloEndereco } from "./abrir-pelo-endereco";
import { Janela } from "./Janela";

type Props = {
  midia: Midia;
  ano: number;
  /** Quantos itens da mídia já contam no ano: a meta precisa pedir mais (decidido em 10/12/2026). */
  concluidos: number;
  /** "Você já leu 5 livros em 2026. A meta vai de 6 a 100." */
  dica: string;
  fuso: string;
  /** O instante em que o servidor montou a página, para o servidor e o navegador mostrarem a mesma data. */
  agora: string;
  criar?: typeof criarMetaAnual;
};

/**
 * O "Criar" do lugar vazio de uma mídia num ano, que abre a janela da meta
 * (docs/features/ql-07-quests-e-metas.feature, "Criar uma meta conta o que já concluí no ano"). O
 * lugar só diz de onde a meta começa quando já há algo concluído no ano.
 */
export function CriarMeta({ midia, ano, concluidos, dica, fuso, agora, criar = criarMetaAnual }: Props) {
  const [aberta, setAberta] = useState(false);
  const janela = useRef<HTMLDialogElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  useAbrirPeloEndereco(ancoraDaNovaMeta(midia, ano), botao);
  const idDaDica = useId();
  const nome = nomeDoLugar(midia).toLowerCase();
  const temDica = concluidos > 0;

  function aoCriar() {
    // Fechar devolve o foco ao botão; a meta toma o lugar dele, então o foco segue para o título do
    // ano, e o leitor de tela vai dali para o cartão novo.
    janela.current?.close();
    document.getElementById(idDoTituloDoAno(ano))?.focus();
  }

  return (
    <>
      <button ref={botao} type="button" className="botao botao-secundario" aria-describedby={temDica ? idDaDica : undefined} onClick={() => setAberta(true)}>
        + Criar <span className="sr-only">{`meta de ${nome} de ${ano}`}</span>
      </button>
      {temDica && (
        <p id={idDaDica} className="m-0 text-detalhe leading-[1.5] text-texto-2">
          {dica}
        </p>
      )}
      {aberta && (
        <Janela ref={janela} titulo={`Meta de ${nome} de ${ano}`} aoFechar={() => setAberta(false)}>
          <Formulario
            midia={midia}
            ano={ano}
            concluidos={concluidos}
            dica={dica}
            fuso={fuso}
            agora={agora}
            criar={criar}
            aoCriar={aoCriar}
            aoCancelar={() => janela.current?.close()}
          />
        </Janela>
      )}
    </>
  );
}

/**
 * A quantidade, com o resumo e a recompensa. As regras são conferidas aqui, para a tela explicar
 * sem esperar, e de novo no banco.
 */
function Formulario({ midia, ano, concluidos, dica, fuso, agora, criar, aoCriar, aoCancelar }: Required<Props> & { aoCriar: () => void; aoCancelar: () => void }) {
  const [quantidade, setQuantidade] = useState("");
  const [erroDaQuantidade, setErroDaQuantidade] = useState("");
  const [erro, setErro] = useState("");
  const [criando, iniciar] = useTransition();

  const numero = Number(quantidade);
  const nova: NovaMeta = { midia, quantidade: quantidade.trim() === "" ? 0 : numero, ano };
  const problema = problemaDaNovaMeta(nova, { anos: [ano], concluidosNoAno: concluidos });
  const valida = problema === null;

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro("");
    setErroDaQuantidade("");
    if (problema === "quantidade" || problema === "pedir-mais") return setErroDaQuantidade(mensagemDoProblemaDaMeta(problema, nova, concluidos));
    if (problema) return setErro(mensagemDoProblemaDaMeta(problema, nova, concluidos));
    iniciar(async () => {
      // Sem rede, a Server Action lança o erro em vez de responder: para a tela, é a mesma falha.
      const resposta = await criar(nova).catch(() => ({ erro: ERRO_DE_CRIAR_META, problema: undefined }));
      if (resposta.problema) return setErro(mensagemDoProblemaDaMeta(resposta.problema, nova, concluidos));
      if (resposta.erro) return setErro(resposta.erro);
      aoCriar();
    });
  }

  return (
    <form noValidate onSubmit={enviar} className="flex flex-col gap-4">
      <Campo
        rotulo={`Quantidade de ${nomeDoLugar(midia).toLowerCase()} em ${ano}`}
        type="number"
        inputMode="numeric"
        min={Math.min(concluidos + 1, QUANTIDADE_DA_META.maxima)}
        max={QUANTIDADE_DA_META.maxima}
        value={quantidade}
        onChange={(evento) => setQuantidade(evento.target.value)}
        dica={dica}
        erro={erroDaQuantidade || undefined}
      />
      <div className="resumo-da-nova-quest">
        <p className="m-0 text-corpo">{valida ? tituloDaMeta(nova) : "Escolha quantos itens a meta pede."}</p>
        <p className="m-0 text-detalhe text-texto-2">{fimDaNovaMeta(ano, { agora: new Date(agora), fuso })}</p>
        {valida && (
          <>
            <p className="m-0 text-subtitulo font-bold">{recompensaDaNovaMetaNaTela(nova)}</p>
            <p className="m-0 text-detalhe leading-[1.5] text-texto-2">{explicacaoDaRecompensa(nova)}</p>
          </>
        )}
      </div>
      <div className="flex flex-wrap items-start gap-3">
        <button type="submit" className="botao botao-principal" disabled={criando}>
          {criando ? "Criando…" : "Criar meta"}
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
