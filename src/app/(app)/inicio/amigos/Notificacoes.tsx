"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Bloco, Esqueleto } from "@/components/Esqueleto";
import { Icone } from "@/components/Icone";
import { Janela } from "../../quests/Janela";
import { agirNoSino, lerCentral, lerConversa } from "./acoes";
import { ConversaDaAtividade, type Rascunho } from "./ConversaDaAtividade";
import { Detalhe, ListaDeAvisos, Preferencias, type Filtro } from "./ListaDeAvisos";
import type { Aviso, Central, Conversa, Pedido } from "./central";
import type { Comunidade } from "./tipos";
import c from "./Notificacoes.module.css";

export const AbrirConversa = createContext<((id: string) => void) | null>(null);

type Tela = { tipo: "lista" | "preferencias" } | { tipo: "detalhe"; chave: string }
  | { tipo: "conversa"; id: string; curtidas: boolean; feed: boolean };

type Props = {
  inicial?: Central | null;
  comunidade: Comunidade | null;
  recarregar: () => Promise<boolean>;
  children: ReactNode;
};

// O início individual e ambientes sem a migration mantêm o fluxo original.
export function Notificacoes({ inicial, ...props }: Props) {
  return inicial ? <Sino inicial={inicial} {...props} /> : props.children;
}

function Sino({ inicial, comunidade, recarregar, children }: Props & { inicial: Central }) {
  const router = useRouter();
  const [dados, atualizar] = useState(inicial);
  const [tela, navegar] = useState<Tela | null>(null);
  const [filtro, filtrar] = useState<Filtro>("Todas");
  const [conversa, mostrar] = useState<Conversa | false | null>(null);
  const [rascunhos, guardar] = useState<Record<string, Rascunho>>({});
  const [erro, falha] = useState("");
  const [ocupado, aguardar] = useState(false);
  const sequencia = useRef(0);
  const gravando = useRef(false);
  const janela = useRef<HTMLDialogElement>(null);
  const topo = useRef(0);
  const id = tela?.tipo === "conversa" ? tela.id : undefined;
  const atividadeAtual = useRef(id);
  const ultimoFeed = useRef(comunidade);
  const detalhe = tela?.tipo === "detalhe" ? dados.avisos.find((n) => n.id === tela.chave) : undefined;
  const lista = tela?.tipo === "lista";
  const pendentes = dados.avisos.filter((n) => !n.lida).length;
  const fechar = () => { navegar(null); falha(""); };
  const voltar = () => {
    if (lista || (tela?.tipo === "conversa" && tela.feed)) fechar();
    else { navegar({ tipo: "lista" }); falha(""); }
  };

  // Uma resposta lenta nunca substitui a conversa que a pessoa acabou de abrir.
  const carregar = useCallback(async () => {
    const vez = ++sequencia.current;
    const alvo = atividadeAtual.current;
    try {
      const [central, atividade] = await Promise.all([lerCentral(), alvo ? lerConversa(alvo) : null]);
      if (sequencia.current !== vez) return;
      if (central) atualizar(central);
      if (alvo) mostrar(atividade);
      if (!central || (alvo && atividade === null)) throw new Error();
      if (atividade && central.avisos.some((a) => !a.lida && a.evento?.id === alvo)) {
        const ok = await agirNoSino({ tipo: "ler_avisos", evento: alvo, ate: central.agora });
        if (vez !== sequencia.current) return;
        if (!ok) throw new Error();
        atualizar({ ...central, avisos: central.avisos.map((a) => a.evento?.id === alvo ? { ...a, lida: true } : a) });
      }
    } catch {
      if (vez === sequencia.current) falha("Não foi possível atualizar agora.");
    }
  }, []);

  useLayoutEffect(() => {
    atividadeAtual.current = id;
    ++sequencia.current;
  }, [id]);

  useEffect(() => {
    function conferir() {
      if (!document.hidden && !gravando.current) void carregar();
    }
    const timer = setInterval(conferir, 45_000);
    const mudou = ultimoFeed.current !== comunidade;
    ultimoFeed.current = comunidade;
    const abertura = tela || mudou ? setTimeout(conferir, 0) : undefined;
    window.addEventListener("focus", conferir);
    document.addEventListener("visibilitychange", conferir);
    return () => {
      clearTimeout(abertura);
      clearInterval(timer);
      window.removeEventListener("focus", conferir);
      document.removeEventListener("visibilitychange", conferir);
    };
  }, [carregar, comunidade, tela]);

  async function gravar(pedido: Pedido) {
    if (gravando.current) return false;
    gravando.current = true;
    ++sequencia.current;
    aguardar(true);
    falha("");
    try {
      if (!(await agirNoSino(pedido))) throw new Error();
      const amizade = pedido.tipo === "aceitar" || pedido.tipo === "recusar";
      await carregar();
      if (amizade) navegar((atual) => atual?.tipo === "detalhe" ? { tipo: "lista" } : atual);
      if (amizade || pedido.tipo === "responder" || pedido.tipo === "excluir") void recarregar();
      return true;
    } catch {
      falha("Não foi possível salvar. Tente de novo.");
      return false;
    } finally {
      gravando.current = false;
      aguardar(false);
    }
  }

  function conversar(alvo: string, curtidas = false, feed = false) {
    falha("");
    mostrar(null);
    navegar({ tipo: "conversa", id: alvo, curtidas, feed });
  }
  function abrir(aviso: Aviso) {
    if (aviso.grupo) {
      const destino = "/quests/conjunto?grupo=" + encodeURIComponent(aviso.grupo);
      if (aviso.lida) router.push(destino);
      else void gravar({ tipo: "ler_avisos", chave: aviso.id, ate: dados.agora }).then(() => router.push(destino));
      return;
    }
    if (aviso.evento) return conversar(aviso.evento.id, aviso.tipo === "curtidas");
    navegar({ tipo: "detalhe", chave: aviso.id });
    if (!aviso.lida) void gravar({ tipo: "ler_avisos", chave: aviso.id, ate: dados.agora });
  }

  // No celular o teclado pode reduzir só a área visível, sem alterar a página.
  useLayoutEffect(() => {
    const el = janela.current;
    if (!el) return;
    const area = window.visualViewport;
    function ajustar() {
      el?.style.setProperty("--vh", (area?.height || innerHeight) + "px");
      el?.style.setProperty("--vy", (area?.offsetTop || 0) + "px");
    }
    ajustar();
    area?.addEventListener("resize", ajustar);
    area?.addEventListener("scroll", ajustar);
    const itens = el.querySelector<HTMLElement>("[data-lista]");
    if (itens) itens.scrollTop = topo.current;
    return () => {
      if (itens) topo.current = itens.scrollTop;
      area?.removeEventListener("resize", ajustar);
      area?.removeEventListener("scroll", ajustar);
    };
  }, [tela]);

  const titulo = lista ? "Notificações" : tela?.tipo === "preferencias" ? "Preferências"
    : tela?.tipo === "detalhe" ? (detalhe?.indicacao ? "Indicação" : "Amizade") : "Conversa";
  const acoes = { dados, gravar, ocupado };
  return <AbrirConversa.Provider value={(alvo) => conversar(alvo, false, true)}>
    <button className={c.sino + " " + c.icbtn} title="Notificações" aria-haspopup="dialog"
      aria-label={"Notificações" + (pendentes ? ", " + pendentes + (pendentes === 1 ? " não lida" : " não lidas") : "")}
      onClick={() => { topo.current = 0; filtrar("Todas"); navegar({ tipo: "lista" }); }}>
      <Icone nome="sino" tamanho={21} />{pendentes > 0 && <i className={c.led} />}
    </button>
    {children}
    {tela && <Janela key={tela.tipo} ref={janela} titulo={titulo} aoFechar={voltar} comecarPeloTitulo
      className={[c.central, lista ? c.raizN : c.filhaN, tela.tipo === "detalhe" ? c.curtaN : ""].join(" ")}
      topo={<>
        {!lista && <button aria-label="Voltar" className={c.icbtn + " " + c.antes} onClick={voltar}>
          <Icone nome="avancar" tamanho={18} className="rotate-180" />
        </button>}
        <div className={c.direitaN}>
          {lista && <button className={c.icbtn} aria-label="Preferências de notificações" title="Preferências"
            onClick={() => navegar({ tipo: "preferencias" })}><Icone nome="ajustes" tamanho={18} /></button>}
          <button className={c.icbtn} aria-label="Fechar" onClick={fechar}><Icone nome="fechar" tamanho={18} /></button>
        </div>
      </>}>
      {erro && <div role="alert" className={c.erro}>{erro}
        <button className={c.linkN} onClick={() => { falha(""); void carregar(); }}>Atualizar</button>
      </div>}
      {lista && <ListaDeAvisos {...acoes} filtro={filtro} trocar={filtrar} abrir={abrir} conversar={conversar} />}
      {tela.tipo === "preferencias" && <Preferencias {...acoes} />}
      {tela.tipo === "detalhe" && (detalhe ? <Detalhe {...acoes} aviso={detalhe} /> : <p className={c.nada}>Aviso indisponível.</p>)}
      {tela.tipo === "conversa" && (conversa && conversa.id === tela.id ?
        <ConversaDaAtividade conversa={conversa} agora={dados.agora} curtidas={tela.curtidas}
          silenciada={dados.silencios.some((e) => e.id === tela.id)} ocupado={ocupado} gravar={gravar}
          rascunho={rascunhos[tela.id] ?? { texto: "", spoiler: false }}
          alterar={(r) => guardar((antes) => ({ ...antes, [tela.id]: r }))} />
        : conversa === false ? <p className={c.nada} role="status">Esta conversa não está disponível.</p>
        : !erro && <Esqueleto className="grid gap-4 px-4"><Bloco altura={64} /><Bloco altura={44} /><Bloco largura="70%" /></Esqueleto>)}
    </Janela>}
  </AbrirConversa.Provider>;
}
