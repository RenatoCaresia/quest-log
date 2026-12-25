"use client";

import { useEffect, useId, useMemo, useOptimistic, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { PAGINAS_NO_MAXIMO, paginaValida, totalValido } from "@/domain/progresso/livro";
import { barraDoProgresso, chegouAoFim, progressoNoStatus, type ProgressoDoItem } from "@/domain/progresso/progresso";
import {
  episodiosVistos,
  maisUmEpisodio,
  totalDeEpisodios,
  type Episodio,
  type EpisodiosPorTemporada,
} from "@/domain/progresso/serie";
import {
  maisUmEpisodioDoItem,
  mudarStatusDoItem,
  registrarEpisodioDoItem,
  registrarPaginaDoItem,
  voltarOProgressoDoItem,
  type RespostaDoProgresso,
} from "@/lib/backlog/acoes";
import { gravarNaFicha } from "@/lib/backlog/gravacoes";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import { somarPaginas, textoDaBarra, textoDoAvanco, textoDoEpisodio, textoDoProgresso } from "@/lib/progresso/tela";
import { juntarAsMudancas } from "@/lib/progressao/comemoracao";
import type { MudancaDeXp } from "@/lib/progressao/servidor";
import { liberarOSom } from "@/lib/som/som";
import { vibrar } from "@/lib/vibrar";
import { useXpDaFicha } from "./AvisoDeXp";
import { Comemoracao } from "./Comemoracao";
import { PerguntaDeConcluir, rotuloDeConfirmar } from "./Concluir";
import { EscolherEpisodio } from "./EscolherEpisodio";
import estilos from "./Progresso.module.css";

/** No app, as Server Actions; nos testes, de mentira. */
type Acoes = {
  registrarPagina?: typeof registrarPaginaDoItem;
  registrarEpisodio?: typeof registrarEpisodioDoItem;
  maisUm?: typeof maisUmEpisodioDoItem;
  voltar?: typeof voltarOProgressoDoItem;
  concluir?: typeof mudarStatusDoItem;
};

type Item = Pick<ItemDoBacklog, "id" | "status" | "progresso" | "midia" | "titulo">;

type Props = Acoes & {
  item: Item;
  /** A linha do status, que fica logo abaixo da página do livro, ou acima do progresso da série. */
  status: ReactNode;
};

/**
 * O progresso de um livro ou de uma série, na ficha do item (QL-10, versão B de 08/12/2026):
 * onde a pessoa parou, em destaque, e o próximo avanço a um toque. Muda só com o item em
 * andamento; pausado ou abandonado, só mostra onde parou; em Quero e em Concluído, não aparece.
 * Cada registro pode ser desfeito, e chegar ao fim pergunta antes de concluir. Não dá XP, mas
 * terminar uma temporada pode descobrir uma conquista, e aí a ficha comemora aqui (QL-06).
 */
export function Progresso({ item, status, ...acoes }: Props) {
  const modo = progressoNoStatus(item.status);
  if (item.progresso === null || modo === "escondido") return <>{status}</>;
  return <ProgressoQueAparece item={item} progresso={item.progresso} muda={modo === "muda"} status={status} {...acoes} />;
}

/**
 * Uma gravação: o progresso novo (quando a tela sabe qual é), a Server Action e o aviso. Só a
 * que vem da correção fecha a correção: outra, terminando depois, fecharia a que acabou de abrir.
 */
type Gravacao = { novo: ProgressoDoItem | null; acao: () => Promise<RespostaDoProgresso>; aviso: string; daCorrecao?: boolean };

/** O aviso do último registro. Com o progresso de antes, ele tem o Desfazer. */
type Registro = { aviso: string; antes: ProgressoDoItem | null };

// Na grade, o último episódio já foi salvo quando a pergunta aparece.
type Pergunta = Gravacao | { novo: ProgressoDoItem; acao: null };

type RetornoDoProgresso = "salvando" | "salvo" | null;

function ProgressoQueAparece({
  item,
  progresso,
  muda,
  status,
  registrarPagina = registrarPaginaDoItem,
  registrarEpisodio = registrarEpisodioDoItem,
  maisUm = maisUmEpisodioDoItem,
  voltar = voltarOProgressoDoItem,
  concluir = mudarStatusDoItem,
}: Acoes & { item: Item; progresso: ProgressoDoItem; muda: boolean; status: ReactNode }) {
  // A tela mostra o progresso novo na hora; se o banco recusar, ele volta sozinho.
  const [mostrado, mostrar] = useOptimistic(progresso);
  const [erro, setErro] = useState("");
  const [registro, setRegistro] = useState<Registro | null>(null);
  const [doFim, setDoFim] = useState<Pergunta | null>(null);
  const [corrigindo, setCorrigindo] = useState(false);
  const [gravando, iniciar] = useTransition();
  const corrigir = useRef<HTMLButtonElement>(null);
  const estavaCorrigindo = useRef(false);
  useEffect(() => {
    if (!corrigindo && estavaCorrigindo.current) corrigir.current?.focus();
    estavaCorrigindo.current = corrigindo;
  }, [corrigindo]);
  const { anunciarDestino, daTemporada, mostrarConclusao, mostrarTemporada, pergunta: aberta, perguntar, fecharPergunta } = useXpDaFicha();
  // O botão "Marcar como …" também pergunta, e só uma das duas fica aberta.
  const pergunta = aberta === "fim" ? doFim : null;
  const setPergunta = (nova: Pergunta | null) => {
    setDoFim(nova);
    if (nova) perguntar("fim");
    else fecharPergunta("fim");
  };
  useEffect(() => () => fecharPergunta("fim"), [fecharPergunta]);
  const idDoTitulo = useId();

  // Os campos do livro guardam o que a pessoa digitou. Eles não voltam ao progresso do banco
  // quando ele chega, porque isso apagaria o que ela já começou a digitar; só o Desfazer volta.
  const [pagina, setPagina] = useState(progresso.midia === "livro" ? (progresso.pagina?.toString() ?? "") : "");
  const [total, setTotal] = useState(progresso.midia === "livro" ? (progresso.totalDePaginas?.toString() ?? "") : "");

  const [retorno, setRetorno] = useState<RetornoDoProgresso>(null);

  // Só o botão volta ao normal. O aviso do registro e o Desfazer continuam na ficha.
  useEffect(() => {
    if (retorno !== "salvo" || gravando) return;
    const tempo = window.setTimeout(() => setRetorno(null), 2000);
    return () => window.clearTimeout(tempo);
  }, [retorno, gravando]);

  function editarPagina(valor: string) {
    setRetorno(null);
    setPagina(valor);
  }

  function editarTotal(valor: string) {
    setRetorno(null);
    setTotal(valor);
  }

  /** Grava pela Server Action e guarda o progresso de antes, para o Desfazer. */
  function gravar({ novo, acao, aviso, daCorrecao = false }: Gravacao) {
    const daGrade = daCorrecao && novo?.midia === "serie";
    if (daGrade) setCorrigindo(false);
    const antes = mostrado;
    vibrar(8);
    setRetorno("salvando");
    setErro("");
    setPergunta(null);
    // O navegador só libera o som dentro de um toque; a descoberta, se houver, vem com a resposta.
    if (item.midia === "serie") liberarOSom();
    iniciar(async () => {
      await gravarNaFicha(async () => {
        if (novo) mostrar(novo);
        const resposta = await acao();
        // Se a pessoa já editou os campos, a confirmação não vale para o novo valor.
        setRetorno((atual) => (atual === "salvando" && !resposta.erro ? "salvo" : null));
        if (resposta.erro) {
          setErro(resposta.erro);
          return false;
        }
        setRegistro({ aviso, antes });
        if (daGrade) {
          if (chegouAoFim(novo)) setPergunta({ novo, acao: null });
        } else if (daCorrecao) setCorrigindo(false);
        mostrarTemporada(resposta.xp);
        return true;
      });
    });
  }

  /** A página e o avanço de um episódio perguntam antes de gravar o fim. A grade grava direto. */
  function registrar(gravacao: Gravacao) {
    if (gravacao.novo && chegouAoFim(gravacao.novo)) {
      setErro("");
      setRegistro(null);
      setRetorno(null);
      setPergunta(gravacao);
      return;
    }
    gravar(gravacao);
  }

  /** Grava o fim se ainda faltar e conclui o item com o XP. */
  function concluirNoFim({ novo, acao }: Pergunta) {
    setErro("");
    iniciar(async () => {
      anunciarDestino("concluido");
      await gravarNaFicha(async () => {
        if (acao && novo) mostrar(novo);
        const gravou: RespostaDoProgresso = acao ? await acao() : {};
        if (gravou.erro) {
          setErro(gravou.erro);
          return false;
        }
        const resposta = await concluir(item.id, "concluido");
        setPergunta(null);
        if (resposta.erro) {
          setErro(resposta.erro);
          // O episódio ficou gravado, e o que ele descobriu também.
          mostrarTemporada(gravou.xp);
          return false;
        }
        mostrarConclusao(juntarAsMudancas(gravou.xp, resposta.xp));
        return true;
      });
    });
  }

  function desfazer(antes: ProgressoDoItem) {
    setRetorno(null);
    setPergunta(null);
    setErro("");
    iniciar(async () => {
      await gravarNaFicha(async () => {
        mostrar(antes);
        const resposta = await voltar(item.id, antes);
        if (resposta.erro) {
          setErro(resposta.erro);
          return false;
        }
        setRegistro({ aviso: `Desfeito: ${textoDoProgresso(antes)}.`, antes: null });
        if (antes.midia === "livro") {
          setPagina(antes.pagina?.toString() ?? "");
          setTotal(antes.totalDePaginas?.toString() ?? "");
        }
        return true;
      });
    });
  }

  const barra = barraDoProgresso(mostrado);
  const avisos = (
    <>
      {/* Só em andamento: pausado ou abandonado, o banco não muda o progresso. */}
      {muda && pergunta && (
        <PerguntaDeConcluir
          titulo={tituloDaPergunta(pergunta.novo)}
          sim={rotuloDeConfirmar(item.midia)}
          nao={!pergunta.acao ? "Continuar assistindo" : mostrado.midia === "serie" ? "Só marcar o episódio" : "Só salvar a página"}
          ocupado={gravando}
          aoConfirmar={() => concluirNoFim(pergunta)}
          aoRecusar={() => (pergunta.acao ? gravar(pergunta) : setPergunta(null))}
        >
          {pergunta.acao
            ? `Se terminou, conclua e ganhe o XP. Se não, o progresso fica salvo, e ${item.titulo} continua em andamento.`
            : "Episódio salvo. Você pode concluir a série agora ou continuar assistindo."}
        </PerguntaDeConcluir>
      )}
      {erro && (
        <p role="alert" className="m-0 text-detalhe text-filme">
          {erro}
        </p>
      )}
      <div role="status">
        {registro && (
          <p className="aviso-de-registro">
            <strong>{registro.aviso}</strong>
            {muda && registro.antes && (
              <button type="button" className="botao-texto" disabled={gravando} onClick={() => desfazer(registro.antes!)}>
                Desfazer
              </button>
            )}
          </p>
        )}
      </div>
    </>
  );

  if (mostrado.midia === "livro" && progresso.midia === "livro") {
    const mostrarTotal = progresso.totalDePaginas === null || corrigindo;
    // O total que vale para os atalhos é o do campo, quando ele está aberto e certo.
    const totalDigitado = total.trim() === "" ? null : Number(total);
    const limite = totalDigitado === null || totalValido(totalDigitado, null) ? totalDigitado : progresso.totalDePaginas;
    const digitada = Number(pagina);
    const avanco = paginaValida(digitada, limite) ? digitada - (mostrado.pagina ?? 0) : 0;
    return (
      <>
        <p className="progresso-onde m-0 text-subtitulo font-bold">{textoDoProgresso(mostrado)}</p>
        {status}
        <section aria-labelledby={idDoTitulo} className="progresso">
          <h2 id={idDoTitulo} className="sr-only">
            Progresso
          </h2>
          {barra !== null && <Barra porcento={barra} nome="Páginas lidas" texto={`${textoDaBarra(barra)} lido`} />}
          {muda && (
            <FormularioDeCampos
              campos={[
                {
                  rotulo: "Em que página você está?",
                  valor: pagina,
                  mudar: editarPagina,
                  atalhos: {
                    somar: (soma) => editarPagina(somarPaginas(pagina, soma, mostrado.pagina, limite).toString()),
                    noComeco: digitada <= 1,
                    noFim: digitada >= (limite ?? PAGINAS_NO_MAXIMO),
                    // No primeiro registro não há "a última vez".
                    avanco: mostrado.pagina === null ? 0 : avanco,
                  },
                },
                ...(mostrarTotal ? [{ rotulo: "Total de páginas", valor: total, mudar: editarTotal }] : []),
              ]}
              botao={avanco === 0 ? "Salvar página" : `Salvar página ${digitada.toLocaleString("pt-BR")}`}
              principal
              retorno={retorno}
              gravando={gravando}
              enviar={() => {
                const novaPagina = Number(pagina);
                const novoTotal = total.trim() === "" ? null : Number(total);
                const problema = problemaDaPagina(novaPagina, novoTotal, novoTotal !== progresso.totalDePaginas);
                if (problema) return problema;
                const novo: ProgressoDoItem = { midia: "livro", pagina: novaPagina, totalDePaginas: novoTotal };
                registrar({
                  novo,
                  acao: () => registrarPagina(item.id, novaPagina, novoTotal),
                  aviso: `${textoDoProgresso(novo)} salva.`,
                  daCorrecao: true,
                });
                return null;
              }}
            />
          )}
          {muda && !mostrarTotal && (
            <button type="button" className="botao-texto self-start" onClick={() => setCorrigindo(true)}>
              Corrigir total de páginas
            </button>
          )}
          {avisos}
        </section>
      </>
    );
  }

  if (mostrado.midia !== "serie" || progresso.midia !== "serie") return <>{status}</>;
  // Sem os episódios do TMDB, a tela só sabe o próximo quando ainda não há nenhum: o servidor busca.
  const conhece = mostrado.episodios.length > 0 || mostrado.onde === null;
  const proximo = conhece ? maisUmEpisodio(mostrado.onde, mostrado.episodios) : undefined;
  return (
    <>
      {status}
      <section aria-labelledby={idDoTitulo} className="progresso">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div className="flex flex-col gap-1">
            <h2 id={idDoTitulo} className="campo-rotulo m-0">
              Último visto
            </h2>
            <p className="progresso-onde m-0 text-titulo-celular leading-none font-bold md:text-titulo">
              {mostrado.onde ? textoDoEpisodio(mostrado.onde) : "Nenhum episódio marcado"}
            </p>
          </div>
          {proximo !== undefined && (
            <p className="m-0 text-corpo">{proximo ? `Próximo: ${textoDoEpisodio(proximo)}` : "Você viu o último episódio"}</p>
          )}
        </div>
        {barra !== null && (
          <Barra
            porcento={barra}
            nome="Episódios vistos"
            texto={`${episodiosVistos(mostrado.onde, mostrado.episodios)} de ${totalDeEpisodios(mostrado.episodios)} episódios · ${textoDaBarra(barra)}`}
          />
        )}
        {muda && (proximo !== null || retorno) && (
          <BotaoDeProgresso
            gravando={gravando}
            retorno={retorno}
            aoMarcar={() =>
              registrar({
                novo: proximo ? { ...mostrado, onde: proximo } : null,
                acao: () => maisUm(item.id),
                aviso: proximo ? `${textoDoEpisodio(proximo)} marcado como visto.` : "Episódio marcado como visto.",
              })
            }
          >
            {proximo ? `Marcar ${textoDoEpisodio(proximo)} como visto` : "Marcar o próximo episódio como visto"}
          </BotaoDeProgresso>
        )}
        {muda && !corrigindo && (
          <button
            ref={corrigir}
            type="button"
            className="botao botao-secundario self-start"
            onClick={() => {
              setPergunta(null);
              setCorrigindo(true);
            }}
          >
            Corrigir episódio
          </button>
        )}
        {muda && corrigindo && (
          <FormularioDoEpisodio
            onde={mostrado.onde}
            episodios={progresso.episodios}
            gravando={gravando}
            cancelar={() => setCorrigindo(false)}
            salvar={(onde) =>
              gravar({
                novo: progresso.episodios.length > 0 ? { ...progresso, onde } : null,
                acao: () => registrarEpisodio(item.id, onde.temporada, onde.episodio),
                aviso: `Corrigido: último visto ${textoDoEpisodio(onde)}.`,
                daCorrecao: true,
              })
            }
          />
        )}
        {avisos}
      </section>
      {daTemporada && <ComemoracaoDaTemporada key={daTemporada.depois} xp={daTemporada} />}
    </>
  );
}

/** A descoberta de uma temporada terminada: a série continua em andamento, e o XP é só o da conquista. */
function ComemoracaoDaTemporada({ xp }: { xp: MudancaDeXp }) {
  const conclusao = useMemo(() => ({ xp, nota: null }), [xp]);
  return <Comemoracao midia="serie" titulo="Temporada terminada" conclusao={conclusao} />;
}

/** A pergunta do fim: "T2 E8 é o último episódio. Terminou?" ou "Página 352 é a última. Terminou?" */
function tituloDaPergunta(novo: ProgressoDoItem | null): string {
  if (novo?.midia === "serie" && novo.onde) return `${textoDoEpisodio(novo.onde)} é o último episódio. Terminou?`;
  if (novo?.midia === "livro" && novo.pagina !== null) return `Página ${novo.pagina.toLocaleString("pt-BR")} é a última. Terminou?`;
  return "Terminou?";
}

/** A barra, com o número ao lado. O leitor de tela lê o número na própria barra. */
function Barra({ porcento, nome, texto }: { porcento: number; nome: string; texto: string }) {
  return (
    <div className="flex flex-col gap-2">
      <div role="progressbar" aria-label={nome} aria-valuemin={0} aria-valuemax={100} aria-valuenow={porcento} className="progresso-barra">
        <div className="progresso-barra-cheia" style={{ width: `${porcento}%` }} />
      </div>
      <span aria-hidden="true" className="text-detalhe text-texto-2">
        {texto}
      </span>
    </div>
  );
}

/** A tecla envia o formulário do livro ou marca o próximo episódio da série. */
function BotaoDeProgresso({
  gravando,
  retorno,
  aoMarcar,
  children,
}: {
  gravando: boolean;
  retorno: RetornoDoProgresso;
  aoMarcar?: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type={aoMarcar ? "button" : "submit"}
      className={`botao botao-principal w-full ${retorno ? estilos[retorno] : ""}`}
      disabled={gravando || retorno === "salvo"}
      aria-busy={retorno === "salvando" || undefined}
      onClick={aoMarcar}
    >
      {retorno ? (
        <span key={retorno} className="inline-flex items-center gap-2">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 100 100">
            <path
              className="origin-center motion-safe:animate-[capa-pulinho_0.3s_ease-out]"
              d="M50 0Q56.5 43.5 100 50Q56.5 56.5 50 100Q43.5 56.5 0 50Q43.5 43.5 50 0Z"
            />
          </svg>
          <span className="chegou">{retorno === "salvando" ? "Salvando…" : "Salvo"}</span>
        </span>
      ) : (
        children
      )}
    </button>
  );
}

type Problema = { campo: number; texto: string };

/** O que está errado na página e no total, no campo que a pessoa mudou (0 é a página, 1 o total). */
function problemaDaPagina(pagina: number, total: number | null, mudouOTotal: boolean): Problema | null {
  const maximo = PAGINAS_NO_MAXIMO.toLocaleString("pt-BR");
  if (total !== null && !totalValido(total, null)) return { campo: 1, texto: `O total vai de 1 a ${maximo} páginas.` };
  if (!paginaValida(pagina, null)) return { campo: 0, texto: `A página vai de 1 a ${maximo}.` };
  if (total !== null && pagina > total) {
    // Quem mexeu no total recebe o aviso no total; quem mexeu só na página, na página.
    return mudouOTotal
      ? { campo: 1, texto: "O total não pode ser menor que a página em que você está." }
      : { campo: 0, texto: `A página vai de 1 a ${total.toLocaleString("pt-BR")}.` };
  }
  return null;
}

/**
 * Corrigir o episódio, para trás ou para a frente, a partir do último visto: numa grade, com os
 * episódios do TMDB. Sem eles não há o que mostrar: a pessoa digita, e quem confere é o servidor.
 */
function FormularioDoEpisodio({
  onde,
  episodios,
  gravando,
  cancelar,
  salvar,
}: {
  onde: Episodio | null;
  episodios: EpisodiosPorTemporada;
  gravando: boolean;
  cancelar: () => void;
  salvar: (onde: Episodio) => void;
}) {
  const [temporada, setTemporada] = useState(onde?.temporada.toString() ?? "");
  const [episodio, setEpisodio] = useState(onde?.episodio.toString() ?? "");
  const pergunta = useRef<HTMLParagraphElement>(null);

  // O botão que abriu saiu da tela: o foco vem para a pergunta.
  useEffect(() => pergunta.current?.focus({ preventScroll: true }), []);

  const botaoDeCancelar = (
    <button type="button" className="botao-texto self-start" onClick={cancelar}>
      Cancelar
    </button>
  );

  return (
    <div
      className="flex flex-col gap-3"
      onKeyDown={(evento) => {
        if (evento.key === "Escape") cancelar();
      }}
    >
      <p ref={pergunta} tabIndex={-1} className="m-0 text-item font-bold outline-none">
        Qual foi o último episódio que você viu?
      </p>
      {episodios.length > 0 ? (
        <div className="flex flex-col gap-4">
          <EscolherEpisodio episodios={episodios} escolha={onde} gravando={gravando} aoEscolher={salvar} />
          {botaoDeCancelar}
        </div>
      ) : (
        <FormularioDeCampos
          campos={[
            { rotulo: "Temporada", valor: temporada, mudar: setTemporada },
            { rotulo: "Episódio", valor: episodio, mudar: setEpisodio },
          ]}
          botao="Salvar correção"
          gravando={gravando}
          depois={botaoDeCancelar}
          enviar={() => {
            salvar({ temporada: Number(temporada), episodio: Number(episodio) });
            return null;
          }}
        />
      )}
    </div>
  );
}

type Campo = { rotulo: string; valor: string; mudar: (valor: string) => void; atalhos?: Atalhos };

/** Os atalhos da página do livro: só mudam o campo, e quem grava é o botão (decidido em 15/12/2026). */
type Atalhos = {
  somar: (paginas: number) => void;
  noComeco: boolean;
  noFim: boolean;
  /** Quantas páginas o campo anda desde a salva; 0 quando não anda. */
  avanco: number;
};

const ATALHOS = [5, 10, 20, 50];

/**
 * Números lado a lado e um botão. A tela confere antes de enviar e põe o aviso embaixo do
 * campo errado, que recebe o foco; o banco confere de novo.
 */
function FormularioDeCampos({
  campos,
  botao,
  principal = false,
  retorno = null,
  gravando,
  depois,
  enviar,
}: {
  campos: Campo[];
  botao: string;
  principal?: boolean;
  retorno?: RetornoDoProgresso;
  gravando: boolean;
  depois?: ReactNode;
  enviar: () => Problema | null;
}) {
  const [problema, setProblema] = useState<Problema | null>(null);
  const entradas = useRef<(HTMLInputElement | null)[]>([]);
  const prefixo = useId();
  const idDoProblema = useId();

  function aoEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (gravando || retorno === "salvo") return;
    const novo = enviar();
    setProblema(novo);
    if (novo) entradas.current[novo.campo]?.focus();
  }

  const avisoDoProblema = problema && (
    <p id={idDoProblema} className="campo-erro">
      {problema.texto}
    </p>
  );

  return (
    // noValidate: os avisos são os da tela, em português e embaixo do campo.
    <form noValidate onSubmit={aoEnviar} className="flex flex-col gap-2">
      <div className="flex flex-wrap items-end gap-3">
        {campos.map((campo, posicao) => (
          // O campo com os atalhos ocupa a linha toda; os outros encolhem até caber na caixa.
          <div key={campo.rotulo} className={campo.atalhos ? "campo w-full min-w-0" : "campo w-40 max-w-full min-w-0"}>
            <label htmlFor={`${prefixo}-${posicao}`} className="campo-rotulo">
              {campo.rotulo}
            </label>
            <div className={campo.atalhos && "passos-da-pagina"}>
              {campo.atalhos && (
                <button type="button" className="atalho-da-pagina" aria-label="Voltar 1 página" disabled={campo.atalhos.noComeco} onClick={() => campo.atalhos?.somar(-1)}>
                  −
                </button>
              )}
              <input
                ref={(entrada) => {
                  entradas.current[posicao] = entrada;
                }}
                id={`${prefixo}-${posicao}`}
                type="number"
                inputMode="numeric"
                min={1}
                className="campo-input w-full min-w-0"
                value={campo.valor}
                onChange={(evento) => campo.mudar(evento.target.value)}
                // Com os atalhos, tocar no número seleciona tudo, para digitar por cima.
                onFocus={campo.atalhos && ((evento) => evento.target.select())}
                aria-invalid={problema?.campo === posicao || undefined}
                aria-describedby={problema?.campo === posicao ? idDoProblema : undefined}
              />
              {campo.atalhos && (
                <button type="button" className="atalho-da-pagina" aria-label="Avançar 1 página" disabled={campo.atalhos.noFim} onClick={() => campo.atalhos?.somar(1)}>
                  +
                </button>
              )}
            </div>
            {campo.atalhos && (
              <>
                {problema?.campo === posicao && avisoDoProblema}
                <div className="atalhos-da-pagina">
                  {ATALHOS.map((paginas) => (
                    <button
                      key={paginas}
                      type="button"
                      className="atalho-da-pagina"
                      aria-label={`+${paginas} páginas`}
                      disabled={campo.atalhos?.noFim}
                      onClick={() => campo.atalhos?.somar(paginas)}
                    >
                      +{paginas}
                    </button>
                  ))}
                </div>
                <p role="status" className="m-0 min-h-5 text-center text-detalhe text-texto-2">
                  {campo.atalhos.avanco === 0 ? "" : textoDoAvanco(campo.atalhos.avanco)}
                </p>
              </>
            )}
          </div>
        ))}
        {principal ? (
          <BotaoDeProgresso gravando={gravando} retorno={retorno}>
            {botao}
          </BotaoDeProgresso>
        ) : (
          <button type="submit" className="botao botao-secundario" disabled={gravando}>
            {botao}
          </button>
        )}
        {depois}
      </div>
      {problema && !campos[problema.campo].atalhos && avisoDoProblema}
    </form>
  );
}
