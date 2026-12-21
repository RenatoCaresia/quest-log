"use client";

import Link from "next/link";
import { useImperativeHandle, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref, type RefObject } from "react";
import { Icone, TRACO_DOS_ICONES } from "@/components/Icone";
import { animar } from "@/lib/animacao";
import type { PremioDaComemoracao } from "@/lib/progressao/comemoracao";
import { vibrar } from "@/lib/vibrar";
import { INFO_DAS_MIDIAS } from "../../busca/midias";
import { acender, cair, chegar, pousar, pular } from "./cena-do-premio";
import { CORES_DO_ECO } from "./eco-do-numero";
import { pararARevelacao } from "./revelacao";
import type { Telinha } from "./TelinhaDaConquista";
import { CapasDaQuest, EstanteDaMeta, useTamanhoDaTela } from "./TitulosDoPremio";
import "./TelinhaDaConquista.css";
import estilos from "./TelinhaDoPremio.module.css";

const numero = (valor: number) => valor.toLocaleString("pt-BR");

/** O que a comemoração manda a telinha de uma quest ou de uma meta fazer, cada coisa na hora da música. */
export type TelinhaDoPremio = Telinha & {
  /** O painel chega, com os lugares vazios. */
  chegar: () => void;
  cair: (titulo: number, dura: number) => void;
  pousar: (titulo: number) => void;
  /** Um quarto do ano começou: a luz do fundo muda de cor. */
  passarOTrimestre: (qual: number) => void;
  /** Só falta o último: a luz baixa. */
  esperar: () => void;
  /** O auge: a quest ou a meta está completa. */
  acender: () => void;
  /** Os títulos pulam com uma nota do tema. */
  pular: (nota: number) => void;
  /** Numa tela baixa, só o meio rola: ele desce até o nível antes de ele subir e, no fim, volta. */
  rolar: (ate: "nivel" | "comeco") => void;
};

type Props = {
  ref: Ref<TelinhaDoPremio>;
  premio: PremioDaComemoracao;
  /** Tudo o que a ação deu, numa frase, para o leitor de tela ouvir de uma vez quando a telinha abre. */
  frases: string;
  /** O que a ação deu até aqui. */
  soma: { parcelas: string; total: string } | null;
  /** Quantos títulos já caíram e quanto do XP já contou. */
  titulos: number;
  xp: number;
  /** Vem mais uma parte da cena depois desta: os botões esperam. */
  segue: boolean;
  /** A pessoa saiu e voltou, ou a tela fica parada: nada mais se move. */
  pronta: boolean;
  nivel: (quadro: RefObject<HTMLSpanElement | null>) => ReactNode;
};

/** Um segundo toque, ainda do botão de concluir, não fecha o que acabou de abrir. */
const TOQUE_DUPLO_MS = 600;

const cabeInteiro = (meio: HTMLElement) => meio.scrollHeight <= meio.clientHeight + 1;

/**
 * Completar uma quest ou uma meta (QL-07, o protótipo aprovado pelo Renato em 21/12/2026): os títulos
 * que contaram caem um a um, o último fecha o lugar que faltava, e o prêmio se acende. A quest é uma
 * telinha com as capas; a meta, a maior de todas, toma a tela inteira, com o ano e a estante dele.
 */
export function TelinhaDoPremio({ ref, premio, frases, soma, titulos, xp, segue, pronta, nivel }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const rola = useRef<HTMLDivElement>(null);
  const quadroDoNivel = useRef<HTMLSpanElement>(null);
  const nome = useRef<HTMLHeadingElement>(null);
  const abriuEm = useRef(0);
  const [fase, setFase] = useState<"espera" | "chega" | "falta" | "auge">("espera");
  const [trimestre, setTrimestre] = useState<number | null>(null);
  const [cabe, setCabe] = useState(true);
  const tela = useTamanhoDaTela();
  const id = useId();
  const ehMeta = premio.tipo === "meta";
  const completa = pronta || fase === "auge";
  const caidos = completa ? premio.quantidade : titulos;

  // A pessoa girou o celular: o que cabia pode não caber mais.
  useLayoutEffect(() => setCabe(cabeInteiro(rola.current!)), [tela]);

  useImperativeHandle(ref, () => ({
    dialogo: dialogo.current!,
    quadroDoNivel,
    abrir(deOutra = false) {
      if (dialogo.current!.open) return;
      dialogo.current!.showModal();
      abriuEm.current = performance.now();
      nome.current!.focus({ preventScroll: true });
      if (!deOutra) animar(dialogo.current!.querySelector(".telinha-noite"), [{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: "ease-out" });
    },
    chegar() {
      setFase("chega");
      setCabe(cabeInteiro(rola.current!));
      chegar(dialogo.current!, premio.tipo);
    },
    cair: (titulo, dura) => cair(dialogo.current!, premio.tipo, titulo, dura, titulo === premio.quantidade - 1),
    pousar: (titulo) => titulo < premio.quantidade - 1 && pousar(dialogo.current!, premio.tipo, titulo),
    passarOTrimestre: setTrimestre,
    esperar() {
      setTrimestre(null);
      setFase("falta");
    },
    acender() {
      setFase("auge");
      vibrar(ehMeta ? [50, 50, 50, 50, 120] : [40, 40, 60]);
      acender(dialogo.current!, premio.tipo);
    },
    pular: (nota) => pular(dialogo.current!, premio.tipo, nota),
    rolar: (ate) => rola.current!.scrollTo?.({ top: ate === "nivel" ? rola.current!.scrollHeight : 0, behavior: "smooth" }),
    mostrarTudo() {
      pararARevelacao(dialogo.current!);
      setTrimestre(null);
      setFase("auge");
      setCabe(cabeInteiro(rola.current!));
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

  function fechar() {
    dialogo.current!.close();
  }
  function tocarFora() {
    if (performance.now() - abriuEm.current >= TOQUE_DUPLO_MS) fechar();
  }

  const rotulo = ehMeta ? "Meta anual completada" : "Quest completada";
  const mes = ehMeta ? premio.obras[caidos - 1 - (premio.quantidade - premio.obras.length)]?.mes : undefined;
  const botaoDeFechar = (
    <button type="button" className="telinha-fechar" aria-label="Fechar" onClick={fechar}>
      <Icone nome="fechar" tamanho={20} />
    </button>
  );
  return (
    <dialog
      ref={dialogo}
      className={`telinha ${estilos.premio} ${ehMeta ? estilos.meta : estilos.quest}`}
      data-premio={premio.tipo}
      data-fase={completa ? "auge" : fase}
      data-segue={(segue && !pronta) || undefined}
      style={{ "--cor-do-premio": premio.midia ? INFO_DAS_MIDIAS[premio.midia].cor : "var(--color-creme)" } as CSSProperties}
      aria-labelledby={`${id}rotulo ${id}nome`}
      aria-describedby={`${id}frases`}
    >
      {/* Tocar no escuro, em volta, também fecha. */}
      <div className="telinha-noite" onClick={tocarFora} />
      {ehMeta && (
        <>
          <Cores parte="luzes" acesa={trimestre} />
          <Cores parte="listras" />
          {botaoDeFechar}
        </>
      )}
      <div className={`telinha-painel ${estilos.painel}`} data-cabe={cabe || undefined}>
        {!ehMeta && botaoDeFechar}
        {/* O que rola precisa receber o foco, para rolar também pelo teclado. */}
        <div ref={rola} className="telinha-rola" {...(!cabe && { tabIndex: 0, role: "group", "aria-labelledby": `${id}nome` })}>
          <p id={`${id}rotulo`} className={`telinha-rotulo ${estilos.rotulo}`}>
            <Alvo />
            {/* Enquanto os títulos caem, a tela ainda não conta o fim; quem ouve já sabe dele. */}
            <span className="sr-only">{rotulo}</span>
            <span aria-hidden="true">{completa ? rotulo : ehMeta ? "Meta anual" : "Side quest"}</span>
          </p>
          <p id={`${id}frases`} className="sr-only">
            {frases}
          </p>
          {ehMeta && (
            <p aria-hidden="true" className={estilos.ano}>
              <span data-ano>{premio.ano}</span>
            </p>
          )}
          <h2 ref={nome} id={`${id}nome`} tabIndex={-1} className="telinha-nome">
            {premio.titulo}
          </h2>
          {ehMeta ? <EstanteDaMeta premio={premio} tela={tela} /> : <CapasDaQuest premio={premio} />}
          {ehMeta && (
            <div aria-hidden="true" className={estilos.linha}>
              <i style={{ transform: `scaleX(${caidos / premio.quantidade})` }} />
            </div>
          )}
          <div aria-hidden={!completa || undefined}>
            <p className={estilos.placar} data-placar>
              <strong>
                {caidos} <span aria-hidden="true">/</span>
                <span className="sr-only">de</span> {premio.quantidade}
              </strong>
            </p>
            <p className={estilos.fato} data-fato>
              {completa ? premio.fato : (mes ?? "\u00a0")}
            </p>
            <p className={estilos.xp} data-xp>
              +{numero(xp)} <small>XP</small>
            </p>
          </div>
          <div className="telinha-nivel">
            {nivel(quadroDoNivel)}
            {soma && (
              <p className="telinha-soma">
                {soma.parcelas}. <strong>{soma.total} no total</strong>
              </p>
            )}
          </div>
        </div>
        <div className={`telinha-pe ${estilos.pe}`}>
          <button type="button" className="telinha-continuar" onClick={fechar}>
            Continuar
          </button>
          {premio.proximo && (
            <Link href={premio.proximo.href} className={estilos.convite}>
              {premio.proximo.texto}
            </Link>
          )}
        </div>
        {!ehMeta && <Luz />}
      </div>
      {ehMeta && <Luz />}
    </dialog>
  );
}

/** As quatro cores das mídias: as luzes do fundo, uma por trimestre, e as listras que passam atrás do ano. */
function Cores({ parte, acesa }: { parte: "luzes" | "listras"; acesa?: number | null }) {
  return (
    <div aria-hidden="true" className={estilos[parte]} {...{ [`data-${parte}`]: "" }}>
      {CORES_DO_ECO.map((cor, i) => (
        <i key={cor} data-acesa={acesa === i || undefined} style={{ "--cor": cor, "--onde": `${14 + i * 24}%` } as CSSProperties} />
      ))}
    </div>
  );
}

/** A luz que passa por tudo no auge, sem sair do painel. */
function Luz() {
  return (
    <div aria-hidden="true" className={estilos.luz}>
      <div className="telinha-luz" />
    </div>
  );
}

/** O alvo de Quests (src/lib/icones.ts), com a flecha solta: ela só acerta no auge. */
function Alvo() {
  return (
    <svg aria-hidden="true" width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={TRACO_DOS_ICONES} strokeLinejoin="round" strokeLinecap="round" className={estilos.alvo} data-alvo>
      <path d="M19 12a7 7 0 1 1-7-7M15 12a3 3 0 1 1-3-3" />
      <path data-flecha d="M12 12l8-8M20 4h-3.5M20 4v3.5" />
    </svg>
  );
}
