"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { Icone } from "@/components/Icone";
import { esperarGravarAntesDeIr } from "@/lib/backlog/gravacoes";
import {
  ALTURA_DO_CAMPO,
  campoAbreAoSoltar,
  campoArrastado,
  FITAS,
  fitaEmbaixoDoDedo,
  telaDaRota,
  virouArrasto,
  type Tela,
} from "@/lib/navegacao/barra";
import { alturaDoTeclado } from "@/lib/navegacao/teclado";
import { useBarraSuave } from "@/lib/navegacao/useBarraSuave";
import { useNoComputador } from "@/lib/navegacao/useNoComputador";
import { vibrar } from "@/lib/vibrar";
import { NOME_DO_CAMPO } from "./busca/PecasDaBusca";
import { useBuscaDoApp, useCampoDaBusca } from "./BuscaDoApp";
import { CarretelVhs } from "./CarretelVhs";
import { INFO_DAS_TELAS } from "./telas";
import "./BarraDeFitas.css";

type Gesto = { x0: number; arrastando: boolean };
type GestoDaLinha = { y0: number; comeco: number; arrastando: boolean };

function observarAreaVisivel(avisar: () => void) {
  const area = window.visualViewport;
  area?.addEventListener("resize", avisar);
  area?.addEventListener("scroll", avisar);
  return () => {
    area?.removeEventListener("resize", avisar);
    area?.removeEventListener("scroll", avisar);
  };
}

function lerTeclado() {
  const area = window.visualViewport;
  return area ? alturaDoTeclado(window.innerHeight, area.height, area.offsetTop) : 0;
}

function lerTopo() {
  return window.visualViewport?.offsetTop ?? 0;
}

function LupaDaLinha() {
  return (
    <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none">
      <g stroke="currentColor" strokeWidth="2.55" strokeLinecap="round">
        <circle cx="10" cy="10" r="7.25" />
        <path d="M15.4 15.4 21 21" />
      </g>
      <path fill="var(--color-jogo)" d="M8.3 6.5 13.5 10 8.3 13.5Z" />
    </svg>
  );
}

/**
 * A barra do celular (S2-02): uma fita VHS para Início, Backlog, Quests e Perfil, e a da tela
 * atual fica inserida no aparelho, com os dois carretéis girando. Tocar numa fita troca de tela;
 * arrastar o dedo ergue a fita embaixo dele, e soltar insere essa fita.
 *
 * Em cima das fitas fica a linha da busca (14/12/2026): tocar nela mostra o campo de busca, e
 * apertar e arrastar faz o campo seguir o dedo. Tocar no campo abre a Busca, onde ele fica sempre
 * aberto no topo. Critérios em docs/features/s2-02-barra-do-app.feature.
 */
export function BarraDeFitas() {
  const caminho = usePathname() ?? "";
  const router = useRouter();
  const atual = telaDaRota(caminho);
  // A página de um título aberto pela Busca (/busca/…) é como uma ficha: sem o campo no topo.
  const naBusca = caminho === INFO_DAS_TELAS.busca.href;
  const busca = useBuscaDoApp();

  const [erguida, setErguida] = useState<Tela | null>(null);
  const gesto = useRef<Gesto | null>(null);
  // Depois de um arrasto, o navegador ainda dispara um clique: ele não pode trocar de tela de novo.
  const ignorarClique = useRef(false);

  // O campo lembra em que página foi aberto: escolher uma fita troca a página, e ele se esconde.
  const [abertoEm, setAbertoEm] = useState<string | null>(null);
  // Trocar de página sempre esconde o campo: ao voltar à página em que ele foi aberto, ele
  // continua escondido.
  const [caminhoDoCampo, setCaminhoDoCampo] = useState(caminho);
  if (caminho !== caminhoDoCampo) {
    setCaminhoDoCampo(caminho);
    setAbertoEm(null);
  }
  const campoAberto = naBusca || abertoEm === caminho;
  const [puxado, setPuxado] = useState<number | null>(null);
  const gestoDaLinha = useRef<GestoDaLinha | null>(null);
  const ignorarCliqueDaLinha = useRef(false);
  const campo = useCampoDaBusca();
  const idDoCampo = useId();
  const idDaDica = useId();

  // O foco vem antes da navegação. Na Busca, o mesmo input fica no topo mesmo depois do Enter.
  const gaveta = useRef<HTMLDivElement>(null);
  const [campoFocado, setCampoFocado] = useState(false);
  const noComputador = useNoComputador();
  const barra = useBarraSuave(caminho, !noComputador && !campoAberto && puxado === null && erguida === null);
  const noTopo = !noComputador && (naBusca || (campoAberto && campoFocado));
  const topo = useSyncExternalStore(observarAreaVisivel, lerTopo, () => 0);
  const teclado = useSyncExternalStore(observarAreaVisivel, lerTeclado, () => 0);
  const soOCampo = noTopo && campoFocado && teclado > 0;

  // Só o teclado cobre o fim dos resultados e o aviso de adicionar.
  useEffect(() => {
    if (!soOCampo) return;
    const raiz = document.documentElement;
    raiz.style.setProperty("--fim-coberto", `${teclado}px`);
    return () => {
      raiz.style.removeProperty("--fim-coberto");
    };
  }, [soOCampo, teclado]);

  function comecar(evento: PointerEvent<HTMLDivElement>) {
    gesto.current = { x0: evento.clientX, arrastando: false };
    ignorarClique.current = false;
  }

  function mover(evento: PointerEvent<HTMLDivElement>) {
    const atualGesto = gesto.current;
    if (!atualGesto) return;
    if (!atualGesto.arrastando) {
      if (!virouArrasto(evento.clientX - atualGesto.x0)) return;
      atualGesto.arrastando = true;
      // O dedo continua "preso" à barra mesmo se sair dela durante o arrasto.
      evento.currentTarget.setPointerCapture?.(evento.pointerId);
    }
    const caixa = evento.currentTarget.getBoundingClientRect();
    const tela = FITAS[fitaEmbaixoDoDedo(evento.clientX - caixa.left, caixa.width)];
    if (tela !== erguida) {
      if (erguida !== null) vibrar(5);
      setErguida(tela);
    }
  }

  function terminar() {
    const atualGesto = gesto.current;
    gesto.current = null;
    if (!atualGesto?.arrastando) return;
    // Só o clique que vem logo depois de soltar é do arrasto: no próximo instante a trava
    // sai, para um Enter do teclado (que não começa com toque) não ser cancelado.
    ignorarClique.current = true;
    setTimeout(() => {
      ignorarClique.current = false;
    }, 0);
    const destino = erguida;
    setErguida(null);
    if (destino && destino !== atual) {
      vibrar([8, 50, 16]);
      router.push(INFO_DAS_TELAS[destino].href);
    }
  }

  function cancelar() {
    gesto.current = null;
    setErguida(null);
  }

  function escolher(evento: MouseEvent<HTMLAnchorElement>, tela: Tela) {
    if (ignorarClique.current || tela === atual) {
      ignorarClique.current = false;
      evento.preventDefault();
      return;
    }
    // Com um item da busca ainda a caminho do servidor, o Backlog espera ele chegar; a fita
    // vibra no clique de verdade, depois da espera.
    if (tela === "backlog") esperarGravarAntesDeIr(evento);
    if (evento.defaultPrevented) return;
    vibrar([8, 50, 16]);
  }

  // A linha da busca: um toque mostra ou esconde o campo, e apertar e arrastar faz ele seguir o
  // dedo. Ao soltar no meio do caminho, ele termina de abrir a partir da metade.
  function comecarALinha(evento: PointerEvent<HTMLButtonElement>) {
    gestoDaLinha.current = { y0: evento.clientY, comeco: campoAberto ? ALTURA_DO_CAMPO : 0, arrastando: false };
    ignorarCliqueDaLinha.current = false;
  }

  function moverALinha(evento: PointerEvent<HTMLButtonElement>) {
    const atualGesto = gestoDaLinha.current;
    if (!atualGesto) return;
    const paraCima = atualGesto.y0 - evento.clientY;
    if (!atualGesto.arrastando) {
      if (!virouArrasto(paraCima)) return;
      atualGesto.arrastando = true;
      evento.currentTarget.setPointerCapture?.(evento.pointerId);
    }
    setPuxado(campoArrastado(atualGesto.comeco, paraCima));
  }

  function soltarALinha() {
    const atualGesto = gestoDaLinha.current;
    gestoDaLinha.current = null;
    if (!atualGesto?.arrastando) return;
    ignorarCliqueDaLinha.current = true;
    setTimeout(() => {
      ignorarCliqueDaLinha.current = false;
    }, 0);
    setAbertoEm(campoAbreAoSoltar(puxado ?? atualGesto.comeco) ? caminho : null);
    setPuxado(null);
  }

  function cancelarALinha() {
    gestoDaLinha.current = null;
    setPuxado(null);
  }

  function tocarNaLinha() {
    if (ignorarCliqueDaLinha.current) {
      ignorarCliqueDaLinha.current = false;
      return;
    }
    // Só mostra o campo: o teclado sobe quando a pessoa toca nele (decidido em 14/12/2026).
    setAbertoEm(campoAberto ? null : caminho);
  }

  function focarOCampo() {
    setCampoFocado(true);
    if (naBusca) return;
    // Meça antes de mudar de posição. Animar só a gaveta mantém o teclado e o cursor no input.
    const elemento = gaveta.current;
    if (elemento?.animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const distancia = elemento.getBoundingClientRect().top - topo;
      elemento.animate([{ transform: `translateY(${distancia}px)` }, { transform: "none" }], {
        duration: 260,
        easing: "cubic-bezier(.22,.74,.25,1)",
      });
    }
    busca?.abrir();
  }

  function limparBusca() {
    busca?.digitar("");
    campo.current?.focus({ preventScroll: true });
  }

  /** A tecla de buscar do teclado busca na hora e guarda o teclado, para a lista aparecer inteira. */
  function confirmar(evento: KeyboardEvent<HTMLInputElement>) {
    if (evento.key !== "Enter" || evento.nativeEvent.isComposing) return;
    busca?.confirmar();
    evento.currentTarget.blur();
  }

  const aVista = puxado ?? (campoAberto ? ALTURA_DO_CAMPO : 0);

  return (
    <nav
      ref={barra}
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 bg-[linear-gradient(180deg,transparent_0%,var(--color-fundo)_30%)] px-3 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] md:hidden"
    >
      <div className="aparelho" data-so-o-campo={soOCampo || undefined}>
        {!noTopo && !naBusca && (
          <button
            type="button"
            className="linha-da-busca"
            data-aberta={campoAberto || undefined}
            aria-expanded={campoAberto}
            aria-controls={idDoCampo}
            aria-label={campoAberto ? "Esconder a busca" : "Mostrar a busca"}
            onClick={tocarNaLinha}
            onPointerDown={comecarALinha}
            onPointerMove={moverALinha}
            onPointerUp={soltarALinha}
            onPointerCancel={cancelarALinha}
          >
            <LupaDaLinha />
            <span aria-hidden="true" className="linha-da-busca-traco" />
          </button>
        )}
        <div
          ref={gaveta}
          id={idDoCampo}
          data-no-topo={noTopo || undefined}
          className="gaveta-da-busca"
          data-arrastando={puxado !== null || undefined}
          style={{ height: aVista, top: noTopo ? topo : undefined }}
          // Escondido, o campo sai do caminho do Tab e do leitor de tela.
          inert={aVista === 0}
        >
          {noTopo && (
            <button type="button" className="voltar-da-busca" aria-label="Fechar a Busca" onClick={busca?.fechar}>
              <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path d="M20 12H4M11.5 4.5 4 12l7.5 7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}
          <div className="campo-de-busca campo-da-barra" data-atual={noTopo || undefined}>
            <input
              ref={campo}
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              aria-label={NOME_DO_CAMPO}
              aria-describedby={idDaDica}
              aria-current={naBusca ? "page" : undefined}
              placeholder={NOME_DO_CAMPO}
              onFocus={focarOCampo}
              onBlur={() => setCampoFocado(false)}
              onKeyDown={confirmar}
              onChange={(evento) => busca?.digitar(evento.target.value)}
            />
            {noTopo && busca?.termo && (
              <button
                type="button"
                className="limpar-busca"
                aria-label="Limpar busca"
                onPointerDown={(evento) => evento.preventDefault()}
                onClick={limparBusca}
              >
                <Icone nome="fechar" tamanho={18} />
              </button>
            )}
          </div>
          <span id={idDaDica} className="sr-only">
            A busca começa a partir de 2 letras.
          </span>
        </div>
        <div
          className="fileira-de-fitas"
          onPointerDown={comecar}
          onPointerMove={mover}
          onPointerUp={terminar}
          onPointerCancel={cancelar}
        >
          <span aria-hidden="true" className="aparelho-frente" />
          {FITAS.map((tela) => {
            const info = INFO_DAS_TELAS[tela];
            return (
              <Link
                key={tela}
                href={info.href}
                aria-current={tela === atual ? "page" : undefined}
                onClick={(evento) => escolher(evento, tela)}
                draggable={false}
                className="fita-link"
                style={{ "--cor-da-fita": info.cor } as CSSProperties}
              >
                <span aria-hidden="true" className="fita" data-erguida={tela === erguida && tela !== atual}>
                  <span className="fita-janela fita-janela-esquerda">
                    <CarretelVhs lado="esquerda" girando={tela === atual} />
                  </span>
                  <span className="fita-etiqueta">
                    <span className="fita-faixa" />
                    <span className="fita-simbolo">
                      <Icone nome={info.icone} tamanho={14} />
                    </span>
                  </span>
                  <span className="fita-janela fita-janela-direita">
                    <CarretelVhs lado="direita" girando={tela === atual} />
                  </span>
                </span>
                {/* A frente do aparelho: a luz da fita que está tocando e a tecla com o nome da tela. */}
                <span className="fita-painel">
                  <span aria-hidden="true" className="fita-luz" />
                  <span className="fita-tecla">{info.nome}</span>
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
