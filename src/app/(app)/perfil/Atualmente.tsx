"use client";

import Link from "next/link";
import { useEffect, useId, useOptimistic, useRef, useState, useTransition } from "react";
import { Icone } from "@/components/Icone";
import { IconeDaMidia } from "@/components/IconeDaMidia";
import { naOrdemDeAntes } from "@/domain/backlog/retomada";
import { nomeDoStatus } from "@/domain/backlog/status";
import { PAGINAS_NO_MAXIMO } from "@/domain/progresso/livro";
import { escolhaDaPagina, passoDaObra } from "@/domain/progresso/passo";
import type { ProgressoDoItem } from "@/domain/progresso/progresso";
import { maisUmEpisodioDoItem, registrarPaginaDoItem, voltarOProgressoDoItem, type RespostaDoProgresso } from "@/lib/backlog/acoes";
import { esperarGravarAntesDeIr, gravarNaFicha } from "@/lib/backlog/gravacoes";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import { cardDoInicio, linhaQueSeVe } from "@/lib/inicio/tela";
import type { MudancaDeXp } from "@/lib/progressao/servidor";
import { somarPaginas, textoDoEpisodio } from "@/lib/progresso/tela";
import { liberarOSom } from "@/lib/som/som";
import { vibrar } from "@/lib/vibrar";
import { ComemorarNaBusca } from "../busca/ComemorarNaBusca";
import { INFO_DAS_MIDIAS } from "../busca/midias";
import { CapaDoFavorito, daMidia } from "./CapaDoFavorito";
import estilos from "./Atualmente.module.css";
import { ERRO_DO_PROGRESSO } from "./mensagens";

/** Uma obra em andamento, com o dia em que começou ("3 de dezembro"), já no fuso da conta. */
export type ObraEmAndamento = Pick<ItemDoBacklog, "id" | "midia" | "titulo" | "capa" | "progresso"> & { desde: string };

/** No app, as Server Actions; nos testes, de mentira. */
type Acoes = {
  maisUm?: typeof maisUmEpisodioDoItem;
  registrarPagina?: typeof registrarPaginaDoItem;
  voltar?: typeof voltarOProgressoDoItem;
};

const fichaDe = (id: string) => `/backlog/${encodeURIComponent(id)}?de=perfil`;

/**
 * "Atualmente" (QL-13): até quatro obras em andamento, da que avançou por último, com o próximo passo ali
 * mesmo. Terminar continua na ficha, onde moram a pergunta e a comemoração. Um episódio que descobre uma
 * conquista abre a cena por cima do Perfil, como na Busca. Critérios em docs/features/ql-13-perfil.feature.
 */
export function Atualmente({ obras, ...acoes }: Acoes & { obras: readonly ObraEmAndamento[] }) {
  // A ordem de quando a pessoa começou a mexer; null é a do banco, que vale de novo na próxima visita.
  const [ordem, setOrdem] = useState<string[] | null>(null);
  const [descoberta, setDescoberta] = useState<{ obra: ObraEmAndamento; xp: MudancaDeXp } | null>(null);
  // O Next guarda a tela escondida quando a pessoa sai: a limpeza roda nessa hora.
  useEffect(() => () => setOrdem(null), []);
  const naTela = naOrdemDeAntes(obras, ordem);

  return (
    <section aria-labelledby="atualmente" className="flex flex-col gap-4">
      <div className={estilos.cabecalho}>
        <h2 id="atualmente" className="m-0 text-rotulo font-bold tracking-[3px] text-texto-2 uppercase">
          Atualmente
        </h2>
        {obras.length > 0 && (
          <Link href="/backlog?status=em_andamento" className={estilos.verTudo} onClick={esperarGravarAntesDeIr}>
            Ver no Backlog
            <Icone nome="avancar" tamanho={14} />
          </Link>
        )}
      </div>
      {obras.length === 0 ? (
        <div className={estilos.convite}>
          <p className="m-0">Nada em andamento por enquanto. Comece uma obra, e o próximo passo dela fica aqui.</p>
          <Link href="/busca" className="botao botao-principal no-underline">
            Buscar uma obra
          </Link>
        </div>
      ) : (
        <ul className={estilos.lista}>
          {naTela.map((obra) => (
            <li key={obra.id}>
              <ObraDeAgora
                obra={obra}
                aoMexer={() => setOrdem(naTela.map(({ id }) => id))}
                aoDescobrir={(xp) => setDescoberta({ obra, xp })}
                {...acoes}
              />
            </li>
          ))}
        </ul>
      )}
      {descoberta && (
        <ComemorarNaBusca
          comemoracao={{ resultado: descoberta.obra, status: "em_andamento", xp: descoberta.xp }}
          momento="Temporada terminada"
          ficha={fichaDe(descoberta.obra.id)}
          aoAbrirFicha={() => {}}
          aoFechar={() => setDescoberta(null)}
          voltar="Voltar ao Perfil"
        />
      )}
    </section>
  );
}

type Gravacao = { novo: ProgressoDoItem; acao: () => Promise<RespostaDoProgresso>; pronto: "Salvo" | "Desfeito" };

function ObraDeAgora({
  obra,
  aoMexer,
  aoDescobrir,
  maisUm = maisUmEpisodioDoItem,
  registrarPagina = registrarPaginaDoItem,
  voltar = voltarOProgressoDoItem,
}: Acoes & { obra: ObraEmAndamento; aoMexer: () => void; aoDescobrir: (xp: MudancaDeXp) => void }) {
  // A tela mostra o progresso novo na hora; se o banco recusar, ele volta sozinho.
  const [progresso, mostrar] = useOptimistic(obra.progresso);
  const [retorno, setRetorno] = useState<Gravacao["pronto"] | null>(null);
  const [antes, setAntes] = useState<ProgressoDoItem | null>(null);
  const [erro, setErro] = useState("");
  // O que a pessoa digitou e ainda não salvou; null é a página salva.
  const [digitada, setDigitada] = useState<string | null>(null);
  const [gravando, iniciar] = useTransition();
  const lugarDoPasso = useRef<HTMLDivElement>(null);
  const focoNoPasso = useRef(false);
  const naTela = useRef(false);
  const idDoLimite = useId();

  // Ao sair do Perfil, o Desfazer e o que não foi salvo ficam para trás: na volta, a obra pode já estar em outro ponto.
  useEffect(() => {
    naTela.current = true;
    return () => {
      naTela.current = false;
      setRetorno(null);
      setAntes(null);
      setErro("");
      setDigitada(null);
    };
  }, []);

  const card = cardDoInicio({ midia: obra.midia, status: "em_andamento", progresso });
  const passo = passoDaObra(progresso);

  // Marcar pode trocar o botão pelo "Terminar na ficha", e o Desfazer some: o foco fica no passo da obra.
  useEffect(() => {
    if (focoNoPasso.current && document.activeElement === document.body) {
      lugarDoPasso.current?.querySelector<HTMLElement>("a, button")?.focus();
    }
  }, [passo.tipo, antes]);

  function gravar({ novo, acao, pronto }: Gravacao) {
    if (gravando || !progresso) return;
    const deAntes = progresso;
    focoNoPasso.current = true;
    aoMexer();
    vibrar(8);
    // O navegador só libera o som dentro de um toque; a descoberta, se houver, vem com a resposta.
    if (obra.midia === "serie") liberarOSom();
    setErro("");
    setRetorno(null);
    setAntes(null);
    iniciar(async () => {
      mostrar(novo);
      await gravarNaFicha(async () => {
        const resposta = await acao().catch((): RespostaDoProgresso => ({ erro: ERRO_DO_PROGRESSO }));
        if (naTela.current) {
          if (resposta.erro) setErro(resposta.erro);
          else {
            setRetorno(pronto);
            setAntes(pronto === "Salvo" ? deAntes : null);
            // Se a pessoa já digitou outra página, ela continua no campo.
            const salva = novo.midia === "livro" ? String(novo.pagina ?? "") : null;
            setDigitada((agora) => (pronto === "Desfeito" || agora === salva ? null : agora));
          }
        }
        if (resposta.xp && resposta.xp.depois > resposta.xp.antes) aoDescobrir(resposta.xp);
        return !resposta.erro;
      });
    });
  }

  const linkDaFicha = (texto: string) => (
    <Link href={fichaDe(obra.id)} className={estilos.passo} aria-label={`${texto} de ${obra.titulo}`} onClick={esperarGravarAntesDeIr}>
      {texto}
      <Icone nome="avancar" tamanho={16} />
    </Link>
  );

  return (
    <article className={estilos.obra} style={daMidia(obra)}>
      <Link href={fichaDe(obra.id)} className={estilos.capa} onClick={esperarGravarAntesDeIr}>
        <CapaDoFavorito obra={obra} />
        <span className="sr-only">Abrir a ficha de {obra.titulo}</span>
      </Link>
      <div className={estilos.textos}>
        <div className={estilos.topo}>
          <p className={estilos.midia}>
            <IconeDaMidia midia={obra.midia} tamanho={16} /> {INFO_DAS_MIDIAS[obra.midia].nome}
          </p>
          <p role="status" className={estilos.retorno}>
            {gravando ? "Salvando…" : retorno}
          </p>
          {!gravando && antes && (
            <button
              type="button"
              className={estilos.desfazer}
              aria-label={`Desfazer em ${obra.titulo}`}
              onClick={() => gravar({ novo: antes, acao: () => voltar(obra.id, antes), pronto: "Desfeito" })}
            >
              Desfazer
            </button>
          )}
        </div>
        <h3 className={estilos.titulo}>{obra.titulo}</h3>
        <p className={estilos.onde}>
          {progresso ? linhaQueSeVe(card.destaque) : `${nomeDoStatus("em_andamento", obra.midia)} desde ${obra.desde}`}
        </p>
        {card.barra !== null && (
          <span
            className={estilos.barra}
            role="progressbar"
            aria-label={`Progresso de ${obra.titulo}`}
            aria-valuenow={card.barra}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <span style={{ width: `${card.barra}%` }} />
          </span>
        )}
      </div>
      <div ref={lugarDoPasso} className={estilos.lugarDoPasso} data-largo={passo.tipo === "pagina" || undefined}>
        {passo.tipo === "episodio" && progresso?.midia === "serie" && (
          <button
            type="button"
            className={estilos.passo}
            aria-label={`Marcar ${textoDoEpisodio(passo.proximo)} de ${obra.titulo} como visto`}
            aria-disabled={gravando || undefined}
            onClick={() => gravar({ novo: { ...progresso, onde: passo.proximo }, acao: () => maisUm(obra.id), pronto: "Salvo" })}
          >
            <Icone nome="certo" tamanho={16} />
            Marcar {textoDoEpisodio(passo.proximo)}
          </button>
        )}
        {passo.tipo === "terminar" && linkDaFicha("Terminar na ficha")}
        {passo.tipo === "ficha" && linkDaFicha("Abrir a ficha")}
        {progresso?.midia === "livro" && campoDaPagina(progresso)}
        {erro && (
          <p role="alert" className={estilos.erro}>
            {erro}
          </p>
        )}
      </div>
    </article>
  );

  function campoDaPagina(livro: Extract<ProgressoDoItem, { midia: "livro" }>) {
    const { pagina, totalDePaginas } = livro;
    const valor = digitada ?? String(pagina ?? "");
    const escolha = escolhaDaPagina(valor, livro);
    const somar = (quantas: number) => setDigitada(String(somarPaginas(valor, quantas, pagina, totalDePaginas)));
    const naoSalva = escolha !== "salvar" || gravando;
    return (
      <form
        className={estilos.pagina}
        onSubmit={(evento) => {
          evento.preventDefault();
          if (naoSalva) return;
          const nova = Number(valor);
          gravar({ novo: { ...livro, pagina: nova }, acao: () => registrarPagina(obra.id, nova, totalDePaginas), pronto: "Salvo" });
        }}
      >
        <span className={estilos.passador}>
          <button type="button" aria-label="Uma página antes" onClick={() => somar(-1)}>
            −
          </button>
          <input
            inputMode="numeric"
            autoComplete="off"
            aria-label={`Página de ${obra.titulo}`}
            aria-invalid={escolha === "nao-existe" || undefined}
            aria-describedby={escolha === "nao-existe" ? idDoLimite : undefined}
            value={valor}
            onFocus={(evento) => evento.target.select()}
            onChange={(evento) => setDigitada(evento.target.value.replace(/\D/g, "").slice(0, 5))}
          />
          <button type="button" aria-label="Uma página depois" onClick={() => somar(1)}>
            +
          </button>
          <button type="button" aria-label="Dez páginas depois" onClick={() => somar(10)}>
            +10
          </button>
        </span>
        {escolha === "terminar" ? (
          linkDaFicha("Terminar na ficha")
        ) : (
          <button type="submit" className={estilos.passo} aria-label={`Salvar a página de ${obra.titulo}`} aria-disabled={naoSalva || undefined}>
            Salvar
          </button>
        )}
        {escolha === "nao-existe" && (
          <p id={idDoLimite} className={estilos.erro}>
            Escolha de 1 a {(totalDePaginas ?? PAGINAS_NO_MAXIMO).toLocaleString("pt-BR")}.
          </p>
        )}
      </form>
    );
  }
}
