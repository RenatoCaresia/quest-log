"use client";

import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Icone } from "@/components/Icone";
import { IconeDaMidia } from "@/components/IconeDaMidia";
import { PlacaDeConquista } from "@/components/PlacaDeConquista";
import { calcularNivel, tituloDoNivel } from "@/domain/progressao/nivel";
import { animar, contar, espera, semMovimento } from "@/lib/animacao";
import type { Midia } from "@/lib/busca/resultado";
import { CONQUISTAS_NA_TELA } from "@/lib/conquistas/tela";
import { barraDoNivel, planoDaComemoracao, trechosDoXp, type PlanoDaComemoracao, type PremioDaComemoracao } from "@/lib/progressao/comemoracao";
import { avisoDeXp, frasesDoAviso } from "@/lib/progressao/tela";
import { ondeVerOQueCompletou } from "@/lib/quests/tela";
import { som } from "@/lib/som/som";
import { vibrar } from "@/lib/vibrar";
import { INFO_DAS_MIDIAS } from "../../busca/midias";
import type { ConclusaoDeAgora } from "./AvisoDeXp";
import { BotaoDoSom } from "./BotaoDoSom";
import { CORES_DO_ECO, ecoDoNumero } from "./eco-do-numero";
import { SubidaDeNivel } from "./SubidaDeNivel";

const numero = (valor: number) => valor.toLocaleString("pt-BR");

/** O que a caixa mostra em cada instante. */
type Cena = {
  /** O XP de concluir, que sobe de 0 até o total. */
  acao: number;
  /** Quantas cores do eco já se abriram embaixo do número. */
  cores: number;
  /** O XP total, que enche a barra, e o nível dela. */
  xp: number;
  nivel: number;
  /** Quantos prêmios já bateram na caixa. */
  premios: number;
};

type Subida = { nivel: number; aoPousar: () => void };

/** O que o roteiro e a nota dividem: o XP em que a barra está e a fila de quem vai enchê-la. */
type Palco = { sinal: AbortSignal; xp: number; fila: Promise<void>; somarANota: (nota: PlanoDaComemoracao, jaChegaram: number) => Promise<void> };

type Props = {
  midia: Midia;
  titulo: string;
  conclusao: ConclusaoDeAgora;
  /** Veio das estrelas: o foco continua nelas, e a última nota delas termina de soar. */
  daNota?: boolean;
  /** Um botão de som só na tela: a caixa da nota não o repete quando outra já o tem. */
  comBotaoDoSom?: boolean;
};

const ANTES = (plano: PlanoDaComemoracao): Cena => ({ acao: 0, cores: 0, xp: plano.antes, nivel: calcularNivel(plano.antes), premios: 0 });

/**
 * A comemoração de ganhar XP (QL-05, o protótipo aprovado pelo Renato em 15/12/2026): o símbolo da
 * mídia bate, o XP sobe e enche a barra do nível, o nível novo passa pela tela, e cada quest, meta e
 * conquista chega com o seu XP. Logo depois de concluir, a primeira nota soma na mesma barra. Vale
 * para todo ganho de XP na ficha, por qualquer caminho (decidido em 16/12/2026).
 *
 * O foco vai para "Filme concluído", e o leitor de tela ouve tudo de uma vez, numa frase pronta; a
 * parte que se mexe é só desenho. Com o movimento reduzido, tudo já aparece pronto.
 */
export function Comemoracao({ midia, titulo, conclusao, daNota = false, comBotaoDoSom = true }: Props) {
  const caixa = useRef<HTMLElement>(null);
  const cabecalho = useRef<HTMLHeadingElement>(null);
  const quadroDoNivel = useRef<HTMLSpanElement>(null);
  const idDasFrases = useId();
  const plano = useMemo(() => (conclusao.xp ? planoDaComemoracao(conclusao.xp) : null), [conclusao.xp]);
  const nota = useMemo(() => (conclusao.nota ? planoDaComemoracao(conclusao.nota) : null), [conclusao.nota]);
  const premios = [...(plano?.premios ?? []), ...(nota?.premios ?? [])];
  const { cena, subida, animando } = useCenas(plano, nota, !daNota, caixa, quadroDoNivel);

  useEffect(() => {
    if (!daNota) cabecalho.current?.focus({ preventScroll: true });
  }, [daNota]);

  const aviso = conclusao.xp && avisoDeXp(conclusao.xp.antes, conclusao.xp.depois, conclusao.xp.conquistas, conclusao.xp.quests, conclusao.xp.metas);
  const xpNoFim = nota?.depois ?? plano?.depois ?? 0;
  return (
    <section ref={caixa} className="comemoracao" data-animando={animando || undefined}>
      <div className="comemoracao-topo">
        <span className="comemoracao-selo">
          <IconeDaMidia midia={midia} tamanho={32} />
        </span>
        <h2 ref={cabecalho} tabIndex={-1} aria-describedby={aviso ? idDasFrases : undefined}>
          {titulo}
        </h2>
      </div>
      {comBotaoDoSom && <BotaoDoSom />}
      {aviso && (
        <p id={idDasFrases} className="sr-only">
          {frasesDoAviso(aviso)}
        </p>
      )}
      {plano && plano.acao > 0 && (
        <p
          aria-hidden="true"
          className="comemoracao-xp"
          style={{ textShadow: ecoDoNumero(cena.cores, 3), transform: `translateY(${9 - cena.cores * 2.25}px)` }}
        >
          +{numero(cena.acao)} <small>XP</small>
        </p>
      )}
      {plano && (
        <>
          <NivelDaComemoracao cena={cena} antes={plano.antes} quadro={quadroDoNivel} />
          <p className="sr-only">{nivelEmPalavras(xpNoFim)}</p>
        </>
      )}
      {premios.length > 0 && <Premios premios={premios} chegaram={cena.premios} />}
      {subida && <SubidaDeNivel key={subida.nivel} {...subida} cor={INFO_DAS_MIDIAS[midia].cor} destino={quadroDoNivel} />}
    </section>
  );
}

/** "Nível 4, Aprendiz. Faltam 3.800 XP para o nível 5.", para quem ouve a tela. */
function nivelEmPalavras(xp: number): string {
  const nivel = calcularNivel(xp);
  const { falta } = barraDoNivel(nivel, xp, xp);
  return `Nível ${nivel}, ${tituloDoNivel(nivel)}. ${falta === 1 ? "Falta" : "Faltam"} ${numero(falta)} XP para o nível ${nivel + 1}.`;
}

/** O quadrado do nível, o título e a barra: em creme o que já tinha, na cor da mídia o de agora. */
function NivelDaComemoracao({ cena, antes, quadro }: { cena: Cena; antes: number; quadro: RefObject<HTMLSpanElement | null> }) {
  const { tinha, agora, falta } = barraDoNivel(cena.nivel, antes, cena.xp);
  const ate = (parte: number) => ({ transform: `translateX(${(parte - 1) * 100}%)` });
  return (
    <div aria-hidden="true" className="comemoracao-nivel">
      <span ref={quadro} className="nivel-do-inicio-numero">
        {cena.nivel}
      </span>
      <span className="comemoracao-nivel-nome">
        {cena.nivel > calcularNivel(antes) ? `Você chegou ao nível ${cena.nivel}` : `Nível ${cena.nivel}`}
      </span>
      <span className="comemoracao-nivel-titulo">{tituloDoNivel(cena.nivel)}</span>
      <span className="comemoracao-barra">
        <i className="comemoracao-barra-agora" style={ate(agora)} />
        <i className="comemoracao-barra-tinha" style={ate(tinha)} />
      </span>
      <span className="comemoracao-falta">
        {falta === 1 ? "Falta" : "Faltam"} <strong>{numero(falta)} XP</strong> para o nível {cena.nivel + 1}
      </span>
    </div>
  );
}

/** Cada quest, meta e conquista, com o desenho e o XP, e os links para ver mais. */
function Premios({ premios, chegaram }: { premios: PremioDaComemoracao[]; chegaram: number }) {
  const completadas = premios.filter((premio) => premio.conquista === null);
  return (
    <>
      <ul aria-hidden="true" className="comemoracao-premios">
        {premios.map(({ rotulo, nome, xp, conquista }, i) => (
          <li key={`${rotulo} ${nome}`} className="comemoracao-premio" data-por-vir={i >= chegaram || undefined}>
            <span className="comemoracao-premio-desenho" style={{ color: `var(--color-${conquista ? CONQUISTAS_NA_TELA[conquista].cor : "livro"})` }}>
              {conquista ? <PlacaDeConquista conquista={conquista} desbloqueada /> : <Icone nome="quests" tamanho={44} />}
              <span className="comemoracao-anel" />
            </span>
            <span className="comemoracao-premio-rotulo">{rotulo}</span>
            <span className="comemoracao-premio-nome">{nome}</span>
            <span className="comemoracao-premio-xp">+{numero(xp)} XP</span>
          </li>
        ))}
      </ul>
      <div className="comemoracao-links">
        {completadas.length > 0 && (
          <Link href={ondeVerOQueCompletou(completadas.map(({ rotulo, nome }) => `${rotulo}: ${nome}`))} className="aviso-de-conquistas-link">
            Ver em Quests
          </Link>
        )}
        {completadas.length < premios.length && (
          <Link href="/perfil" className="aviso-de-conquistas-link">
            Ver no Perfil
          </Link>
        )}
      </div>
    </>
  );
}

/**
 * O roteiro da comemoração, do carimbo ao último prêmio, e depois a nota, que espera a vez dela.
 * Sem movimento, a cena do fim aparece de uma vez, só com o som. Na volta à ficha, também, e em
 * silêncio: ao sair, o Next guarda a página escondida, e o React refaz os efeitos quando ela volta.
 */
function useCenas(
  plano: PlanoDaComemoracao | null,
  nota: PlanoDaComemoracao | null,
  calarAntes: boolean,
  caixa: RefObject<HTMLElement | null>,
  quadroDoNivel: RefObject<HTMLElement | null>,
) {
  const [parada] = useState(semMovimento);
  const [cena, setCena] = useState<Cena>(() => (plano ? ANTES(plano) : { acao: 0, cores: 0, xp: 0, nivel: 1, premios: 0 }));
  const [subida, setSubida] = useState<Subida | null>(null);
  const [animando, setAnimando] = useState(!parada);
  const [saiu, setSaiu] = useState(false);
  const comecou = useRef(false);
  const notaSomada = useRef<PlanoDaComemoracao | null>(null);
  const palco = useRef<Palco | null>(null);

  useLayoutEffect(() => {
    if (comecou.current) return;
    const parar = new AbortController();
    const sinal = parar.signal;
    const mudar = (parte: Partial<Cena>) => setCena((antes) => ({ ...antes, ...parte }));
    const ficha = caixa.current!;
    // A tela acompanha os prêmios, até a pessoa rolar por conta própria.
    let acompanha = true;
    const soltar = () => (acompanha = false);
    for (const gesto of ["wheel", "touchmove"]) window.addEventListener(gesto, soltar, { passive: true, signal: sinal });

    async function roteiro() {
      comecou.current = true;
      ficha.scrollIntoView({ block: "nearest", behavior: parada ? "auto" : "smooth" });
      if (calarAntes) som.calar();
      som.carimbo();
      if (parada) return tocarParado(plano);
      vibrar(25);
      if (plano) setCena(ANTES(plano));
      animar(ficha, [{ opacity: 0.2 }, { opacity: 1 }], { duration: 160 });
      carimbar(ficha.querySelector(".comemoracao-selo"));
      passarALuz(ficha.closest(".pagina-do-item")?.querySelector(".capa-vhs"));
      if (!plano) return;

      await espera(200, sinal);
      await Promise.all([subirOXp(plano), encherABarra(plano.antes + plano.acao, 620)]);
      await baterOsPremios(plano.premios, 0);
    }

    /** Cada quest, meta e conquista bate na caixa na sua vez, e o XP dela entra na barra. */
    async function baterOsPremios(premios: PremioDaComemoracao[], jaChegaram: number) {
      for (const [vez, premio] of premios.entries()) {
        const i = jaChegaram + vez;
        await espera(vez === 0 ? 180 : 260, sinal);
        mudar({ premios: i + 1 });
        const linha = ficha.querySelectorAll(".comemoracao-premio")[i];
        if (acompanha) linha.scrollIntoView({ block: "nearest", behavior: "smooth" });
        som.premio(i);
        vibrar(20);
        animar(linha, [{ opacity: 0 }, { opacity: 1 }], { duration: 140 });
        carimbar(linha.querySelector(".comemoracao-premio-desenho")?.firstElementChild, linha.querySelector(".comemoracao-anel"));
        await encherABarra(palco.current!.xp + premio.xp, 420);
      }
    }

    /** O número sobe e, no fim, o eco se abre embaixo dele, uma cor e uma nota de cada vez. */
    async function subirOXp({ acao }: PlanoDaComemoracao) {
      if (acao === 0) return;
      await contar(0, acao, 620, sinal, (valor) => mudar({ acao: valor }));
      som.eco();
      for (let cores = 1; cores <= CORES_DO_ECO.length; cores++) {
        mudar({ cores });
        if (cores < CORES_DO_ECO.length) await espera(75, sinal);
      }
    }

    /** Enche a barra até um XP. Se ela chega ao fim, o nível sobe, e o resto segue na barra nova. */
    async function encherABarra(ate: number, ms: number) {
      for (const trecho of trechosDoXp(palco.current!.xp, ate)) {
        await contar(trecho.de, trecho.ate, ms, sinal, (xp) => mudar({ xp }));
        palco.current!.xp = trecho.ate;
        if (!trecho.sobe) continue;
        await espera(ms > 500 ? 330 : 120, sinal);
        som.nivel();
        vibrar([25, 60, 50]);
        await new Promise<void>((pousou) => setSubida({ nivel: trecho.nivel + 1, aoPousar: pousou }));
        setSubida(null);
        mudar({ nivel: trecho.nivel + 1 });
        som.pouso();
        animar(quadroDoNivel.current, [{ transform: "scale(1.45)" }, { transform: "scale(.94)", offset: 0.6 }, { transform: "none" }], { duration: 300 });
        ms = 420;
      }
    }

    async function somarANota({ antes, acao, premios }: PlanoDaComemoracao, jaChegaram: number) {
      await encherABarra(antes + acao, 420);
      await baterOsPremios(premios, jaChegaram);
    }

    palco.current = { sinal, xp: plano?.antes ?? 0, fila: Promise.resolve(), somarANota };
    // Começa logo depois do efeito, ainda antes de a tela aparecer: em desenvolvimento, o React o
    // desfaz e refaz na hora, e só o segundo vale.
    palco.current.fila = Promise.resolve().then(() => naVez(roteiro, sinal, setAnimando));
    return () => {
      parar.abort();
      if (comecou.current) setSaiu(true);
    };
  }, [plano, parada, calarAntes, caixa, quadroDoNivel]);

  // A nota pode chegar no meio da comemoração: o XP dela espera o fim.
  useEffect(() => {
    if (!nota || nota === notaSomada.current || !plano || !palco.current) return;
    notaSomada.current = nota;
    const { sinal, fila, somarANota } = palco.current;
    if (parada) {
      // As estrelas já tocaram: o som conta só o que veio a mais.
      if (calcularNivel(nota.depois) > calcularNivel(nota.antes)) som.pouso(0.4);
      nota.premios.forEach((_, i) => som.premio(plano.premios.length + i, 0.6 + i * 0.4));
      return;
    }
    palco.current.fila = fila.then(() => naVez(() => somarANota(nota, plano.premios.length), sinal, setAnimando));
  }, [nota, plano, parada]);

  if (!parada && !saiu) return { cena, subida, animando };
  if (!plano) return { cena, subida: null, animando: false };
  const xp = nota?.depois ?? plano.depois;
  const premios = plano.premios.length + (nota?.premios.length ?? 0);
  return { cena: { acao: plano.acao, cores: CORES_DO_ECO.length, xp, nivel: calcularNivel(xp), premios }, subida: null, animando: false };
}

/** Roda uma parte do roteiro. Sair da tela no meio para tudo, sem erro. */
async function naVez(parte: () => Promise<void> | void, sinal: AbortSignal, avisar: (animando: boolean) => void) {
  if (sinal.aborted) return;
  avisar(true);
  try {
    await parte();
  } catch (erro) {
    if (!sinal.aborted) console.error("[Comemoração] parou no meio", erro);
  }
  if (!sinal.aborted) avisar(false);
}

/** Com a tela parada, o som conta o mesmo: o XP, o nível e cada prêmio. */
function tocarParado(plano: PlanoDaComemoracao | null) {
  if (!plano) return;
  if (plano.acao > 0) som.eco(0.4);
  if (calcularNivel(plano.depois) > calcularNivel(plano.antes)) som.pouso(0.95);
  plano.premios.forEach((_, i) => som.premio(i, 1.1 + i * 0.4));
}

/** Um desenho bate na caixa como um carimbo, com um anel que se abre em volta. */
function carimbar(desenho: Element | null | undefined, anel?: Element | null) {
  animar(
    desenho,
    [
      { opacity: 0, transform: "scale(1.7)" },
      { opacity: 1, transform: "scale(.92)", offset: 0.55 },
      { opacity: 1, transform: "none" },
    ],
    { duration: 280, easing: "ease-in" },
  );
  animar(
    anel,
    [
      { opacity: 0, transform: "scale(1)" },
      { opacity: 0.9, transform: "scale(1)", offset: 0.3 },
      { opacity: 0, transform: "scale(1.7)" },
    ],
    { duration: 620, easing: "ease-out" },
  );
}

/** A luz de um videocassete passa pela capa, que chega um pouco mais perto. */
function passarALuz(capa: Element | null | undefined) {
  if (!capa) return;
  const luz = document.createElement("span");
  luz.className = "luz-na-capa";
  luz.setAttribute("aria-hidden", "true");
  const faixa = luz.appendChild(document.createElement("i"));
  capa.append(luz);
  const passou = animar(faixa, [{ transform: "translateX(-110%)" }, { transform: "translateX(110%)" }], { duration: 700, easing: "ease-in-out" });
  if (passou) passou.onfinish = passou.oncancel = () => luz.remove();
  else luz.remove();
  animar(capa, [{ transform: "none" }, { transform: "scale(1.035)", offset: 0.4 }, { transform: "none" }], { duration: 420 });
}
