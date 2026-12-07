"use client";

import { useId, useOptimistic, useRef, useState, useTransition, type FormEvent } from "react";
import { PAGINAS_NO_MAXIMO, paginaValida, totalValido } from "@/domain/progresso/livro";
import { barraDoProgresso, chegouAoFim, progressoNoStatus, type ProgressoDoItem } from "@/domain/progresso/progresso";
import { episodioValido, maisUmEpisodio, type Episodio, type EpisodiosPorTemporada } from "@/domain/progresso/serie";
import {
  maisUmEpisodioDoItem,
  mudarStatusDoItem,
  registrarEpisodioDoItem,
  registrarPaginaDoItem,
  type RespostaDoProgresso,
} from "@/lib/backlog/acoes";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import { textoDaBarra, textoDoProgresso } from "@/lib/progresso/tela";
import { useMostrarXp } from "./AvisoDeXp";

/** No app, as Server Actions; nos testes, de mentira. */
type Acoes = {
  registrarPagina?: typeof registrarPaginaDoItem;
  registrarEpisodio?: typeof registrarEpisodioDoItem;
  maisUm?: typeof maisUmEpisodioDoItem;
  concluir?: typeof mudarStatusDoItem;
};

type Props = Acoes & { item: Pick<ItemDoBacklog, "id" | "status" | "progresso"> };

/**
 * O progresso de um livro ou de uma série, na página do item (QL-10): a página ou o episódio,
 * a barra e, no fim, a sugestão de concluir. Muda só com o item em andamento; pausado ou
 * abandonado, só mostra onde parou; em Quero e em Concluído, não aparece. Não dá XP.
 */
export function Progresso({ item, ...acoes }: Props) {
  if (item.progresso === null) return null;
  const modo = progressoNoStatus(item.status);
  if (modo === "escondido") return null;
  return <ProgressoQueAparece idNaFonte={item.id} progresso={item.progresso} muda={modo === "muda"} {...acoes} />;
}

type PropsQueAparecem = Acoes & { idNaFonte: string; progresso: ProgressoDoItem; muda: boolean };

function ProgressoQueAparece({
  idNaFonte,
  progresso,
  muda,
  registrarPagina = registrarPaginaDoItem,
  registrarEpisodio = registrarEpisodioDoItem,
  maisUm = maisUmEpisodioDoItem,
  concluir = mudarStatusDoItem,
}: PropsQueAparecem) {
  // A tela mostra o progresso novo na hora; se o banco recusar, ele volta sozinho.
  const [mostrado, mostrar] = useOptimistic(progresso);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [gravando, iniciar] = useTransition();
  const mostrarXp = useMostrarXp();
  const idDoTitulo = useId();

  /** Grava pela Server Action; o progresso novo, quando a tela sabe qual é, aparece antes. */
  function gravar(novo: ProgressoDoItem | null, acao: () => Promise<RespostaDoProgresso>) {
    setErro("");
    iniciar(async () => {
      if (novo) mostrar(novo);
      const resposta = await acao();
      if (resposta.erro) {
        setErro(resposta.erro);
        return;
      }
      setAviso(novo ? `Progresso salvo: ${textoDoProgresso(novo)}.` : "Progresso salvo.");
    });
  }

  function concluirOItem() {
    setErro("");
    iniciar(async () => {
      const resposta = await concluir(idNaFonte, "concluido");
      if (resposta.erro) setErro(resposta.erro);
      else if (resposta.xp) mostrarXp(resposta.xp);
    });
  }

  const barra = barraDoProgresso(mostrado);
  return (
    <section aria-labelledby={idDoTitulo} className="progresso">
      <h2 id={idDoTitulo} className="campo-rotulo m-0">
        Progresso
      </h2>
      <p className="m-0 text-subtitulo font-bold">{textoDoProgresso(mostrado)}</p>
      {barra !== null && (
        <div className="flex items-center gap-3">
          <div
            role="progressbar"
            aria-labelledby={idDoTitulo}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={barra}
            className="progresso-barra"
          >
            <div className="progresso-barra-cheia" style={{ width: `${barra}%` }} />
          </div>
          {/* O leitor de tela lê o número na barra. */}
          <span aria-hidden="true" className="text-detalhe text-texto-2">
            {textoDaBarra(barra)}
          </span>
        </div>
      )}

      {muda && chegouAoFim(mostrado) && (
        <div className="flex flex-wrap items-center gap-3">
          <p className="m-0 text-corpo">Terminou?</p>
          <button type="button" className="botao botao-principal" disabled={gravando} onClick={concluirOItem}>
            Marcar como concluído
          </button>
        </div>
      )}

      {/* A chave é o progresso do banco: depois de gravar, os campos mostram o que ficou. */}
      {muda && progresso.midia === "livro" && mostrado.midia === "livro" && (
        <FormularioDaPagina
          key={`${progresso.pagina}-${progresso.totalDePaginas}`}
          progresso={progresso}
          gravando={gravando}
          salvar={(pagina, totalDePaginas) =>
            gravar({ midia: "livro", pagina, totalDePaginas }, () => registrarPagina(idNaFonte, pagina, totalDePaginas))
          }
        />
      )}
      {muda && progresso.midia === "serie" && mostrado.midia === "serie" && (
        <>
          {!chegouAoFim(mostrado) && (
            <button
              type="button"
              className="botao botao-secundario self-start"
              disabled={gravando}
              onClick={() => {
                const proximo = maisUmEpisodio(mostrado.onde, mostrado.episodios);
                // Sem os episódios do TMDB, a tela não sabe qual é o próximo: o servidor busca.
                const novo = mostrado.episodios.length > 0 && proximo ? { ...mostrado, onde: proximo } : null;
                gravar(novo, () => maisUm(idNaFonte));
              }}
            >
              Mais um episódio
            </button>
          )}
          <FormularioDoEpisodio
            key={`${progresso.onde?.temporada}-${progresso.onde?.episodio}-${progresso.episodios.length}`}
            onde={progresso.onde}
            episodios={progresso.episodios}
            gravando={gravando}
            salvar={(onde) => {
              const novo = progresso.episodios.length > 0 ? { ...progresso, onde } : null;
              gravar(novo, () => registrarEpisodio(idNaFonte, onde.temporada, onde.episodio));
            }}
          />
        </>
      )}

      {erro && (
        <p role="alert" className="m-0 text-detalhe text-filme">
          {erro}
        </p>
      )}
      <p role="status" className="sr-only">
        {aviso}
      </p>
    </section>
  );
}

type Problema = { campo: "primeiro" | "segundo"; texto: string };

/** A página e o total do livro. O total vem da Open Library, e a pessoa corrige se a edição dela é outra. */
function FormularioDaPagina({
  progresso,
  gravando,
  salvar,
}: {
  progresso: Extract<ProgressoDoItem, { midia: "livro" }>;
  gravando: boolean;
  salvar: (pagina: number, totalDePaginas: number | null) => void;
}) {
  const [pagina, setPagina] = useState(progresso.pagina?.toString() ?? "");
  const [total, setTotal] = useState(progresso.totalDePaginas?.toString() ?? "");

  return (
    <FormularioDeDoisCampos
      rotulos={["Página", "Total de páginas"]}
      valores={[pagina, total]}
      mudar={[setPagina, setTotal]}
      botao="Salvar página"
      gravando={gravando}
      enviar={() => {
        const novaPagina = Number(pagina);
        const novoTotal = total.trim() === "" ? null : Number(total);
        const problema = problemaDaPagina(novaPagina, novoTotal, novoTotal !== progresso.totalDePaginas);
        if (problema) return problema;
        salvar(novaPagina, novoTotal);
        return null;
      }}
    />
  );
}

/** O que está errado na página e no total, no campo que a pessoa mudou. */
function problemaDaPagina(pagina: number, total: number | null, mudouOTotal: boolean): Problema | null {
  const maximo = PAGINAS_NO_MAXIMO.toLocaleString("pt-BR");
  if (total !== null && !totalValido(total, null)) return { campo: "segundo", texto: `O total vai de 1 a ${maximo} páginas.` };
  if (!paginaValida(pagina, null)) return { campo: "primeiro", texto: `A página vai de 1 a ${maximo}.` };
  if (total !== null && pagina > total) {
    // Quem mexeu no total recebe o aviso no total; quem mexeu só na página, na página.
    return mudouOTotal
      ? { campo: "segundo", texto: "O total não pode ser menor que a página em que você está." }
      : { campo: "primeiro", texto: `A página vai de 1 a ${total.toLocaleString("pt-BR")}.` };
  }
  return null;
}

/** Escolher a temporada e o episódio. Sem os episódios do TMDB, quem confere é o servidor. */
function FormularioDoEpisodio({
  onde,
  episodios,
  gravando,
  salvar,
}: {
  onde: Episodio | null;
  episodios: EpisodiosPorTemporada;
  gravando: boolean;
  salvar: (onde: Episodio) => void;
}) {
  const [temporada, setTemporada] = useState(onde?.temporada.toString() ?? "");
  const [episodio, setEpisodio] = useState(onde?.episodio.toString() ?? "");

  return (
    <FormularioDeDoisCampos
      rotulos={["Temporada", "Episódio"]}
      valores={[temporada, episodio]}
      mudar={[setTemporada, setEpisodio]}
      botao="Ir para o episódio"
      gravando={gravando}
      enviar={() => {
        const novo = { temporada: Number(temporada), episodio: Number(episodio) };
        const problema = episodios.length > 0 ? problemaDoEpisodio(novo, episodios) : null;
        if (problema) return problema;
        salvar(novo);
        return null;
      }}
    />
  );
}

function problemaDoEpisodio(onde: Episodio, episodios: EpisodiosPorTemporada): Problema | null {
  if (episodioValido(onde, episodios)) return null;
  const quantos: number | undefined = episodios[onde.temporada - 1];
  if (!Number.isInteger(onde.temporada) || quantos === undefined) {
    return { campo: "primeiro", texto: `A temporada vai de 1 a ${episodios.length}.` };
  }
  return { campo: "segundo", texto: `A temporada ${onde.temporada} vai do episódio 1 ao ${quantos}.` };
}

/**
 * Dois números lado a lado e um botão. A tela confere antes de enviar e põe o aviso embaixo
 * do campo errado, que recebe o foco; o banco confere de novo.
 */
function FormularioDeDoisCampos({
  rotulos,
  valores,
  mudar,
  botao,
  gravando,
  enviar,
}: {
  rotulos: [string, string];
  valores: [string, string];
  mudar: [(valor: string) => void, (valor: string) => void];
  botao: string;
  gravando: boolean;
  enviar: () => Problema | null;
}) {
  const [problema, setProblema] = useState<Problema | null>(null);
  const campos = { primeiro: useRef<HTMLInputElement>(null), segundo: useRef<HTMLInputElement>(null) };
  const ids = { primeiro: useId(), segundo: useId() };
  const idDoProblema = useId();

  function aoEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const novo = enviar();
    setProblema(novo);
    if (novo) campos[novo.campo].current?.focus();
  }

  return (
    // noValidate: os avisos são os da tela, em português e embaixo do campo.
    <form noValidate onSubmit={aoEnviar} className="flex flex-col gap-2">
      <div className="flex flex-wrap items-end gap-3">
        {(["primeiro", "segundo"] as const).map((campo, posicao) => (
          <div key={campo} className="campo w-32">
            <label htmlFor={ids[campo]} className="campo-rotulo">
              {rotulos[posicao]}
            </label>
            <input
              ref={campos[campo]}
              id={ids[campo]}
              type="number"
              inputMode="numeric"
              min={1}
              className="campo-input"
              value={valores[posicao]}
              onChange={(evento) => mudar[posicao](evento.target.value)}
              aria-invalid={problema?.campo === campo || undefined}
              aria-describedby={problema?.campo === campo ? idDoProblema : undefined}
            />
          </div>
        ))}
        <button type="submit" className="botao botao-secundario" disabled={gravando}>
          {botao}
        </button>
      </div>
      {problema && (
        <p id={idDoProblema} className="campo-erro">
          {problema.texto}
        </p>
      )}
    </form>
  );
}
