import { useEffect, useLayoutEffect, useRef, type MouseEvent, type RefObject } from "react";
import { Icone } from "@/components/Icone";
import { IconeDaMidia } from "@/components/IconeDaMidia";
import type { StatusDoItem } from "@/domain/backlog/status";
import { esperarGravarAntesDeIr } from "@/lib/backlog/gravacoes";
import type { Midia, ResultadoDaBusca } from "@/lib/busca/resultado";
import { detalheDaCapa, notaNaCapa, seloDoBacklog } from "@/lib/busca/tela";
import { useBuscaDoApp } from "../BuscaDoApp";
import { INFO_DAS_MIDIAS } from "./midias";

// O que a lista da Busca tem de igual no celular e no computador (15/12/2026).

export const idDaLinha = (id: string) => `fita-${id}`;

/**
 * A ida para a ficha e a volta: a lista na mesma posição, com o foco de onde a pessoa saiu. Devolve
 * o que o link da ficha faz no clique.
 */
export function useFichaDaBusca(filtro: Midia | null) {
  const busca = useBuscaDoApp();

  // O efeito roda quando a lista aparece, e de novo quando o Next mostra a que ele tinha guardado.
  useEffect(() => {
    const saida = busca?.voltarALista();
    if (!saida) return;
    const linha = document.getElementById(idDaLinha(saida.id));
    linha?.focus({ preventScroll: true });
    // Numa fileira do "Em alta", o card também volta ao lugar; a altura da página é a linha de baixo.
    linha?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    window.scrollTo(0, saida.rolagem);
    // Só quando a lista aparece.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return useSairParaAFicha(filtro);
}

/** O que o link da ficha faz no clique: espera gravar e guarda o ponto da Busca, para a volta. */
export function useSairParaAFicha(filtro: Midia | null) {
  const busca = useBuscaDoApp();
  return function irParaAFicha(evento: MouseEvent<HTMLAnchorElement>, id: string) {
    // Em outra aba ou janela, esta tela não muda.
    if (evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
    // Acabou de adicionar: a ficha só existe depois que o servidor gravar.
    esperarGravarAntesDeIr(evento);
    if (!evento.defaultPrevented) busca?.sairParaAFicha({ id, filtro, rolagem: window.scrollY });
  };
}

/**
 * Adicionar e desfazer trocam o botão por um link, e o foco se perderia com ele. Se o foco estava
 * nesta parte da tela, ele passa para o que ficou no lugar.
 */
export function useFocoQueFica(salvo: boolean, alvo: RefObject<HTMLElement | null>) {
  const temFoco = useRef(false);
  const antes = useRef(salvo);
  useLayoutEffect(() => {
    if (antes.current === salvo) return;
    antes.current = salvo;
    if (temFoco.current) alvo.current?.focus();
  }, [alvo, salvo]);
  function aoFocar() {
    temFoco.current = true;
  }
  function aoSair() {
    temFoco.current = false;
  }
  return { aoFocar, aoSair };
}

type PropsDoTexto = {
  resultado: ResultadoDaBusca;
  status: StatusDoItem | null;
  /** Dentro de um botão ou link, que já tem o nome numa frase, o texto é só visual. */
  soVisual?: boolean;
};

/** O título, a mídia por escrito, a autoria e o ano, e a nota do público ou o status no backlog. */
export function TextoDoResultado({ resultado, status, soVisual }: PropsDoTexto) {
  const detalhe = detalheDaCapa(resultado);
  return (
    <span aria-hidden={soVisual || undefined} className="resultado-da-busca-texto">
      <span className="resultado-da-busca-titulo">{resultado.titulo}</span>
      <span className="resultado-da-busca-meta">
        <MidiaComIcone midia={resultado.midia} />
        {detalhe && <span>{detalhe}</span>}
        {!status && <span>{notaDoPublico(resultado.nota)}</span>}
      </span>
      {status && (
        <span className="resultado-da-busca-status">
          <Icone nome="certo" tamanho={14} />
          {seloDoBacklog(status, resultado.midia)}
        </span>
      )}
    </span>
  );
}

export function MidiaComIcone({ midia }: { midia: Midia }) {
  return (
    <span className="midia-da-busca">
      <IconeDaMidia midia={midia} tamanho={16} />
      {INFO_DAS_MIDIAS[midia].nome}
    </span>
  );
}

/** "nota 3,9" ou "sem nota": a nota do público, que a fonte manda. */
export function notaDoPublico(nota: number | null): string {
  return nota === null ? notaNaCapa(nota) : `nota ${notaNaCapa(nota)}`;
}
