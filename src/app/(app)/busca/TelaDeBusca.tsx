"use client";

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { statusNaTela, type AcoesDoBacklog } from "@/lib/backlog/na-busca";
import { useBacklogDaBusca } from "@/lib/backlog/useBacklogDaBusca";
import type { PedirBusca } from "@/lib/busca/espera";
import type { Midia } from "@/lib/busca/resultado";
import {
  anuncioDaBusca,
  avisoForaDoAr,
  dicaDosLivros,
  contarPorMidia,
  proximoFiltro,
  resumoDaBusca,
} from "@/lib/busca/tela";
import { useBusca } from "@/lib/busca/useBusca";
import { useEmAlta, type PedirEmAlta } from "@/lib/busca/useEmAlta";
import { useBuscaDoCelular } from "../BuscaDoCelular";
import { AvisoDoBacklog } from "./AvisoDoBacklog";
import { EmAlta } from "./EmAlta";
import { ListaDeFitas } from "./ListaDeFitas";
import { MIDIAS } from "./midias";
import { AvisoDaBusca, DicaDosLivros, FiltrosDeMidia, LupaComEco, PrateleiraVazia, TEXTOS_DA_BUSCA } from "./PecasDaBusca";

type Props = {
  /** O termo do ?q=, quando a pessoa chega pelo "Ver todas" da prateleira do computador. */
  termoInicial?: string;
  /** Nos testes, uma busca de mentira; no app, a rota /api/busca. */
  pedir?: PedirBusca;
  /** Nos testes, um "Em alta" de mentira; no app, a rota /api/em-alta (QL-11). */
  pedirEmAlta?: PedirEmAlta;
  /** Nos testes, um backlog de mentira; no app, as Server Actions (QL-03). */
  acoes?: AcoesDoBacklog;
  /** O termo do endereço, que chega depois da tela (ver BuscarOTermoDoEndereco). */
  children?: ReactNode;
  /**
   * Dentro de outra tela (o primeiro acesso, S2-01): sem o título "Buscar", porque a página
   * já tem o dela, e com o campo também no computador, onde não há a estante lá em cima.
   */
  dentroDeOutraTela?: boolean;
  /**
   * Onde o aviso de adicionado aparece, quando a outra tela tem o lugar dela (o contador do
   * primeiro acesso). Por cima da página, como na Busca, ele cobria o resultado seguinte num
   * notebook (revisão integrada de 08/12/2026). Enquanto o lugar não existe, o aviso espera.
   */
  lugarDoAviso?: HTMLElement | null;
};

/** Quem chega pelo endereço (?q=) entrega o termo à tela por aqui. */
const ContextoDoTermoDoEndereco = createContext<(termo: string) => void>(() => {});

/**
 * Busca o termo do endereço (?q=, do "Ver todas") quando ele chega. A página manda a tela
 * pronta de cara, com o campo, e só este pedaço espera o pedido: se a tela inteira esperasse,
 * o campo de carregamento seria trocado pelo de verdade depois de a página aparecer, e o que
 * já tivesse sido digitado se perderia.
 */
export function BuscarOTermoDoEndereco({ termo }: { termo: string }) {
  const buscar = useContext(ContextoDoTermoDoEndereco);
  useEffect(() => buscar(termo), [buscar, termo]);
  return null;
}

/**
 * A tela de Busca (QL-02). No celular, é onde se busca: o campo, os filtros e a lista de
 * fitas. No computador, o campo fica na estante lá em cima, e esta tela mostra todas as
 * fitas do "Ver todas". Critérios em docs/features/ql-02-busca.feature.
 */
export function TelaDeBusca({
  termoInicial = "",
  pedir,
  pedirEmAlta,
  acoes,
  children,
  dentroDeOutraTela = false,
  lugarDoAviso,
}: Props) {
  const [filtro, setFiltro] = useState<Midia | null>(null);
  const { estado, resposta, digitar, tentarDeNovo } = useBusca({ termoInicial, pedir });
  // Com o campo vazio ou com 1 letra, o "Em alta" toma o lugar dos resultados (QL-11).
  const emAlta = useEmAlta(estado.fase === "curta", pedirEmAlta);
  const backlog = useBacklogDaBusca(acoes);
  const idDaDica = useId();
  const campo = useRef<HTMLInputElement>(null);
  // No celular, quem busca é o campo da barra de fitas (S2-02, 14/12/2026). No primeiro acesso,
  // que não tem a barra, a tela continua com o campo dela.
  const contextoDoCelular = useBuscaDoCelular();
  const buscaDoCelular = dentroDeOutraTela ? null : contextoDoCelular;
  const termoDaBarra = buscaDoCelular?.termo ?? "";
  const ultimoTermoDaBarra = useRef("");

  useEffect(() => {
    if (termoDaBarra === ultimoTermoDaBarra.current) return;
    ultimoTermoDaBarra.current = termoDaBarra;
    setFiltro(null);
    digitar(termoDaBarra);
  }, [digitar, termoDaBarra]);

  // Num celular mais lento, dá para digitar antes de o JavaScript carregar: o texto fica no
  // campo, mas ninguém ouviu. Quando a tela carrega, ela busca o que já estiver lá.
  useEffect(() => {
    const digitado = campo.current?.value ?? "";
    if (digitado !== termoInicial) digitar(digitado);
  }, [digitar, termoInicial]);

  const buscarOTermoDoEndereco = useCallback(
    (termo: string) => {
      if (!termo || !campo.current) return;
      campo.current.value = termo;
      setFiltro(null);
      digitar(termo);
    },
    [digitar],
  );

  const resultados = resposta?.resultados ?? [];
  const foraDoAr = resposta?.foraDoAr ?? [];
  const visiveis = filtro ? resultados.filter((resultado) => resultado.midia === filtro) : resultados;
  const aviso = avisoForaDoAr(foraDoAr);
  const todasForaDoAr = foraDoAr.length === MIDIAS.length;
  const dica = dicaDosLivros(resultados, foraDoAr);

  function tentar() {
    setFiltro(null);
    tentarDeNovo();
  }

  return (
    <div className="mx-auto flex w-full max-w-[1160px] flex-col gap-4">
      {!dentroDeOutraTela && (
        <h1 className="m-0 text-titulo-celular leading-[1.1] font-bold tracking-[-0.5px] md:text-titulo md:tracking-[-1px]">
          Buscar
        </h1>
      )}

      {/* No computador, quem busca é o campo da estante, lá em cima, e no celular, o da barra de
          fitas. Dentro de outra tela, o campo é este. Escondido, ele ainda recebe o termo do ?q=. */}
      <div className={`flex flex-col gap-2 ${dentroDeOutraTela ? "" : buscaDoCelular ? "hidden" : "md:hidden"}`}>
        <label htmlFor="campo-da-tela-de-busca" className="text-xs font-bold tracking-[3px] text-texto-2 uppercase">
          Filme, série, jogo ou livro
        </label>
        <div className="campo-de-busca campo-de-busca-largo">
          <LupaComEco />
          {/* Sem value controlado: assim o React não apaga o que foi digitado antes de carregar. */}
          <input
            ref={campo}
            id="campo-da-tela-de-busca"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            defaultValue={termoInicial}
            aria-describedby={idDaDica}
            onChange={(evento) => {
              setFiltro(null);
              digitar(evento.target.value);
            }}
          />
        </div>
        {/* Com resultados na tela, a dica sai da vista (sobra lugar para a lista), mas o leitor de tela continua lendo. */}
        <span id={idDaDica} className={estado.fase === "curta" ? "text-detalhe text-texto-2" : "sr-only"}>
          A busca começa a partir de 2 letras.
        </span>
      </div>

      {/* Com o campo da barra do celular, a dica fica aqui, à vista. O leitor de tela já a lê junto
          com o campo da barra, então aqui ela não é lida de novo. */}
      {buscaDoCelular && estado.fase === "curta" && (
        <p aria-hidden="true" className="m-0 text-detalhe text-texto-2 md:hidden">
          A busca começa a partir de 2 letras.
        </p>
      )}

      {/* O leitor de tela anuncia quantas fitas vieram, cada vez que uma busca termina. */}
      <span role="status" className="sr-only">
        {estado.fase === "pronta" ? anuncioDaBusca(estado.resposta.resultados.length) : ""}
      </span>

      {estado.fase === "curta" && (
        <EmAlta
          resposta={emAlta}
          statusDe={(id) => statusNaTela(id, emAlta?.noBacklog, backlog.estado.marcas)}
          aoAdicionar={backlog.adicionar}
        />
      )}

      {estado.fase === "falhou" && <AvisoDaBusca texto={TEXTOS_DA_BUSCA.falhou} aoTentar={tentar} />}

      {estado.fase === "buscando" && !resposta && <p className="m-0 text-item text-texto-2">Rebobinando a fita…</p>}

      {resposta && (estado.fase === "pronta" || estado.fase === "buscando") && (
        <div className="flex flex-col gap-3" aria-busy={estado.fase === "buscando"} data-buscando={estado.fase === "buscando" || undefined}>
          {resultados.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <FiltrosDeMidia
                contagem={contarPorMidia(resultados)}
                foraDoAr={foraDoAr}
                filtro={filtro}
                aoEscolher={(midia) => setFiltro(proximoFiltro(filtro, midia))}
              />
              <span className="ml-auto text-detalhe text-texto-2">
                {resumoDaBusca(resultados.length, filtro, visiveis.length)}
              </span>
            </div>
          )}
          {aviso && <AvisoDaBusca texto={aviso} aoTentar={tentar} />}
          {!todasForaDoAr && resultados.length === 0 && <PrateleiraVazia {...TEXTOS_DA_BUSCA.nada} />}
          {visiveis.length > 0 && (
            <ListaDeFitas
              resultados={visiveis}
              statusDe={(id) => statusNaTela(id, resposta.noBacklog, backlog.estado.marcas)}
              aoAdicionar={backlog.adicionar}
            />
          )}
          {dica && <DicaDosLivros texto={dica} />}
        </div>
      )}

      {lugarDoAviso === undefined ? (
        <AvisoDoBacklog
          aviso={backlog.estado.aviso}
          aoDesfazer={backlog.desfazer}
          aoTentarDeNovo={backlog.adicionar}
          aoFechar={backlog.fecharAviso}
          aoSegurar={backlog.segurarAviso}
          aoSoltar={backlog.soltarAviso}
        />
      ) : (
        lugarDoAviso &&
        createPortal(
          <AvisoDoBacklog
            aviso={backlog.estado.aviso}
            aoDesfazer={backlog.desfazer}
            aoTentarDeNovo={backlog.adicionar}
            aoFechar={backlog.fecharAviso}
            aoSegurar={backlog.segurarAviso}
            aoSoltar={backlog.soltarAviso}
            naBarra
          />,
          lugarDoAviso,
        )
      )}

      <ContextoDoTermoDoEndereco value={buscarOTermoDoEndereco}>{children}</ContextoDoTermoDoEndereco>
    </div>
  );
}
