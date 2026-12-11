"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { Campo } from "@/components/Campo";
import { problemaDaNovaMeta, QUANTIDADE_DA_META, type NovaMeta } from "@/domain/quests/metas";
import type { Midia } from "@/lib/busca/resultado";
import { criarMetaAnual } from "@/lib/quests/acoes";
import { explicacaoDaRecompensa } from "@/lib/quests/tela";
import {
  ERRO_DE_CRIAR_META,
  fimDaNovaMeta,
  idDoTituloDoAno,
  mensagemDoProblemaDaMeta,
  nomeDoLugar,
  recompensaDaNovaMetaNaTela,
  tituloDaMeta,
} from "@/lib/quests/tela-das-metas";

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
 * O "Criar meta" do lugar vazio de uma mídia num ano (docs/features/ql-07-quests-e-metas.feature,
 * "Criar uma meta conta o que já concluí no ano"): a quantidade, com o resumo e a recompensa. As
 * regras são conferidas aqui, para a tela explicar sem esperar, e de novo no banco.
 */
export function CriarMeta({ midia, ano, concluidos, dica, fuso, agora, criar = criarMetaAnual }: Props) {
  const [aberto, setAberto] = useState(false);
  const botao = useRef<HTMLButtonElement>(null);
  const onde = `de ${nomeDoLugar(midia).toLowerCase()} de ${ano}`;

  function fechar() {
    setAberto(false);
    // O formulário sai da tela: o foco volta ao botão que o abriu.
    requestAnimationFrame(() => botao.current?.focus());
  }

  if (aberto) {
    return <Formulario midia={midia} ano={ano} concluidos={concluidos} dica={dica} fuso={fuso} agora={agora} criar={criar} aoCancelar={fechar} />;
  }
  return (
    <>
      <p className="m-0 text-detalhe leading-[1.5] text-texto-2">{dica}</p>
      <button ref={botao} type="button" className="botao botao-secundario mt-auto w-full" onClick={() => setAberto(true)}>
        + Criar meta <span className="sr-only">{onde}</span>
      </button>
    </>
  );
}

function Formulario({ midia, ano, concluidos, dica, fuso, agora, criar, aoCancelar }: Omit<Props, "criar"> & { criar: typeof criarMetaAnual; aoCancelar: () => void }) {
  const [quantidade, setQuantidade] = useState("");
  const [erroDaQuantidade, setErroDaQuantidade] = useState("");
  const [erro, setErro] = useState("");
  const [criando, iniciar] = useTransition();
  const formulario = useRef<HTMLFormElement>(null);

  // Ao abrir, o foco vai para a quantidade, o único campo.
  useEffect(() => formulario.current?.querySelector("input")?.focus(), []);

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
      // A meta toma o lugar do formulário: o foco vai para o título do ano, e o leitor de tela
      // segue dele para o cartão novo.
      document.getElementById(idDoTituloDoAno(ano))?.focus();
    });
  }

  return (
    <form ref={formulario} noValidate onSubmit={enviar} className="flex flex-col gap-4">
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
      <div className="flex flex-wrap gap-3">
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
