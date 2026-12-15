"use client";

import { useId, useOptimistic, useRef, useState, useTransition, type PointerEvent } from "react";
import { NOTA_MAXIMA, NOTA_MINIMA, textoDaNota } from "@/domain/backlog/nota";
import { XP_DA_NOTA } from "@/domain/progressao/xp";
import { darNotaAoItem } from "@/lib/backlog/acoes";
import { animar, semMovimento } from "@/lib/animacao";
import { gravarNaFicha } from "@/lib/backlog/gravacoes";
import { notaNaPosicao, numeroDaNota } from "@/lib/backlog/nota-na-tela";
import { avisoDeXp, type AvisoDeXp } from "@/lib/progressao/tela";
import { INTERVALO_DAS_ESTRELAS_MS, liberarOSom, som } from "@/lib/som/som";
import { vibrar } from "@/lib/vibrar";
import { Estrelas } from "../Estrelas";
import { TextoDoXp, useConclusao } from "./AvisoDeXp";

type Props = {
  idNaFonte: string;
  nota: number | null;
  /** No app, a Server Action; nos testes, de mentira. */
  dar?: typeof darNotaAoItem;
};

const NOTAS = Array.from({ length: NOTA_MAXIMA - NOTA_MINIMA + 1 }, (_, posicao) => NOTA_MINIMA + posicao);

/** Quando a nota não grava, a conclusão fica, e a ficha oferece tentar de novo. */
export const ERRO_DA_NOTA_NA_FICHA = "Não deu para salvar a sua nota.";

/** O que aconteceu com a última nota escolhida. */
type Resultado = { tipo: "salva"; aviso: AvisoDeXp | null } | { tipo: "falhou"; nota: number };

/** As estrelas escolhidas crescem uma a uma, cada uma com a sua nota do piano se for para tocar. */
function acenderAsEstrelas(tocado: Element, quantas: number, comSom: boolean) {
  if (!semMovimento()) vibrar(12);
  const estrelas = Array.from(tocado.closest(".dar-nota")?.querySelectorAll(".estrela") ?? []).slice(0, quantas);
  estrelas.forEach((estrela, i) =>
    animar(estrela, [{ transform: "none" }, { transform: "scale(1.22)", offset: 0.4 }, { transform: "none" }], {
      duration: 260,
      delay: i * INTERVALO_DAS_ESTRELAS_MS,
    }),
  );
  if (!comSom) return;
  liberarOSom();
  som.estrelas(quantas);
}

/**
 * "Sua nota", de um item concluído (QL-04, ajustada em 08/12/2026 em
 * docs/features/ql-04-concluir-e-avaliar.feature): dez opções, de meia a 5 estrelas. É um
 * grupo de rádio, então as setas do teclado mudam a nota. No celular, dá para tocar ou deslizar
 * o dedo pela faixa das estrelas, e soltar grava. O número fica ao lado ("4,5"), e "Salvando…"
 * aparece até o servidor confirmar. É opcional, e não tem a opção "sem nota": depois da
 * primeira, dá para trocar, mas não tirar (decidido em 06/12/2026). A primeira nota dá XP.
 *
 * As estrelas escolhidas acendem uma a uma. Logo depois de concluir, cada uma toca uma nota do
 * piano, e o XP entra na barra da comemoração; fora dela, o botão do som não está na tela, e as
 * estrelas acendem em silêncio.
 */
export function DarNota({ idNaFonte, nota, dar = darNotaAoItem }: Props) {
  const [mostrada, mostrar] = useOptimistic(nota);
  const [previa, setPrevia] = useState<number | null>(null);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [salvando, iniciar] = useTransition();
  const nome = useId();
  const { conclusao, somarANota } = useConclusao();
  const arrastando = useRef(false);
  // Depois de soltar o dedo, o navegador ainda manda um clique, que marcaria o rádio de novo.
  const ignorarCliqueAte = useRef(0);

  /** Grava a nota. O que foi tocado (a faixa, o rádio ou o botão) diz quais estrelas acendem. */
  function escolher(nova: number, tocado: Element) {
    acenderAsEstrelas(tocado, Math.ceil(nova / 2), conclusao !== null);
    // Com o teclado, o mouse pode estar parado em cima de outra estrela: vale a escolhida.
    setPrevia(null);
    setResultado(null);
    iniciar(async () => {
      await gravarNaFicha(async () => {
        mostrar(nova);
        // Sem rede, a Server Action lança o erro em vez de responder: para a tela, é a mesma falha.
        const resposta = await dar(idNaFonte, nova).catch(() => ({ erro: ERRO_DA_NOTA_NA_FICHA, xp: undefined }));
        if (resposta.erro) {
          setResultado({ tipo: "falhou", nota: nova });
          return false;
        }
        if (resposta.xp) somarANota(resposta.xp);
        setResultado({ tipo: "salva", aviso: resposta.xp ? avisoDeXp(resposta.xp.antes, resposta.xp.depois, resposta.xp.conquistas, resposta.xp.quests, resposta.xp.metas) : null });
        return true;
      });
    });
  }

  function notaNoDedo(evento: PointerEvent<HTMLDivElement>): number {
    const faixa = evento.currentTarget.getBoundingClientRect();
    return notaNaPosicao(evento.clientX - faixa.left, faixa.width);
  }

  // O mouse usa os rádios direto (passar por cima mostra a prévia, clicar grava). O dedo e a
  // caneta usam a faixa inteira: tocar ou deslizar mostra a nota, e soltar grava.
  function aoTocar(evento: PointerEvent<HTMLDivElement>) {
    if (evento.pointerType === "mouse") return;
    arrastando.current = true;
    evento.currentTarget.setPointerCapture?.(evento.pointerId);
    setPrevia(notaNoDedo(evento));
  }

  function aoDeslizar(evento: PointerEvent<HTMLDivElement>) {
    if (arrastando.current) setPrevia(notaNoDedo(evento));
  }

  function aoSoltar(evento: PointerEvent<HTMLDivElement>) {
    if (!arrastando.current) return;
    arrastando.current = false;
    const nova = notaNoDedo(evento);
    setPrevia(null);
    ignorarCliqueAte.current = Date.now() + 500;
    if (nova !== mostrada || resultado?.tipo === "falhou") escolher(nova, evento.currentTarget);
  }

  function aoCancelar() {
    // O dedo virou rolagem da página: nada é gravado.
    arrastando.current = false;
    setPrevia(null);
  }

  const falhou = resultado?.tipo === "falhou" ? resultado.nota : null;
  const desenhada = previa ?? falhou ?? mostrada;
  return (
    <fieldset className="dar-nota">
      <legend className="dar-nota-titulo">Sua nota</legend>
      <div className="dar-nota-linha">
        <div
          className="dar-nota-estrelas"
          onMouseLeave={() => setPrevia(null)}
          onPointerDown={aoTocar}
          onPointerMove={aoDeslizar}
          onPointerUp={aoSoltar}
          onPointerCancel={aoCancelar}
          onClickCapture={(evento) => {
            if (Date.now() < ignorarCliqueAte.current) {
              evento.preventDefault();
              evento.stopPropagation();
            }
          }}
        >
          {/* A faixa inteira, com 48 px de altura, é o alvo do dedo; cada metade, o do mouse. */}
          <Estrelas nota={desenhada ?? 0} tamanho={48} />
          <div className="dar-nota-opcoes">
            {NOTAS.map((opcao) => (
              <label key={opcao} className="dar-nota-opcao" onMouseEnter={() => setPrevia(opcao)}>
                <input
                  type="radio"
                  name={nome}
                  value={opcao}
                  className="dar-nota-radio"
                  checked={(falhou ?? mostrada) === opcao}
                  onChange={(evento) => escolher(opcao, evento.currentTarget)}
                />
                <span className="sr-only">{textoDaNota(opcao)}</span>
              </label>
            ))}
          </div>
        </div>
        {/* O número repete a estrela marcada: o leitor de tela já ouve o rádio. O lugar dele fica
            reservado mesmo sem nota, para as estrelas não encolherem debaixo do dedo quando ele aparece. */}
        <span aria-hidden="true" className="dar-nota-numero">
          {desenhada !== null && numeroDaNota(desenhada)}
        </span>
      </div>
      <div role="status" className="dar-nota-situacao">
        {salvando ? (
          <span>Salvando…</span>
        ) : resultado?.tipo === "salva" ? (
          <>
            <span>Nota salva</span>
            {resultado.aviso && <TextoDoXp aviso={resultado.aviso} />}
          </>
        ) : resultado?.tipo === "falhou" ? (
          <span className="text-filme">{ERRO_DA_NOTA_NA_FICHA}</span>
        ) : mostrada === null ? (
          <span>Opcional · a primeira nota dá +{XP_DA_NOTA} XP</span>
        ) : null}
      </div>
      {falhou !== null && !salvando && (
        <button type="button" className="botao botao-secundario self-start" onClick={(evento) => escolher(falhou, evento.currentTarget)}>
          Tentar novamente
        </button>
      )}
    </fieldset>
  );
}
