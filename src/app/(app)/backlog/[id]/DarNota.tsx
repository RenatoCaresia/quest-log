"use client";

import { useId, useOptimistic, useState, useTransition } from "react";
import { NOTA_MAXIMA, NOTA_MINIMA, textoDaNota } from "@/domain/backlog/nota";
import { darNotaAoItem } from "@/lib/backlog/acoes";
import { Estrelas } from "../Estrelas";
import { useMostrarXp } from "./AvisoDeXp";

type Props = {
  idNaFonte: string;
  nota: number | null;
  /** No app, a Server Action; nos testes, de mentira. */
  dar?: typeof darNotaAoItem;
};

const NOTAS = Array.from({ length: NOTA_MAXIMA - NOTA_MINIMA + 1 }, (_, posicao) => NOTA_MINIMA + posicao);

/**
 * A nota de um item concluído (QL-04): dez opções, de meia a 5 estrelas, de meia em meia. É
 * um grupo de rádio, então as setas do teclado também mudam a nota. Não tem a opção "sem
 * nota": depois da primeira, dá para trocar, mas não tirar (decidido em 06/12/2026). A
 * primeira nota dá XP, e o aviso da página mostra quanto (QL-05).
 */
export function DarNota({ idNaFonte, nota, dar = darNotaAoItem }: Props) {
  const [mostrada, mostrar] = useOptimistic(nota);
  const [previa, setPrevia] = useState<number | null>(null);
  const [erro, setErro] = useState("");
  const [, iniciar] = useTransition();
  const mostrarXp = useMostrarXp();
  const nome = useId();

  function escolher(nova: number) {
    setErro("");
    iniciar(async () => {
      mostrar(nova);
      const resposta = await dar(idNaFonte, nova);
      if (resposta.erro) setErro(resposta.erro);
      else if (resposta.xp) mostrarXp(resposta.xp);
    });
  }

  const desenhada = previa ?? mostrada;
  return (
    <fieldset className="dar-nota">
      <legend className="dar-nota-titulo">Sua nota</legend>
      <div className="dar-nota-estrelas" onMouseLeave={() => setPrevia(null)}>
        {/* Cada metade de estrela é um alvo de toque: 48 px por estrela dão 24 px por metade. */}
        <Estrelas nota={desenhada ?? 0} tamanho={48} />
        <div className="dar-nota-opcoes">
          {NOTAS.map((opcao) => (
            <label key={opcao} className="dar-nota-opcao" onMouseEnter={() => setPrevia(opcao)}>
              <input
                type="radio"
                name={nome}
                value={opcao}
                className="dar-nota-radio"
                checked={mostrada === opcao}
                onChange={() => escolher(opcao)}
              />
              <span className="sr-only">{textoDaNota(opcao)}</span>
            </label>
          ))}
        </div>
      </div>
      <p className="m-0 text-detalhe text-texto-2" aria-hidden="true">
        {mostrada === null ? "Toque nas estrelas para dar a sua nota" : textoDaNota(mostrada)}
      </p>
      <span role="status" className="sr-only">
        {erro}
      </span>
    </fieldset>
  );
}
