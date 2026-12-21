"use client";

import { useEffect, useImperativeHandle, useId, useLayoutEffect, useRef, useState, type ReactNode, type Ref, type RefObject } from "react";
import { EstrelaDaConquista } from "@/components/EstrelaDaConquista";
import { Icone } from "@/components/Icone";
import { animar, semMovimento } from "@/lib/animacao";
import { NOME_DA_RARIDADE, rotuloDaDescoberta, type ConquistaDeAgora } from "@/lib/conquistas/tela";
import type { CenaDaAcao } from "@/lib/quests/partitura";
import { vibrar } from "@/lib/vibrar";
import { ObrasDaConquista } from "../../perfil/ObrasDaConquista";
import { FAGULHAS, pararARevelacao, POEIRA, revelar } from "./revelacao";
import "./TelinhaDaConquista.css";

const numero = (valor: number) => valor.toLocaleString("pt-BR");
const somar = (conquistas: readonly ConquistaDeAgora[]) => conquistas.reduce((soma, { xp }) => soma + xp, 0);

/** O que a comemoração manda toda telinha fazer: a da conquista e as das quests e das metas. */
export type Telinha = {
  dialogo: HTMLDialogElement;
  /** O quadrado do nível, para onde o número que passa pela tela vai. */
  quadroDoNivel: RefObject<HTMLSpanElement | null>;
  /** Escurece a tela, se ela já não estava escura por outra telinha. O painel só chega depois. */
  abrir: (deOutra?: boolean) => void;
  /** A cena foi interrompida, ou a tela fica parada: tudo pronto de uma vez. */
  mostrarTudo: () => void;
};

/** E o que é só da estrela, cada coisa na hora da música. */
export type TelinhaDaEstrela = Telinha & {
  /** O painel chega, e a estrela acende com a música até o auge. */
  revelar: (partitura: CenaDaAcao, em: number) => void;
  /** O auge: a estrela se abriu, e os botões respondem. */
  acender: () => void;
};

type Props = {
  ref: Ref<TelinhaDaEstrela>;
  /** A que conduz a cena vem primeiro. */
  descobertas: ConquistaDeAgora[];
  /** Tudo o que a ação deu, numa frase, para o leitor de tela ouvir de uma vez quando a telinha abre. */
  frases: string;
  soma: { parcelas: string; total: string } | null;
  /** A pessoa saiu e voltou, ou a tela fica parada: nada mais se move. */
  pronta: boolean;
  /** O nível com a barra, que enche junto com a da caixa. */
  nivel: (quadro: RefObject<HTMLSpanElement | null>) => ReactNode;
};

/** Um segundo toque, ainda do botão de concluir, não fecha o que acabou de abrir. */
const TOQUE_DUPLO_MS = 600;

/**
 * Uma descoberta na ficha (QL-06, o protótipo aprovado pelo Renato em 16/12/2026): a telinha no centro,
 * a mesma para as quatro raridades, e, na caixa da comemoração, a linha que a abre de novo, parada e em
 * silêncio. Várias da mesma ação entram numa telinha só. O <dialog> nativo prende o foco, fecha com o
 * Escape e devolve o foco à ficha.
 */
export function TelinhaDaConquista({ ref, descobertas, frases, soma, pronta, nivel }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const quadroDoNivel = useRef<HTMLSpanElement>(null);
  const nome = useRef<HTMLHeadingElement>(null);
  const mais = useRef<HTMLDivElement>(null);
  const abriuEm = useRef(0);
  const [fase, setFase] = useState<"espera" | "chega" | "auge">("espera");
  const [revendo, setRevendo] = useState(false);
  const [comObras, setComObras] = useState(false);
  const id = useId();
  const [primeira] = descobertas;
  const varias = descobertas.length > 1;
  const xp = `+${numero(somar(descobertas))} XP`;
  const aberta = pronta || fase === "auge";

  function abrir(deOutra = false) {
    if (dialogo.current!.open) return;
    dialogo.current!.showModal();
    abriuEm.current = performance.now();
    nome.current!.focus({ preventScroll: true });
    if (!deOutra) animar(dialogo.current!.querySelector(".telinha-noite"), [{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: "ease-out" });
  }

  useImperativeHandle(ref, () => ({
    dialogo: dialogo.current!,
    quadroDoNivel,
    abrir,
    revelar(partitura, em) {
      setFase("chega");
      revelar(dialogo.current!, partitura, em);
    },
    acender() {
      setFase("auge");
      vibrar({ incomum: 30, rara: 30, epica: [30, 50, 60], lendaria: [40, 50, 40, 50, 110] }[primeira.raridade]);
    },
    mostrarTudo() {
      pararARevelacao(dialogo.current!);
      setFase("auge");
    },
  }));

  // Saiu da ficha com a telinha aberta: ela não fica por cima da outra tela.
  useLayoutEffect(() => {
    const estaTelinha = dialogo.current!;
    return () => {
      pararARevelacao(estaTelinha);
      estaTelinha.close();
    };
  }, []);

  // Numa tela baixa, as obras abrem abaixo do que se vê.
  useEffect(() => {
    if (comObras) mais.current!.scrollIntoView({ block: "nearest" });
  }, [comObras]);

  function tocarFora() {
    if (performance.now() - abriuEm.current >= TOQUE_DUPLO_MS) dialogo.current!.close();
  }

  return (
    <>
      <button
        type="button"
        className="descoberta-na-caixa"
        data-raridade={primeira.raridade}
        data-por-vir={!aberta || undefined}
        disabled={!aberta}
        aria-haspopup="dialog"
        onClick={() => {
          setRevendo(true);
          setComObras(false);
          abrir();
        }}
      >
        <EstrelaDaConquista raridade={primeira.raridade} tamanho={24} />
        <span className="descoberta-na-caixa-textos">
          {/* Os espaços separam as partes para o leitor de tela. */}
          <span>{varias ? `${descobertas.length} conquistas` : `Conquista ${NOME_DA_RARIDADE[primeira.raridade].uma}`}</span>{" "}
          <strong>{varias ? "Ver cada uma" : primeira.nome}</strong>
        </span>{" "}
        <strong>{xp}</strong>
      </button>

      <dialog
        ref={dialogo}
        className="telinha"
        data-raridade={primeira.raridade}
        data-fase={aberta ? "auge" : fase}
        aria-labelledby={`${id}rotulo ${id}nome`}
        aria-describedby={revendo ? undefined : `${id}frases`}
      >
        {/* Tocar no escuro, em volta, também fecha. */}
        <div className="telinha-noite" onClick={tocarFora} />
        <div className="telinha-painel">
          <button type="button" className="telinha-fechar" aria-label="Fechar" onClick={() => dialogo.current!.close()}>
            <Icone nome="fechar" tamanho={20} />
          </button>
          <div className="telinha-rola">
            <p id={`${id}rotulo`} className="telinha-rotulo">
              {rotuloDaDescoberta(descobertas.length)}
            </p>
            {!revendo && (
              <p id={`${id}frases`} className="sr-only">
                {frases}
              </p>
            )}
            <Arte conquista={primeira} />
            {!varias && (
              <p className="telinha-raridade">
                {NOME_DA_RARIDADE[primeira.raridade].uma} <span aria-hidden="true">·</span> {xp}
              </p>
            )}
            <h2 ref={nome} id={`${id}nome`} tabIndex={-1} className="telinha-nome">
              {varias ? xp : primeira.nome}
            </h2>
            {varias ? (
              <ul className="telinha-lista">
                {descobertas.map((conquista) => (
                  <li key={conquista.id} data-raridade={conquista.raridade}>
                    <h3>{conquista.nome}</h3>{" "}
                    <span className="telinha-lista-xp">
                      {NOME_DA_RARIDADE[conquista.raridade].uma} · +{numero(conquista.xp)} XP
                    </span>
                    <p>{conquista.frase}</p>
                    {comObras && <ObrasDaConquista obras={conquista.obras} />}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="telinha-frase">{primeira.frase}</p>
            )}
            {!revendo && (
              <div className="telinha-nivel">
                {nivel(quadroDoNivel)}
                {soma && (
                  <p className="telinha-soma">
                    {soma.parcelas}. <strong>{soma.total} no total</strong>
                  </p>
                )}
              </div>
            )}
            <div ref={mais} className="telinha-mais">
              <button type="button" className="telinha-como" aria-expanded={comObras} onClick={() => setComObras(!comObras)}>
                Como desbloqueei?
                <Icone nome="abrir" tamanho={16} />
              </button>
              {comObras && !varias && <ObrasDaConquista obras={primeira.obras} />}
            </div>
          </div>
          <div className="telinha-pe">
            <button type="button" className="telinha-continuar" onClick={() => dialogo.current!.close()}>
              {revendo ? "Voltar" : "Continuar"}
            </button>
          </div>
          <div aria-hidden="true" className="telinha-luz" />
        </div>
      </dialog>
    </>
  );
}

/** A estrela e o que brilha em volta dela. Só desenho; com a tela parada, só a estrela e o brilho. */
function Arte({ conquista: { raridade } }: { conquista: ConquistaDeAgora }) {
  const [parada] = useState(semMovimento);
  return (
    <div aria-hidden="true" className="telinha-arte">
      <i className="telinha-brilho" />
      <i className="telinha-fio" />
      {!parada && (
        <>
          {Array.from({ length: POEIRA[raridade] }, (_, i) => (
            <i key={i} className="telinha-poeira" />
          ))}
          {FAGULHAS[raridade].map(({ x, y, tamanho, brilho }) => (
            <i key={`${x} ${y}`} className="telinha-fagulha" style={{ width: tamanho, height: tamanho, opacity: brilho, transform: `translate(${x}px, ${y}px)` }}>
              {/* As maiores são estrelas pequenas; as outras, pontos de luz. */}
              {tamanho > 7 && <EstrelaDaConquista raridade={raridade} tamanho={tamanho} />}
            </i>
          ))}
          <i className="telinha-anel" />
        </>
      )}
      <EstrelaDaConquista raridade={raridade} tamanho={{ incomum: 68, rara: 82, epica: 92, lendaria: 104 }[raridade]} />
    </div>
  );
}
