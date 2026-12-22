"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Icone } from "@/components/Icone";
import { EstrelaDaConquista } from "@/components/EstrelaDaConquista";
import { Janela } from "../Janela";
import { Criar } from "./Criar";
import { Conversa } from "./Conversa";
import { Avatar, Barra, cor, Objetivo, Participantes, Quando } from "./Partes";
import { nome, type Alterar, type Buscar, type Grupo, type Obra, type Painel, type Pedido } from "./tipos";
import n from "../../inicio/amigos/Notificacoes.module.css";
import c from "./Conjunto.module.css";

type Props = {
  inicial: Painel; grupo?: string; obra?: Obra; buscar: Buscar;
  executar: (pedido?: Pedido) => Promise<Painel | null>;
  ensaio?: (q: Grupo, mostrar: (painel: Painel) => void) => ReactNode;
};
type Tela = "criar" | "detalhe" | "conversa" | "sair" | "festa" | "convites" | null;
const emCurso = (q: Grupo) => q.estado === "ativa" || q.estado === "espera";
const xp = (q: Grupo) => "+" + q.xp.toLocaleString("pt-BR") + " XP";

export function Conjunto({ inicial, grupo, obra, executar, buscar, ensaio }: Props) {
  const [dados, mostrar] = useState(inicial);
  const [id, escolher] = useState(grupo);
  const [tela, abrir] = useState<Tela>(obra ? "criar" : grupo && inicial.quests.some((q) => q.id === grupo) ? "detalhe" : null);
  const [erro, avisar] = useState("");
  const [ocupado, esperar] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const sequencia = useRef(0);
  const q = dados.quests.find((item) => id === item.id);
  const minhas = dados.quests.filter((x) => !x.convite);
  const ativas = minhas.filter(emCurso).sort((a,b) => (a.prazo ?? "9999").localeCompare(b.prazo ?? "9999"));
  const anteriores = minhas.filter((x) => !emCurso(x));
  const convites = dados.quests.filter((x) => x.convite);
  const cheia = ativas.length >= 3;
  const fechar = () => { abrir(null); avisar(""); };
  const detalhe = (item: Grupo) => { escolher(item.id); abrir("detalhe"); avisar(""); };
  const voltar = () => { avisar(""); abrir(tela === "conversa" || tela === "sair" ? "detalhe" : null); };

  useLayoutEffect(() => {
    const area = window.visualViewport;
    function ajustar() {
      ref.current?.style.setProperty("--vh", (area?.height || innerHeight) + "px");
      ref.current?.style.setProperty("--vy", (area?.offsetTop || 0) + "px");
    }
    ajustar();
    area?.addEventListener("resize", ajustar);
    area?.addEventListener("scroll", ajustar);
    return () => { area?.removeEventListener("resize", ajustar); area?.removeEventListener("scroll", ajustar); };
  }, [tela]);

  const atualizar = useCallback((novo: Painel) => {
    const terminou = novo.quests.find((x) => x.estado === "concluida" && dados.quests.some((a) => a.id === x.id && a.estado === "ativa"));
    mostrar(novo);
    if (terminou && tela !== "criar" && tela !== "conversa") { escolher(terminou.id); abrir("festa"); }
    else if (q && !novo.quests.some((a) => a.id === q.id)) abrir(null);
  }, [dados, tela, q]);

  useEffect(() => {
    if (ocupado || tela === "criar" || ensaio) return;
    let vivo = true;
    async function consultar() {
      if (document.hidden) return;
      const chave = ++sequencia.current;
      try {
        const novo = await executar();
        if (vivo && chave === sequencia.current && novo) atualizar(novo);
      } catch { /* A atualização seguinte preserva o rascunho da conversa. */ }
    }
    const timer = setInterval(consultar, tela === "conversa" ? 8000 : 45000);
    window.addEventListener("focus", consultar);
    return () => { vivo = false; clearInterval(timer); window.removeEventListener("focus", consultar); };
  }, [ocupado, tela, ensaio, executar, atualizar]);

  const alterar: Alterar = async (pedido) => {
    if (ocupado) return false;
    ++sequencia.current;
    esperar(true);
    avisar("");
    try {
      const novo = await executar(pedido);
      if (!novo) {
        avisar(pedido.acao === "aceitar" || pedido.acao === "criar" || pedido.acao === "iniciar"
          ? "Confira as vagas, as amizades e se a obra já foi concluída." : "A quest mudou. Atualize a página e tente novamente.");
        return false;
      }
      atualizar(novo);
      if (pedido.acao === "criar") { escolher(novo.id); abrir("detalhe"); }
      if (pedido.acao === "sair" || pedido.acao === "recusar") fechar();
      return true;
    } catch { avisar("Não foi possível salvar. Tente de novo."); return false; }
    finally { esperar(false); }
  };

  const cartao = (item: Grupo) => <li key={item.id} className={"cartao-da-quest " + c.cartao} data-estado={emCurso(item) ? "ativa" : "completada"} style={cor(item.midia)}>
    <button onClick={() => detalhe(item)} aria-label={"Abrir " + item.nome}>
      <Objetivo q={item} />
      {item.estado === "espera" ? <span className={c.menor}>{item.equipe.filter((p) => p.aceito).length} de {item.equipe.length} confirmados</span> : <Barra q={item} />}
      <div className={c.entre}><Participantes q={item} /><span className={c.linha}>
        {item.xp > 0 && <span className="recompensa-da-quest">{xp(item)}</span>}
        <span className={c.menor}><Quando q={item} fuso={dados.fuso} /></span><Icone nome="avancar" tamanho={16} />
      </span></div>
    </button>
  </li>;
  const confirmar = q?.equipe.filter((p) => p.aceito).length ?? 0;
  const titulo = tela === "criar" ? "Nova quest" : tela === "conversa" ? "Conversa" : tela === "sair" ? "Sair da quest?"
    : tela === "festa" ? "Quest concluída!" : tela === "convites" ? "Convites" : q?.convite ? "Convite" : "Em conjunto";
  const subir = tela === "sair" || tela === "conversa";
  return <section className={"lista-de-quests " + c.lista} aria-label="Quests em conjunto">
    <div className="topo-das-quests">
      <h2 className="text-rotulo font-bold tracking-[3px] text-texto-2 uppercase">Em andamento · {ativas.length}/3</h2>
      {!cheia && dados.usuario && dados.amigos.length > 0 && <button className="botao botao-principal" onClick={() => abrir("criar")}><Icone nome="mais" tamanho={17} />Nova quest</button>}
    </div>
    {!!convites.length && <button className={c.convites} onClick={() => convites.length === 1 ? detalhe(convites[0]) : abrir("convites")}>
      <Icone nome="envelope" tamanho={20} /><strong>{convites.length === 1 ? "Convite de " + nome(convites[0].equipe[0]) : convites.length + " convites"}</strong>
      <span>{convites.length === 1 ? convites[0].nome : "Ver convites"}</span><Icone nome="avancar" tamanho={16} />
    </button>}
    {!dados.usuario ? <Link className="nenhuma-quest" href="/perfil">Defina seu @ no Perfil para participar.</Link>
      : !dados.amigos.length && !ativas.length ? <Link className="nenhuma-quest" href="/inicio/amigos">Adicionar amigos para começar</Link>
      : !ativas.length ? <p className="nenhuma-quest">Convide seus amigos para a próxima jornada.</p>
      : <ul className="quests-ativas">{ativas.map(cartao)}</ul>}
    {cheia && <p className={c.menor}>As três vagas estão ocupadas. Conclua ou saia de uma quest para abrir outra.</p>}
    {dados.privado && <p className={c.menor}>Suas obras estão privadas. Novas conclusões não contam para o grupo. <Link href="/inicio/amigos">Ver privacidade</Link></p>}
    {!!anteriores.length && <details className="historico-de-quests">
      <summary>Histórico · {anteriores.length}<Icone nome="abrir" tamanho={16} /></summary>
      <ul className="quests-encerradas">{anteriores.map(cartao)}</ul>
    </details>}
    {tela && <Janela key={tela + id} titulo={titulo} ref={ref} aoFechar={fechar} comecarPeloTitulo
      className={[n.central,c.janela, subir ? n.filhaN : n.raizN, tela === "festa" || tela === "sair" ? n.curtaN : ""].join(" ")}
      topo={<>
        {subir && <button className={n.icbtn + " " + n.antes} aria-label="Voltar" onClick={voltar}><Icone nome="avancar" tamanho={18} className="rotate-180" /></button>}
        <div className={n.direitaN}><button className={n.icbtn} aria-label="Fechar" onClick={fechar}><Icone nome="fechar" tamanho={18} /></button></div>
      </>}>
      <div className={n.rolar + " " + c.rolar} style={cor(q?.midia ?? "todas")}>
        {tela === "criar" ? cheia ? <p>Você já está em três quests.</p> : !dados.amigos.length
          ? <Link href="/inicio/amigos">Adicionar amigos</Link>
          : <Criar dados={dados} obra={obra} buscar={buscar} alterar={alterar} ocupado={ocupado} />
        : tela === "convites" ? convites.map((item) => <button className={c.pessoa} key={item.id} onClick={() => detalhe(item)}>
          <Avatar pessoa={item.equipe[0]} /><strong>{item.nome}</strong><Icone nome="avancar" tamanho={18} /></button>)
        : !q ? <p>Quest indisponível.</p>
        : tela === "conversa" ? <Conversa q={q} alterar={alterar} ocupado={ocupado} />
        : tela === "sair" ? <div className={c.painel}>
          <p>{q.criador && !q.inicio ? "O grupo e os convites serão cancelados." : "Suas contribuições saem do placar. Com menos de duas pessoas, a quest se encerra."}</p>
          <button className="botao botao-principal" disabled={ocupado} onClick={() => alterar({ acao: "sair", id: q.id })}>Confirmar saída</button>
          <button className="botao botao-secundario" onClick={voltar}>Continuar na quest</button>
        </div>
        : tela === "festa" ? <div className={c.festa}>
          <EstrelaDaConquista raridade="lendaria" tamanho={84} />
          <h3 className="text-subtitulo font-bold">{q.nome}</h3><Participantes q={q} />
          {q.xp > 0 && <strong className="recompensa-da-quest">{xp(q)}</strong>}
          <button className="botao botao-principal" onClick={() => abrir("detalhe")}>Ver resultado</button>
        </div>
        : <div className={c.painel}>
          <Objetivo q={q} />
          {q.inicio && <Barra q={q} />}
          <div className={c.entre}><Quando q={q} fuso={dados.fuso} />
            {q.xp > 0 && <strong className="recompensa-da-quest">{xp(q)}</strong>}</div>
          <section><h3 className={c.rotulo}>Participantes</h3>
            {q.equipe.map((p) => <div key={p.chave} className={c.pessoa}>
              <Avatar pessoa={p} /><strong>{p.chave === dados.eu ? "Você" : nome(p)}{p.criador && <small>Criou a quest</small>}</strong>
              <span className={p.feitos ? c.ok : c.menor}>{!q.inicio ? p.aceito ? "Confirmado" : "Convidado"
                : q.obra ? p.feitos ? "Concluído" : p.andamento ? "Em andamento" : "Pendente" : p.feitos + (p.feitos === 1 ? " obra" : " obras")}</span>
            </div>)}
          </section>
          {emCurso(q) && <p className={c.menor}>Só contam primeiras conclusões compartilhadas no prazo. Quando o grupo cumprir a meta, você ganha metade do XP base das suas contribuições.</p>}
          {q.convite ? <>
            {cheia && <p>Você já está em três quests.</p>}
            <button className="botao botao-principal" disabled={cheia || ocupado} onClick={() => alterar({ acao: "aceitar", id: q.id })}>Aceitar convite</button>
            <button className="botao botao-secundario" disabled={ocupado} onClick={() => alterar({ acao: "recusar", id: q.id })}>Recusar</button>
          </> : <>
            {q.estado === "espera" && q.criador && <>
              <p className={c.menor}>{confirmar < 2 ? "Aguarde o aceite de um amigo." : "Ao iniciar, só entram os participantes confirmados."}</p>
              <button className="botao botao-principal" disabled={confirmar < 2 || ocupado} onClick={() => alterar({ acao: "iniciar", id: q.id })}>Iniciar quest</button>
            </>}
            {q.estado === "ativa" && <Link className="botao botao-principal no-underline"
              href={q.obra ? "/busca?q=" + encodeURIComponent(q.obra.titulo) : "/backlog"}>{q.obra ? "Buscar obra" : "Ver meu backlog"}</Link>}
            <button className="botao botao-secundario" onClick={() => abrir("conversa")}><Icone nome="balao" tamanho={18} />Conversa do grupo</button>
            {q.estado === "concluida" && <>
              <button className="botao botao-principal" onClick={() => abrir("festa")}>Comemorar</button>
              <label className={c.check}><input type="checkbox" checked={q.publicar} disabled={ocupado}
                onChange={() => alterar({ acao: "publicar", id: q.id, valor: !q.publicar })} />Permitir comemoração no feed</label>
              <p className={c.menor}>{q.publicada ? "Publicada no feed de quem criou a quest." : "Só o título será publicado, quando todos concordarem."}</p>
            </>}
            {emCurso(q) && <button className={c.link} onClick={() => abrir("sair")}>{q.criador && !q.inicio ? "Cancelar quest" : "Sair da quest"}</button>}
            {ensaio?.(q, atualizar)}
          </>}
        </div>}
      </div>
      {erro && <p className={c.erro} role="alert">{erro}</p>}
    </Janela>}
  </section>;
}
