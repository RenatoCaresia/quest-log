import type { CSSProperties } from "react";
import { Bloco, Esqueleto } from "@/components/Esqueleto";
import { Icone } from "@/components/Icone";
import { IconeDaMidia } from "@/components/IconeDaMidia";
import type { Midia } from "@/lib/busca/resultado";
import { nomesDaFileira, quantosResultados, rotuloDoFiltro, type UnidadeDoFiltro } from "@/lib/busca/tela";
import { INFO_DAS_MIDIAS, MIDIAS } from "./midias";

// Peças da Busca, do Backlog e das barras do computador e do celular.

/** O nome do campo de busca da barra do computador e da barra do celular. */
export const NOME_DO_CAMPO = "Buscar filme, série, jogo ou livro";

// O campo mora na barra do computador, e a lista, na página: o foco passa de um para o outro.
export const ID_DO_CAMPO_DO_COMPUTADOR = "campo-do-computador";
export const CLASSE_DA_LINHA = "resultado-da-busca-escolher";

export function focarNoCampoDoComputador() {
  document.getElementById(ID_DO_CAMPO_DO_COMPUTADOR)?.focus();
}

/** Leva o foco para o título que está na prévia. Devolve false se não há nenhum na tela. */
export function focarNaLinhaEmDestaque(): boolean {
  const linha = document.querySelector<HTMLElement>(`.${CLASSE_DA_LINHA}[aria-current]`);
  linha?.focus();
  return linha !== null;
}

type PropsDosFiltros = {
  contagem: Record<Midia, number>;
  foraDoAr: readonly Midia[];
  filtro: Midia | null;
  aoEscolher: (midia: Midia) => void;
  /** O que o selo conta, para o leitor de tela: "Livros: 3 resultados" ou "Livros: 3 itens". */
  unidade?: UnidadeDoFiltro;
};

/**
 * Um botão por mídia, com o número num selo; a mídia fora do ar fica tracejada. A mídia sem
 * nenhum item fica desligada, menos a escolhida, que sempre dá para desmarcar.
 */
export function FiltrosDeMidia({ contagem, foraDoAr, filtro, aoEscolher, unidade }: PropsDosFiltros) {
  return (
    <div role="group" aria-label="Filtrar por mídia" className="flex gap-2">
      {MIDIAS.map((midia) => {
        const info = INFO_DAS_MIDIAS[midia];
        const fora = foraDoAr.includes(midia);
        const quantos = contagem[midia];
        const escolhida = filtro === midia;
        return (
          <button
            key={midia}
            type="button"
            className="filtro-de-midia"
            aria-pressed={escolhida}
            aria-label={rotuloDoFiltro(midia, quantos, fora, unidade)}
            disabled={fora || (quantos === 0 && !escolhida)}
            data-fora-do-ar={fora || undefined}
            style={{ "--cor-da-midia": info.cor } as CSSProperties}
            onClick={() => aoEscolher(midia)}
          >
            <IconeDaMidia midia={midia} tamanho={22} />
            <span aria-hidden="true" className="filtro-contagem">
              {fora ? "!" : quantos}
            </span>
          </button>
        );
      })}
    </div>
  );
}

type PropsDosFiltrosDaBusca = Omit<PropsDosFiltros, "aoEscolher"> & { aoEscolher: (filtro: Midia | null) => void };

/**
 * Os filtros da página da Busca e do Backlog, com o "Tudo" (15/12/2026). No celular, só o ícone e o
 * número. A mídia sem nenhum item fica desligada, menos a escolhida, que sempre dá para desmarcar.
 */
export function FiltrosDaBusca({ contagem, foraDoAr, filtro, aoEscolher, unidade }: PropsDosFiltrosDaBusca) {
  const total = MIDIAS.reduce((soma, midia) => soma + contagem[midia], 0);
  return (
    <div role="group" aria-label="Filtrar por mídia" className="filtros-da-busca">
      <button
        type="button"
        className="filtro-da-busca filtro-da-busca-tudo"
        aria-pressed={filtro === null}
        onClick={() => aoEscolher(null)}
      >
        <span className="sr-only">{`Tudo: ${quantosResultados(total, unidade)}`}</span>
        <span aria-hidden="true">Tudo</span>
        <span aria-hidden="true" className="filtro-da-busca-numero">
          {total}
        </span>
      </button>
      {MIDIAS.map((midia) => {
        const fora = foraDoAr.includes(midia);
        return (
          <button
            key={midia}
            type="button"
            className="filtro-da-busca"
            aria-pressed={filtro === midia}
            disabled={fora || (contagem[midia] === 0 && filtro !== midia)}
            style={{ "--cor-da-midia": INFO_DAS_MIDIAS[midia].cor } as CSSProperties}
            onClick={() => aoEscolher(midia)}
          >
            <IconeDaMidia midia={midia} tamanho={20} className="filtro-da-busca-icone" />
            <span className="sr-only">{rotuloDoFiltro(midia, contagem[midia], fora, unidade)}</span>
            <span aria-hidden="true" className="filtro-da-busca-nome">
              {nomesDaFileira(midia).titulo}
            </span>
            <span aria-hidden="true" className="filtro-da-busca-numero">
              {fora ? "!" : contagem[midia]}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** O lugar dos resultados enquanto a busca não responde: os do termo de antes já saíram. */
export function ResultadosCarregando() {
  return (
    <Esqueleto className="resultados-carregando">
      <Bloco altura={88} />
      <Bloco altura={88} />
      <Bloco altura={88} />
      <Bloco altura={88} />
    </Esqueleto>
  );
}

/**
 * O aviso discreto de que uma fonte (ou a busca toda) não respondeu. Na busca, com "Tentar de
 * novo"; no "Em alta" (QL-11), sem o botão.
 */
export function AvisoDaBusca({ texto, aoTentar }: { texto: string; aoTentar?: () => void }) {
  return (
    <div role="status" className="aviso-da-busca">
      <Icone nome="alerta" tamanho={18} className="shrink-0 text-jogo" />
      <span className="flex-1">{texto}</span>
      {aoTentar && (
        <button type="button" className="aviso-da-busca-botao" onClick={aoTentar}>
          Tentar de novo
        </button>
      )}
    </div>
  );
}

/** A dica no fim da lista quando nenhum livro veio (dicaDosLivros, em src/lib/busca/tela.ts). */
export function DicaDosLivros({ texto }: { texto: string }) {
  return <p className="m-0 px-0.5 text-detalhe leading-[1.5] text-texto-2">{texto}</p>;
}

/** A prateleira sem fitas: antes de digitar, ou quando a busca não acha nada. */
export function PrateleiraVazia({ titulo, texto, ehATela = false }: { titulo: string; texto: string; /** Sem mais nada na tela, o título dela é este. */ ehATela?: boolean }) {
  const Titulo = ehATela ? "h1" : "span";
  return (
    <div className="prateleira-vazia">
      <span aria-hidden="true" className="flex gap-3">
        {MIDIAS.map((midia) => (
          <span
            key={midia}
            className="prateleira-vazia-midia"
            style={{ "--cor-da-midia": INFO_DAS_MIDIAS[midia].cor } as CSSProperties}
          >
            <IconeDaMidia midia={midia} tamanho={22} />
          </span>
        ))}
      </span>
      <Titulo className="m-0 text-subtitulo font-bold">{titulo}</Titulo>
      <p className="m-0 max-w-[300px] text-base leading-[1.5] text-texto-2">{texto}</p>
    </div>
  );
}

/** A lupa com o ▶ e o eco do logo (docs/identidade-visual.md, "Lupa com eco"). */
export function LupaComEco() {
  const lupa = (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M16.3 16.3L23.5 23.5" />
      {/* O ▶ dentro da lente: a busca é o "play" do app. */}
      <path d="M9.6 8.5v5l3.9-2.5z" />
    </>
  );
  return (
    <svg
      aria-hidden="true"
      className="lupa-eco shrink-0"
      width="28"
      height="28"
      viewBox="0 0 28 28"
      overflow="visible"
      fill="none"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g className="lupa-eco-2">{lupa}</g>
      <g className="lupa-eco-1">{lupa}</g>
      <g className="lupa-eco-frente">{lupa}</g>
    </svg>
  );
}

export const TEXTOS_DA_BUSCA = {
  esperando: {
    titulo: "Prateleira esperando",
    texto: "Digite pelo menos 2 letras para buscar filmes, séries, jogos e livros num campo só.",
  },
  nada: { titulo: "Nenhuma fita nessa prateleira", texto: "Tente outro nome, ou confira a grafia." },
  falhou: "Não deu para buscar agora. Confira a sua conexão.",
};
