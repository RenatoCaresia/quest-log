"use client";

import Link from "next/link";
import { useEffect, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type Ref, type RefObject } from "react";
import { Icone } from "@/components/Icone";
import { IconeDaMidia } from "@/components/IconeDaMidia";
import { calcularNivel, progressoNoNivel, tituloDoNivel, xpParaAlcancarNivel } from "@/domain/progressao/nivel";
import { animar, contar, espera, seguir, semMovimento } from "@/lib/animacao";
import type { Midia } from "@/lib/busca/resultado";
import { barraDoNivel, planoDaComemoracao, trechosDoXp, type PlanoDaComemoracao, type PremioDaComemoracao } from "@/lib/progressao/comemoracao";
import type { MudancaDeXp } from "@/lib/progressao/servidor";
import { avisoDeXp, frasesDoAviso, somaDaAcao } from "@/lib/progressao/tela";
import { estadoDaCena, montarCena, musicaDaCenaParada, type MomentoDaCena } from "@/lib/quests/partitura";
import { ondeVerOQueCompletou } from "@/lib/quests/tela";
import { som } from "@/lib/som/som";
import { vibrar } from "@/lib/vibrar";
import { INFO_DAS_MIDIAS } from "../../busca/midias";
import { NovoNoPerfil } from "../../perfil/NovoNoPerfil";
import type { ConclusaoDeAgora } from "./AvisoDeXp";
import { BotaoDoSom } from "./BotaoDoSom";
import { CORES_DO_ECO, ecoDoNumero } from "./eco-do-numero";
import { SubidaDeNivel } from "./SubidaDeNivel";
import { TelinhaDaConquista, type Telinha, type TelinhaDaEstrela } from "./TelinhaDaConquista";
import { TelinhaDoPremio } from "./TelinhaDoPremio";
import "./Comemoracao.css";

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
  /** Qual prêmio está na telinha dele, quantos títulos já caíram ali e quanto do XP dele já contou. */
  palco: number;
  titulos: number;
  xpDoPremio: number;
};

type Subida = { nivel: number; aoPousar: () => void; destino: RefObject<HTMLElement | null>; dentro?: HTMLElement };

/** As telinhas de uma ação, na ordem em que abrem: cada quest, cada meta e, por último, a conquista. */
type Telinhas = { premios: TelinhaDoPremio[]; conquista: TelinhaDaEstrela | null };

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

const ANTES = (plano: PlanoDaComemoracao): Cena => ({ acao: 0, cores: 0, xp: plano.antes, nivel: calcularNivel(plano.antes), premios: 0, palco: -1, titulos: 0, xpDoPremio: 0 });

/** Se a ação deu mais do que o XP dela e um nível: aí a comemoração abre por cima da ficha. */
const temTelinhas = ({ premios, descobertas }: PlanoDaComemoracao) => premios.length > 0 || descobertas.length > 0;
/** Quanto antes de um prêmio terminar de contar uma tela baixa desce até o nível, em segundos. */
const DESCE_ANTES = 0.25;

/**
 * A comemoração de ganhar XP (QL-05, o protótipo aprovado pelo Renato em 15/12/2026): o símbolo da
 * mídia bate, o XP sobe e enche a barra do nível, e o nível novo passa pela tela. Logo depois de
 * concluir, a primeira nota soma na mesma barra. Vale para todo ganho de XP na ficha, por qualquer
 * caminho (decidido em 16/12/2026).
 *
 * O foco vai para "Filme concluído", e o leitor de tela ouve tudo de uma vez, numa frase pronta; a
 * parte que se mexe é só desenho. Com o movimento reduzido, tudo já aparece pronto.
 *
 * Quando a ação também completa uma quest ou uma meta (QL-07, decidido em 21/12/2026) ou descobre uma
 * conquista (QL-06, decidido em 16/12/2026), a cena continua nas telinhas, uma depois da outra, com
 * uma música só, e são elas que dizem tudo ao leitor de tela.
 */
export function Comemoracao({ midia, titulo, conclusao, daNota = false, comBotaoDoSom = true }: Props) {
  const caixa = useRef<HTMLElement>(null);
  const cabecalho = useRef<HTMLHeadingElement>(null);
  const quadroDoNivel = useRef<HTMLSpanElement>(null);
  const telinhasDaConclusao = useRef<Telinhas>(null);
  const telinhasDaNota = useRef<Telinhas>(null);
  const idDasFrases = useId();
  const plano = useMemo(() => (conclusao.xp ? planoDaComemoracao(conclusao.xp) : null), [conclusao.xp]);
  const nota = useMemo(() => (conclusao.nota ? planoDaComemoracao(conclusao.nota) : null), [conclusao.nota]);
  const premios = [...(plano?.premios ?? []), ...(nota?.premios ?? [])];
  const { cena, subida, animando, pronta } = useCenas(plano, nota, !daNota, caixa, quadroDoNivel, telinhasDaConclusao, telinhasDaNota);

  useEffect(() => {
    if (!daNota) cabecalho.current?.focus({ preventScroll: true });
  }, [daNota]);

  const aviso = conclusao.xp && avisoDaMudanca(conclusao.xp);
  const comTelinhas = plano !== null && temTelinhas(plano);
  const itens = [...(conclusao.xp?.itens ?? []), ...(conclusao.nota?.itens ?? [])];
  const xpNoFim = nota?.depois ?? plano?.depois ?? 0;
  return (
    <section ref={caixa} className="comemoracao" data-animando={animando || undefined}>
      <div className="comemoracao-topo">
        <span className="comemoracao-selo">
          <IconeDaMidia midia={midia} tamanho={32} />
        </span>
        <h2 ref={cabecalho} tabIndex={-1} aria-describedby={aviso && !comTelinhas ? idDasFrases : undefined}>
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
      {/* Só depois de o nível subir na tela: antes, ele contaria o que vem. */}
      {itens.length > 0 && <NovoNoPerfil itens={itens} esperando={animando && !nota} />}
      {comTelinhas && <TelinhasDaAcao ref={telinhasDaConclusao} plano={plano} xp={conclusao.xp!} deQue={daNota ? "nota" : midia} jaChegaram={0} cena={cena} pronta={pronta} />}
      {plano && nota && temTelinhas(nota) && <TelinhasDaAcao ref={telinhasDaNota} plano={nota} xp={conclusao.nota!} deQue="nota" jaChegaram={plano.premios.length} cena={cena} pronta={pronta} />}
      {subida && <SubidaDeNivel key={subida.nivel} {...subida} cor={INFO_DAS_MIDIAS[midia].cor} />}
    </section>
  );
}

const avisoDaMudanca = ({ antes, depois, quests, metas, descobertas, itens }: MudancaDeXp) => avisoDeXp(antes, depois, quests, metas, descobertas, itens);

type PropsDasTelinhas = {
  ref: Ref<Telinhas>;
  plano: PlanoDaComemoracao;
  xp: MudancaDeXp;
  deQue: Midia | "nota";
  /** Os prêmios que já estavam na caixa quando esta ação chegou. */
  jaChegaram: number;
  cena: Cena;
  pronta: boolean;
};

/** Uma telinha para cada quest e cada meta e a da conquista, com a barra do nível que enche junto com a da caixa. */
function TelinhasDaAcao({ ref, plano, xp, deQue, jaChegaram, cena, pronta }: PropsDasTelinhas) {
  const premios = useRef<TelinhaDoPremio[]>([]);
  const conquista = useRef<TelinhaDaEstrela>(null);
  useImperativeHandle(ref, () => ({ premios: premios.current, conquista: conquista.current }));
  const frases = frasesDoAviso(avisoDaMudanca(xp)!);
  const nivel = (quadro: RefObject<HTMLSpanElement | null>) => <NivelDaComemoracao cena={cena} antes={plano.antes} quadro={quadro} naTelinha />;
  return (
    <>
      {plano.premios.map((premio, i) => {
        const vez = cena.palco - jaChegaram;
        return (
          <TelinhaDoPremio
            // A lista não muda, e duas quests podem ter o mesmo título.
            key={i}
            ref={(telinha) => {
              if (telinha) premios.current[i] = telinha;
            }}
            premio={premio}
            frases={frases}
            soma={somaDaAcao(ateOPremio(plano, i), deQue)}
            titulos={i < vez ? premio.quantidade : i === vez ? cena.titulos : 0}
            xp={pronta || i < vez ? premio.xp : i === vez ? cena.xpDoPremio : 0}
            segue={i < plano.premios.length - 1 || plano.descobertas.length > 0}
            pronta={pronta}
            nivel={nivel}
          />
        );
      })}
      {plano.descobertas.length > 0 && <TelinhaDaConquista ref={conquista} descobertas={plano.descobertas} frases={frases} soma={somaDaAcao(xp, deQue)} pronta={pronta} nivel={nivel} />}
    </>
  );
}

/** O que a ação deu até um prêmio, para a soma dele não contar antes da hora o que ainda vem. */
function ateOPremio({ antes, acao, premios }: PlanoDaComemoracao, i: number) {
  const chegaram = premios.slice(0, i + 1);
  return {
    antes,
    depois: chegaram.reduce((xp, premio) => xp + premio.xp, antes + acao),
    quests: chegaram.filter(({ tipo }) => tipo === "quest"),
    metas: chegaram.filter(({ tipo }) => tipo === "meta"),
  };
}

/** "Nível 4, Aprendiz. Faltam 3.800 XP para o nível 5.", para quem ouve a tela. */
function nivelEmPalavras(xp: number): string {
  const nivel = calcularNivel(xp);
  const { falta } = barraDoNivel(nivel, xp, xp);
  return `Nível ${nivel}, ${tituloDoNivel(nivel)}. ${falta === 1 ? "Falta" : "Faltam"} ${numero(falta)} XP para o nível ${nivel + 1}.`;
}

type PropsDoNivel = { cena: Cena; antes: number; quadro: RefObject<HTMLSpanElement | null>; naTelinha?: boolean };

/** O quadrado do nível, o título e a barra: em creme o que já tinha, na cor da mídia o de agora. */
function NivelDaComemoracao({ cena, antes, quadro, naTelinha = false }: PropsDoNivel) {
  const { tinha, agora, falta } = barraDoNivel(cena.nivel, antes, cena.xp);
  const ate = (parte: number) => ({ transform: `translateX(${(parte - 1) * 100}%)` });
  return (
    <div aria-hidden="true" className="comemoracao-nivel">
      <span ref={quadro} className="nivel-do-inicio-numero">
        {cena.nivel}
      </span>
      <span className="comemoracao-nivel-nome">
        {cena.nivel > calcularNivel(antes) && !naTelinha ? `Você chegou ao nível ${cena.nivel}` : `Nível ${cena.nivel}`}
      </span>
      <span className="comemoracao-nivel-titulo">{tituloDoNivel(cena.nivel)}</span>
      <span className="comemoracao-barra">
        <i className="comemoracao-barra-agora" style={ate(agora)} />
        <i className="comemoracao-barra-tinha" style={ate(tinha)} />
      </span>
      <span className="comemoracao-falta">
        {naTelinha ? (
          <QuantoDoNivel cena={cena} falta={falta} />
        ) : (
          <>
            {falta === 1 ? "Falta" : "Faltam"} <strong>{numero(falta)} XP</strong> para o nível {cena.nivel + 1}
          </>
        )}
      </span>
    </div>
  );
}

/** "500 de 16.000 XP": quanto do nível que a barra mostra já foi feito. Cheia, ela ainda é a do nível antigo. */
function QuantoDoNivel({ cena, falta }: { cena: Cena; falta: number }) {
  const { xpDoNivel } = progressoNoNivel(xpParaAlcancarNivel(cena.nivel));
  return (
    <>
      <strong>{numero(xpDoNivel - falta)}</strong> de {numero(xpDoNivel)} XP
    </>
  );
}

/** Cada quest e cada meta, com o desenho e o XP, e o link para ver mais. */
function Premios({ premios, chegaram }: { premios: PremioDaComemoracao[]; chegaram: number }) {
  return (
    <>
      <ul aria-hidden="true" className="comemoracao-premios">
        {premios.map(({ rotulo, titulo, xp }, i) => (
          <li key={i} className="comemoracao-premio" data-por-vir={i >= chegaram || undefined}>
            <span className="comemoracao-premio-desenho">
              <Icone nome="quests" tamanho={44} />
              <span className="comemoracao-anel" />
            </span>
            <span className="comemoracao-premio-rotulo">{rotulo}</span>
            <span className="comemoracao-premio-nome">{titulo}</span>
            <span className="comemoracao-premio-xp">+{numero(xp)} XP</span>
          </li>
        ))}
      </ul>
      <div className="comemoracao-links">
        <Link href={ondeVerOQueCompletou(premios.map(({ rotulo, titulo }) => `${rotulo}: ${titulo}`))} className="link-solto">
          Ver em Quests
        </Link>
      </div>
    </>
  );
}

/**
 * O roteiro da comemoração, do carimbo à última telinha, e depois a nota, que espera a vez dela.
 * Sem movimento, a cena do fim aparece de uma vez, só com o som. Na volta à ficha, também, e em
 * silêncio: ao sair, o Next guarda a página escondida, e o React refaz os efeitos quando ela volta.
 */
function useCenas(
  plano: PlanoDaComemoracao | null,
  nota: PlanoDaComemoracao | null,
  calarAntes: boolean,
  caixa: RefObject<HTMLElement | null>,
  quadroDoNivel: RefObject<HTMLElement | null>,
  telinhasDaConclusao: RefObject<Telinhas | null>,
  telinhasDaNota: RefObject<Telinhas | null>,
) {
  const [parada] = useState(semMovimento);
  const [cena, setCena] = useState<Cena>(() => (plano ? ANTES(plano) : { acao: 0, cores: 0, xp: 0, nivel: 1, premios: 0, palco: -1, titulos: 0, xpDoPremio: 0 }));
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
    const mudar = (parte: Partial<Cena>) =>
      setCena((antes) => (Object.entries(parte).some(([nome, valor]) => antes[nome as keyof Cena] !== valor) ? { ...antes, ...parte } : antes));
    const ficha = caixa.current!;
    // Na Busca, a caixa está numa janela, que cobre a página: o nível passa por dentro dela (QL-03).
    const janela = ficha.closest("dialog") ?? undefined;
    // A tela acompanha os prêmios, até a pessoa rolar por conta própria.
    let acompanha = true;
    const soltar = () => (acompanha = false);
    for (const gesto of ["wheel", "touchmove"]) window.addEventListener(gesto, soltar, { passive: true, signal: sinal });

    async function roteiro() {
      comecou.current = true;
      ficha.scrollIntoView({ block: "nearest", behavior: parada ? "auto" : "smooth" });
      if (calarAntes) som.calar();
      if (plano && temTelinhas(plano)) return encenar(plano, telinhasDaConclusao.current!);
      som.carimbo();
      if (parada) return tocarParado(plano);
      if (plano) setCena(ANTES(plano));
      baterOSelo();
      if (!plano) return;

      await espera(200, sinal);
      await Promise.all([subirOXp(plano), encherABarra(plano.depois, 620)]);
    }

    /** O símbolo da mídia bate na caixa, e a luz passa pela capa. */
    function baterOSelo() {
      vibrar(25);
      animar(ficha, [{ opacity: 0.2 }, { opacity: 1 }], { duration: 160 });
      carimbar(ficha.querySelector(".comemoracao-selo"));
      passarALuz(ficha.closest(".pagina-do-item")?.querySelector(".capa-vhs"));
    }

    /** Uma quest ou uma meta completa bate na caixa, atrás da telinha dela. */
    function baterOPremio(i: number) {
      const linha = ficha.querySelectorAll(".comemoracao-premio")[i];
      if (acompanha) linha.scrollIntoView({ block: "nearest", behavior: "smooth" });
      animar(linha, [{ opacity: 0 }, { opacity: 1 }], { duration: 140 });
      carimbar(linha.querySelector(".comemoracao-premio-desenho")?.firstElementChild, linha.querySelector(".comemoracao-anel"));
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
        await new Promise<void>((pousou) => setSubida({ nivel: trecho.nivel + 1, aoPousar: pousou, destino: quadroDoNivel, dentro: janela }));
        setSubida(null);
        mudar({ nivel: trecho.nivel + 1 });
        som.pouso();
        pousar(quadroDoNivel.current);
        ms = 420;
      }
    }

    async function somarANota(daNota: PlanoDaComemoracao, jaChegaram: number) {
      if (temTelinhas(daNota)) return encenar(daNota, telinhasDaNota.current!, jaChegaram);
      await encherABarra(daNota.depois, 420);
    }

    /**
     * A ação completou uma quest ou uma meta (QL-07) ou descobriu uma conquista (QL-06): uma música só, do
     * carimbo ao último auge, e a tela segue o relógio dela, uma telinha de cada vez. Fechar a que
     * está aberta, sair da ficha ou trocar de aplicativo cala o que falta e mostra tudo pronto. A nota
     * que chega no meio da comemoração segue dali, com `continuaDe` prêmios.
     */
    async function encenar(daAcao: PlanoDaComemoracao, { premios, conquista }: Telinhas, continuaDe?: number) {
      const cenaDaAcao = { ...daAcao, continuaDe };
      const partitura = montarCena(cenaDaAcao);
      const telinhas: Telinha[] = conquista ? [...premios, conquista] : premios;
      const ultima = telinhas.at(-1)!;
      const naCaixa = (agora: number) => {
        const estado = estadoDaCena(partitura, agora);
        return { ...estado, palco: (continuaDe ?? 0) + estado.palco };
      };
      let aberta: Telinha | null = null;
      /** Troca de telinha no mesmo quadro: a tela continua escura. */
      function abrir(telinha: Telinha) {
        if (telinha === aberta) return;
        const anterior = aberta;
        aberta = telinha;
        anterior?.dialogo.close();
        telinha.abrir(anterior !== null);
      }
      if (parada) {
        abrir(ultima);
        ultima.mostrarTudo();
      }
      const musica = parada ? musicaDaCenaParada(cenaDaAcao) : partitura;
      const relogio = await som.musica(musica);

      const cena = new AbortController();
      const interromper = () => {
        som.calar();
        cena.abort();
      };
      const ateOFim = { signal: cena.signal };
      sinal.addEventListener("abort", interromper, ateOFim);
      // A que fechou para dar lugar à próxima não conta.
      for (const telinha of telinhas) telinha.dialogo.addEventListener("close", () => telinha === aberta && interromper(), ateOFim);
      document.addEventListener("visibilitychange", () => document.hidden && interromper(), ateOFim);
      // Tudo isto também pode ter acontecido enquanto o aparelho liberava o som.
      const fechouAntes = parada && !ultima.dialogo.open;
      if (sinal.aborted || document.hidden || fechouAntes) interromper();

      let naLinha = continuaDe ?? 0;
      let palcoAtual = 0;
      let desceu = -1;
      let pouso: { em: number; onde: RefObject<HTMLElement | null> } | null = null;
      function fazer(momento: MomentoDaCena) {
        const doPremio = premios[palcoAtual];
        switch (momento.tipo) {
          case "carimbo":
            return baterOSelo();
          case "abrir":
            palcoAtual = momento.premio;
            return abrir(premios[momento.premio]);
          case "palco":
            return doPremio.chegar();
          case "cai":
            return doPremio.cair(momento.titulo, momento.dura);
          case "pousa":
            return doPremio.pousar(momento.titulo);
          case "trimestre":
            return doPremio.passarOTrimestre(momento.qual);
          case "falta":
            return doPremio.esperar();
          case "premio":
            doPremio.acender();
            return baterOPremio(naLinha++);
          case "salto":
            return doPremio.pular(momento.nota);
          case "degrau":
            for (const quadro of [quadroDoNivel, aberta?.quadroDoNivel]) animar(quadro?.current, [{ transform: "scale(1.3)" }, { transform: "none" }], { duration: 220 });
            return;
          case "noite":
            return abrir(conquista!);
          case "telinha":
            return conquista!.revelar(partitura, momento.em);
          case "auge":
            return conquista!.acender();
          case "nivel": {
            const onde = momento.naTelinha ? aberta! : { quadroDoNivel, dialogo: janela };
            vibrar([25, 60, 50]);
            setSubida({ nivel: momento.nivel, aoPousar: () => {}, destino: onde.quadroDoNivel, dentro: onde.dialogo });
            pouso = { em: momento.pousa, onde: onde.quadroDoNivel };
          }
        }
      }
      function acompanhar(agora: number) {
        mudar(naCaixa(agora));
        const palcoDaVez = partitura.palcos[palcoAtual];
        if (palcoDaVez && desceu < palcoAtual && agora >= palcoDaVez.contar.fim - DESCE_ANTES) {
          desceu = palcoAtual;
          premios[palcoAtual].rolar("nivel");
        }
        if (pouso === null || agora < pouso.em) return;
        setSubida(null);
        pousar(pouso.onde.current);
        pouso = null;
      }
      await seguir(parada ? { momentos: [], fim: musica.fim } : partitura, relogio, cena.signal, { momento: fazer, quadro: acompanhar });

      const interrompida = cena.signal.aborted;
      cena.abort();
      palco.current!.xp = daAcao.depois;
      if (sinal.aborted) return;
      // Numa tela baixa, ela tinha descido até o nível: volta para o ano ou para as capas.
      if (!interrompida) return premios.at(-1)?.rolar("comeco");
      setSubida(null);
      // Trocou de aplicativo no meio: a última espera pronta, para nada passar em branco.
      if (document.hidden) abrir(ultima);
      for (const telinha of telinhas) telinha.mostrarTudo();
      mudar(naCaixa(partitura.fim));
    }

    palco.current = { sinal, xp: plano?.antes ?? 0, fila: Promise.resolve(), somarANota };
    // Começa logo depois do efeito, ainda antes de a tela aparecer: em desenvolvimento, o React o
    // desfaz e refaz na hora, e só o segundo vale.
    palco.current.fila = Promise.resolve().then(() => naVez(roteiro, sinal, setAnimando));
    return () => {
      parar.abort();
      if (comecou.current) setSaiu(true);
    };
  }, [plano, parada, calarAntes, caixa, quadroDoNivel, telinhasDaConclusao, telinhasDaNota]);

  // A nota pode chegar no meio da comemoração: o XP dela espera o fim.
  useEffect(() => {
    if (!nota || nota === notaSomada.current || !plano || !palco.current) return;
    notaSomada.current = nota;
    const { sinal, fila, somarANota } = palco.current;
    const somar = () => naVez(() => somarANota(nota, plano.premios.length), sinal, setAnimando);
    if (parada) {
      if (temTelinhas(nota)) return void somar();
      // As estrelas já tocaram: o som conta só o que veio a mais.
      if (calcularNivel(nota.depois) > calcularNivel(nota.antes)) som.pouso(0.4);
      return;
    }
    // Com uma telinha aberta, a barra da caixa está atrás dela: o XP da nota entra quando ela fecha.
    palco.current.fila = fila.then(() => fechar(caixa.current?.querySelector<HTMLDialogElement>("dialog[open]"), sinal)).then(somar);
  }, [nota, plano, parada, caixa]);

  if (!parada && !saiu) return { cena, subida, animando, pronta: false };
  if (!plano) return { cena, subida: null, animando: false, pronta: true };
  const xp = nota?.depois ?? plano.depois;
  const premios = plano.premios.length + (nota?.premios.length ?? 0);
  return { cena: { acao: plano.acao, cores: CORES_DO_ECO.length, xp, nivel: calcularNivel(xp), premios, palco: premios, titulos: 0, xpDoPremio: 0 }, subida: null, animando: false, pronta: true };
}

/** Espera a telinha fechar, se está aberta, ou a pessoa sair da ficha. */
function fechar(dialogo: HTMLDialogElement | null | undefined, sinal: AbortSignal): Promise<void> {
  return new Promise((fechou) => {
    if (!dialogo?.open || sinal.aborted) return fechou();
    dialogo.addEventListener("close", () => fechou(), { once: true, signal: sinal });
    sinal.addEventListener("abort", () => fechou(), { once: true });
  });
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

/** Com a tela parada, o som conta o mesmo: o XP e o nível. */
function tocarParado(plano: PlanoDaComemoracao | null) {
  if (!plano) return;
  if (plano.acao > 0) som.eco(0.4);
  if (calcularNivel(plano.depois) > calcularNivel(plano.antes)) som.pouso(0.95);
}

/** O número do nível chega ao quadrado dele. */
function pousar(quadro: Element | null) {
  animar(quadro, [{ transform: "scale(1.45)" }, { transform: "scale(.94)", offset: 0.6 }, { transform: "none" }], { duration: 300 });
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
