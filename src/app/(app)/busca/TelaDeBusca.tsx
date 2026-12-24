"use client";

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal, flushSync } from "react-dom";
import { Icone } from "@/components/Icone";
import { statusNaTela, type AcoesDoBacklog } from "@/lib/backlog/na-busca";
import { useBacklogDaBusca } from "@/lib/backlog/useBacklogDaBusca";
import type { PedirBusca } from "@/lib/busca/espera";
import type { Midia, ResultadoDaBusca } from "@/lib/busca/resultado";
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
import { useNoComputador } from "@/lib/navegacao/useNoComputador";
import { useBuscaDoApp } from "../BuscaDoApp";
import { AvisoDoBacklog } from "./AvisoDoBacklog";
import { ComemorarNaBusca } from "./ComemorarNaBusca";
import { EmAlta } from "./EmAlta";
import type { AoEscolherStatus } from "./EscolherStatus";
import { ListaDeFitas } from "./ListaDeFitas";
import { MIDIAS } from "./midias";
import { AvisoDaBusca, DicaDosLivros, FiltrosDeMidia, LupaComEco, PrateleiraVazia, ResultadosCarregando, TEXTOS_DA_BUSCA } from "./PecasDaBusca";
import { enderecoDaFicha } from "./enderecos";
import { useSairParaAFicha } from "./PecasDoResultado";
import { ResultadosNoCelular } from "./ResultadosNoCelular";
import { ResultadosNoComputador } from "./ResultadosNoComputador";

type Props = {
  /** Um termo que já chega com a tela, buscado sem a pessoa digitar. */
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
 * Busca o termo do endereço (?q=, de um link guardado) quando ele chega. A página manda a tela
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
 * A tela de Busca (QL-02). O campo fica no topo no celular e na barra do
 * computador, que tem também a prévia do título ao lado da lista (15/12/2026). Dentro
 * do primeiro acesso, que não tem a barra, o campo é dela. Critérios em
 * docs/features/ql-02-busca.feature.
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
  const { estado, resposta, digitar, confirmar, tentarDeNovo } = useBusca({ termoInicial, pedir });
  // Com o campo vazio ou com 1 letra, o "Em alta" toma o lugar dos resultados (QL-11).
  const emAlta = useEmAlta(estado.fase === "curta", pedirEmAlta);
  const idDaDica = useId();
  const campo = useRef<HTMLInputElement>(null);
  // Quem busca é o campo da barra do app, que fica no topo durante a busca. No primeiro
  // acesso, que não tem a barra, a tela continua com o campo dela.
  const contexto = useBuscaDoApp();
  const buscaDoApp = dentroDeOutraTela ? null : contexto;
  const backlog = useBacklogDaBusca(acoes, buscaDoApp?.atualizarONivel);
  const noComputador = useNoComputador() && buscaDoApp !== null;
  const termoDaBarra = buscaDoApp?.termo ?? "";
  const ultimoTermoDaBarra = useRef("");
  const confirmacoes = buscaDoApp?.confirmacoes ?? 0;
  const ultimaConfirmacao = useRef(confirmacoes);
  const verASaida = buscaDoApp?.verASaida;
  const digitarNoApp = buscaDoApp?.digitar;

  useEffect(() => {
    if (termoDaBarra === ultimoTermoDaBarra.current) return;
    ultimoTermoDaBarra.current = termoDaBarra;
    // Um termo novo começa sem filtro; na volta da ficha, com o filtro de antes.
    setFiltro(verASaida?.()?.filtro ?? null);
    digitar(termoDaBarra);
  }, [digitar, termoDaBarra, verASaida]);

  // O Enter no campo da barra do computador busca sem esperar.
  useEffect(() => {
    if (confirmacoes === ultimaConfirmacao.current) return;
    ultimaConfirmacao.current = confirmacoes;
    confirmar();
  }, [confirmacoes, confirmar]);

  // Na volta da ficha, a busca é pedida de novo, e o status dela é o de agora.
  const { esquecerMarcas } = backlog;
  const atualizada = estado.fase === "pronta" && estado.atualizada ? estado.resposta : null;
  useEffect(() => {
    if (atualizada) esquecerMarcas();
  }, [atualizada, esquecerMarcas]);

  // Num celular mais lento, dá para digitar antes de o JavaScript carregar: o texto fica no
  // campo, mas ninguém ouviu. Quando a tela carrega, ela busca o que já estiver lá.
  useEffect(() => {
    const digitado = campo.current?.value ?? "";
    if (digitado !== termoInicial) digitar(digitado);
  }, [digitar, termoInicial]);

  const buscarOTermoDoEndereco = useCallback(
    (termo: string) => {
      if (!termo) return;
      if (digitarNoApp) return digitarNoApp(termo);
      if (!campo.current) return;
      campo.current.value = termo;
      setFiltro(null);
      digitar(termo);
    },
    [digitar, digitarNoApp],
  );

  const resultados = resposta?.resultados ?? [];
  const foraDoAr = resposta?.foraDoAr ?? [];
  const visiveis = filtro ? resultados.filter((resultado) => resultado.midia === filtro) : resultados;
  const aviso = avisoForaDoAr(foraDoAr);
  const todasForaDoAr = foraDoAr.length === MIDIAS.length;
  const dica = dicaDosLivros(resultados, foraDoAr);

  /** Desfazer tira da tela o botão em foco: ele vai para o "Adicionar" do título. */
  function desfazer() {
    const id = backlog.estado.aviso?.resultado.id;
    flushSync(() => backlog.desfazer());
    if (buscaDoApp && id) document.querySelector<HTMLElement>(`[data-adicionar="${CSS.escape(id)}"]`)?.focus();
  }

  const escolherStatus: AoEscolherStatus = (resultado, de, para) =>
    de === null ? backlog.adicionar(resultado, para) : backlog.trocar(resultado, de, para);

  const aoAbrirFicha = useSairParaAFicha(filtro);
  // No primeiro acesso, a ficha volta para o Backlog: a Busca do app não é de onde a pessoa saiu.
  const fichaDe = (id: string) => (buscaDoApp ? enderecoDaFicha(id) : `/backlog/${id}`);

  function tentar() {
    setFiltro(null);
    tentarDeNovo();
  }

  const aoAdicionar = (resultado: ResultadoDaBusca) => backlog.adicionar(resultado);

  // Iguais no aviso por cima da página e no da barra do primeiro acesso.
  const doAviso = {
    aviso: backlog.estado.aviso,
    aoTentarDeNovo: backlog.adicionar,
    fichaDe,
    aoAbrirFicha,
    aoFechar: backlog.fecharAviso,
    aoSegurar: backlog.segurarAviso,
    aoSoltar: backlog.soltarAviso,
  };
  const comemoracao = backlog.estado.comemoracoes[0];

  // Iguais na lista do celular e na do computador.
  const daLista = resposta && {
    resultados,
    foraDoAr,
    filtro,
    aoFiltrar: setFiltro,
    statusDe: (id: string) => statusNaTela(id, resposta.noBacklog, backlog.estado.marcas),
    aoAdicionar,
    aoEscolherStatus: escolherStatus,
    avisos: (
      <>
        {aviso && <AvisoDaBusca texto={aviso} aoTentar={tentar} />}
        {!todasForaDoAr && resultados.length === 0 && <PrateleiraVazia {...TEXTOS_DA_BUSCA.nada} />}
      </>
    ),
    dica: dica && <DicaDosLivros texto={dica} />,
  };

  return (
    <div className={`mx-auto flex w-full max-w-[1160px] flex-col gap-4 ${buscaDoApp ? "tela-de-busca max-md:-mx-2 max-md:-mt-8 max-md:w-auto max-md:gap-3" : ""}`}>
      {!dentroDeOutraTela && (
        <div className={`flex items-center justify-between gap-4 ${buscaDoApp ? "max-md:sr-only" : ""}`}>
          <h1 className="m-0 text-titulo-celular leading-[1.1] font-bold tracking-[-0.5px] md:text-titulo md:tracking-[-1px]">
            Buscar
          </h1>
          {buscaDoApp && noComputador && (
            <button type="button" aria-label="Fechar a Busca" title="Fechar a Busca" className="fechar-a-busca" onClick={buscaDoApp.fechar}>
              <Icone nome="fechar" tamanho={18} />
            </button>
          )}
        </div>
      )}

      {/* Quem busca é o campo da barra do app; sem ela, o campo é este. */}
      {!buscaDoApp && (
        <div className="flex flex-col gap-2">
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
      )}

      {/* Com o campo da barra, a dica fica aqui, à vista. O leitor de tela já a lê junto com o
          campo, então aqui ela não é lida de novo. */}
      {buscaDoApp && estado.fase === "curta" && (
        <p aria-hidden="true" className="m-0 text-detalhe text-texto-2">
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
          aoAdicionar={aoAdicionar}
          aoEscolherStatus={escolherStatus}
          // No primeiro acesso, abrir uma ficha tiraria a pessoa do passo a passo.
          abreAPagina={buscaDoApp !== null}
        />
      )}

      {estado.fase === "falhou" && <AvisoDaBusca texto={TEXTOS_DA_BUSCA.falhou} aoTentar={tentar} />}

      {estado.fase === "buscando" && <ResultadosCarregando />}

      {daLista && buscaDoApp && !noComputador && <ResultadosNoCelular {...daLista} />}
      {daLista && noComputador && <ResultadosNoComputador {...daLista} progressos={resposta.progressos} />}

      {/* No primeiro acesso, a lista compacta, sem sair da tela. */}
      {resposta && !buscaDoApp && (
        <div className="flex flex-col gap-3">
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
              aoAdicionar={aoAdicionar}
              aoEscolherStatus={escolherStatus}
            />
          )}
          {dica && <DicaDosLivros texto={dica} />}
        </div>
      )}

      {lugarDoAviso === undefined ? (
        <AvisoDoBacklog {...doAviso} aoDesfazer={desfazer} />
      ) : (
        lugarDoAviso &&
        createPortal(<AvisoDoBacklog {...doAviso} aoDesfazer={backlog.desfazer} naBarra />, lugarDoAviso)
      )}

      {comemoracao && (
        <ComemorarNaBusca
          key={comemoracao.resultado.id}
          comemoracao={comemoracao}
          ficha={fichaDe(comemoracao.resultado.id)}
          aoAbrirFicha={aoAbrirFicha}
          aoFechar={backlog.fecharComemoracao}
        />
      )}

      <ContextoDoTermoDoEndereco value={buscarOTermoDoEndereco}>{children}</ContextoDoTermoDoEndereco>
    </div>
  );
}
