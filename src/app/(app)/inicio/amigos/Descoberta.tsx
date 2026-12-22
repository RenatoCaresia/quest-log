"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Bloco, Esqueleto } from "@/components/Esqueleto";
import { Icone } from "@/components/Icone";
import { Janela } from "../../quests/Janela";
import { Convite, Receber } from "./Convite";
import { Busca, Detalhe, Linhas, Pedidos, Vazio, type Relacoes } from "./ListaDePessoas";
import { consultarRede, filtrar, type Consulta, type Rede } from "./descobrir";
import { useObras } from "./Obras";
import type { Enviar } from "./Publicacao";
import { nome, type Comunidade, type Pessoa } from "./tipos";
import c from "./Descoberta.module.css";
import n from "./Notificacoes.module.css";
import css from "./Social.module.css";

const abas = ["Descobrir", "Amigos", "Pedidos"] as const;
export type Aba = typeof abas[number] | "Convite";
type Tela = Aba | "Compartilhar" | "Prévia";
type Aviso = { texto: string; desfazer?: () => void };
type Props = {
  inicial: Aba; convite?: string; dados: Comunidade; enviar: Enviar; ocupado: boolean; fechar: () => void;
};

function useRede(dados: Comunidade, tipo: Consulta["tipo"], valor: string) {
  const [resposta, receber] = useState<{ chave: string; rede: Rede | null }>();
  const [tentativa, repetir] = useState(0);
  const chave = JSON.stringify([tipo, valor, tentativa]);
  useEffect(() => {
    let ativa = true;
    if (!dados.meuUsuario) return;
    const timer = setTimeout(async () => {
      try {
        const rede = await consultarRede(dados, { tipo, valor });
        if (ativa) receber({ chave, rede });
      } catch {
        if (ativa) receber({ chave, rede: null });
      }
    }, tipo === "busca" ? 250 : 0);
    return () => { ativa = false; clearTimeout(timer); };
  }, [chave, dados, tipo, valor]);
  return { rede: resposta?.chave === chave ? resposta.rede : undefined, tentar: () => repetir((i) => i + 1) };
}

export function Descoberta({ inicial, convite, dados, enviar, ocupado, fechar }: Props) {
  const { abrir } = useObras();
  const [tela, navegar] = useState<Tela>(inicial);
  const [busca, digitar] = useState("");
  const [indice, girar] = useState(0);
  const [pessoa, selecionar] = useState<Pessoa | null>(null);
  const [aviso, avisar] = useState<Aviso | null>(null);
  const [falhou, falha] = useState(false);
  const [recusado, recusar] = useState<Pessoa | null>(null);
  const janela = useRef<HTMLDialogElement>(null);
  const lista = useRef<HTMLDivElement>(null);
  const topo = useRef(0);
  const termo = busca.trim();
  const amigos = tela === "Amigos";
  const raiz = !pessoa && (amigos || tela === "Descobrir" || tela === "Pedidos");
  const consulta: Consulta = pessoa ? { tipo: "detalhe", valor: pessoa.chave }
    : tela === "Convite" ? { tipo: "convite", valor: convite ?? "" }
    : tela === "Descobrir" && termo ? { tipo: "busca", valor: termo }
    : { tipo: "sugestoes", valor: "" };
  const { rede, tentar } = useRede(dados, consulta.tipo, consulta.valor);
  const eAmigo = (p: Pessoa) => dados.amigos.some((a) => a.chave === p.chave);
  const titulo = pessoa ? (eAmigo(pessoa) ? "Amizade" : "Pessoa") : raiz ? "Adicionar amigos"
    : tela === "Compartilhar" ? "Convidar amigos" : "Convite";
  const disponiveis = (rede?.pessoas ?? []).filter((p) => !dados.bloqueados.some((b) => b.chave === p.chave));
  const resultados = amigos ? filtrar(dados.amigos, termo) : disponiveis;
  const sugestoes = disponiveis.filter((p) => ![...dados.amigos, ...dados.pedidos, ...dados.solicitados].some((a) => a.chave === p.chave));
  const paginas = Math.max(1, Math.ceil(sugestoes.length / 5));
  const pagina = indice % paginas;
  const pedidos = dados.pedidos.filter((p) => p.chave !== recusado?.chave);
  const chave = pessoa?.chave ?? (raiz ? "lista" : tela);

  useLayoutEffect(() => {
    const el = janela.current;
    const area = window.visualViewport;
    function ajustar() {
      el?.style.setProperty("--vh", (area?.height || innerHeight) + "px");
      el?.style.setProperty("--vy", (area?.offsetTop || 0) + "px");
    }
    ajustar();
    area?.addEventListener("resize", ajustar);
    area?.addEventListener("scroll", ajustar);
    if (lista.current) lista.current.scrollTop = topo.current;
    return () => {
      area?.removeEventListener("resize", ajustar);
      area?.removeEventListener("scroll", ajustar);
    };
  }, [chave]);

  useEffect(() => {
    if (!aviso) return;
    const timer = setTimeout(() => avisar(null), 4400);
    return () => clearTimeout(timer);
  }, [aviso]);

  // O pedido permanece no servidor durante o breve prazo para desfazer.
  async function confirmarRecusa() {
    if (!recusado) return;
    const ok = await enviar({ tipo: "recusar", alvo: recusado.chave });
    recusar(null);
    falha(!ok);
  }
  useEffect(() => {
    if (!recusado || ocupado) return;
    const timer = setTimeout(() => {
      void enviar({ tipo: "recusar", alvo: recusado.chave }).then((ok) => {
        recusar(null);
        falha(!ok);
      });
    }, 4400);
    return () => clearTimeout(timer);
  }, [recusado, enviar, ocupado]);

  function trocar(proxima: Tela) {
    topo.current = 0;
    navegar(proxima);
    selecionar(null);
    digitar("");
    avisar(null);
    falha(false);
    if (lista.current) lista.current.scrollTop = 0;
  }
  function mudar(texto: string) {
    digitar(texto);
    topo.current = 0;
    if (lista.current) lista.current.scrollTop = 0;
  }
  function sair() {
    if (recusado && !ocupado) void confirmarRecusa();
    fechar();
  }
  function voltar() {
    if (pessoa) selecionar(null);
    else if (raiz || tela === "Convite") sair();
    else trocar(tela === "Prévia" ? "Compartilhar" : "Descobrir");
  }
  const relacoes: Relacoes = {
    dados: { ...dados, pedidos }, ocupado: ocupado || !!recusado,
    selecionar(p) {
      topo.current = lista.current?.scrollTop ?? 0;
      selecionar(p);
      avisar(null);
    },
    async executar(tipo, p) {
      falha(false);
      if (tipo === "recusar") {
        recusar(p);
        selecionar(null);
        return;
      }
      const ok = await enviar({ tipo, alvo: p.chave });
      if (!ok) { falha(true); return; }
      if (tipo === "aceitar") avisar({ texto: nome(p) + " agora é seu amigo." });
      if (tipo === "cancelar") avisar({ texto: "Pedido cancelado" });
      if (tipo === "pedir") avisar({
        texto: "Pedido enviado a " + nome(p),
        desfazer: async () => falha(!await enviar({ tipo: "cancelar", alvo: p.chave })),
      });
    },
  };

  const estado = !dados.meuUsuario
    ? <Link className={css.linhaLink + " " + c.estado} href="/perfil">Defina seu @usuário no Perfil para fazer amigos <Icone nome="avancar" tamanho={16} /></Link>
    : rede === null ? <div className={c.estado} role="alert">Não foi possível buscar agora.
      <button className={css.texto} onClick={tentar}>Tentar de novo</button></div>
    : !rede ? <Esqueleto className="grid gap-4 p-4"><Bloco altura={48} /><Bloco altura={48} /><Bloco altura={48} /></Esqueleto> : null;
  const avisoAtual = recusado ? { texto: "Pedido recusado", desfazer: () => recusar(null) } : aviso;
  const comuns = dados.amigos.filter((a) => rede?.comuns.some((p) => p.chave === a.chave));

  return <Janela ref={janela} key={chave} titulo={titulo} comecarPeloTitulo aoFechar={voltar}
    className={[n.central, c.descob, raiz ? n.raizN + " " + c.raiz : n.filhaN].join(" ")}
    topo={<>
      {!raiz && <button className={n.icbtn + " " + n.antes} aria-label="Voltar" onClick={voltar}>
        <Icone nome="avancar" tamanho={18} className="rotate-180" />
      </button>}
      <div className={n.direitaN}>
        {raiz && <button className={n.icbtn} aria-label="Privacidade e bloqueios" title="Privacidade e bloqueios"
          onClick={() => abrir({ tipo: "privacidade" })}><Icone nome="ajustes" tamanho={18} /></button>}
        <button className={n.icbtn} aria-label="Fechar" onClick={sair}><Icone nome="fechar" tamanho={18} /></button>
      </div>
    </>}>
    {raiz ? <>
      <div className={[css.filtros, n.abasN, c.abas].join(" ")} role="group" aria-label="Explorar pessoas">
        {abas.map((aba) => <button key={aba} aria-pressed={aba === tela} onClick={() => trocar(aba)}>
          {aba}{aba === "Pedidos" && pedidos.length > 0 && <span className={n.qt}>{pedidos.length}</span>}
          {aba === "Amigos" && <span className={c.num}>{dados.amigos.length}</span>}
        </button>)}
      </div>
      {tela !== "Pedidos" && (dados.meuUsuario || amigos) && <Busca valor={busca} mudar={mudar} amigos={amigos} />}
      <div ref={lista} className={[n.rolar, c.rolar, c.lista].join(" ")}>
        {tela === "Pedidos" ? <Pedidos relacoes={relacoes} />
          : !amigos && estado ? estado
          : amigos || termo ? <>
            <section>
              <h3 className={css.etiqueta} aria-live="polite">{termo ? "Resultados" : "Meus amigos"} · {resultados.length}</h3>
              <Linhas pessoas={resultados} relacoes={relacoes} contexto={amigos ? undefined : "busca"} />
              {!resultados.length && <Vazio busca={!!termo} amigos={amigos} limpar={() => amigos ? trocar("Descobrir") : mudar("")} />}
            </section>
            {amigos && !termo && dados.enviadas.length > 0 && <button className={css.linhaLink + " w-full mt-4"} onClick={() => abrir({ tipo: "enviadas" })}>
              Indicações enviadas <Icone nome="avancar" tamanho={16} />
            </button>}
          </> : <>
            <button className={c.convidar} onClick={() => trocar("Compartilhar")}>
              <span className={c.qr}><Icone nome="qr" tamanho={24} /></span>
              <span><strong>Convidar amigos</strong><small>Enviar link ou mostrar QR Code</small></span>
              <Icone nome="avancar" tamanho={16} />
            </button>
            <section>
              <div className={n.entreN + " " + c.entre}>
                <h3 className={css.etiqueta}>Sugestões</h3>
                {paginas > 1 && <button className={css.texto} onClick={() => girar((pagina + 1) % paginas)}>
                  <Icone nome="trocar" tamanho={15} />Ver outras
                </button>}
              </div>
              <Linhas pessoas={sugestoes.slice(pagina * 5, pagina * 5 + 5)} relacoes={relacoes} contexto="sugestoes" />
              {!sugestoes.length && <p className={c.vazio}>Quando houver amigos em comum, novas sugestões aparecerão aqui.</p>}
            </section>
          </>}
      </div>
    </> : pessoa ? estado ?? (disponiveis[0] || eAmigo(pessoa) || rede?.buscaExata
      ? <Detalhe pessoa={disponiveis[0] ?? pessoa} comuns={comuns} relacoes={relacoes} voltar={voltar} />
      : <p className={c.estado} role="status">Esta pessoa não está disponível.</p>)
      : estado ?? (rede && (tela === "Compartilhar" ? <Convite eu={rede.eu} ver={() => trocar("Prévia")} />
        : (tela === "Prévia" || disponiveis[0]) ? <Receber autor={tela === "Prévia" ? rede.eu : disponiveis[0]}
          eu={rede.eu} dados={dados} ocupado={ocupado} enviar={async (acao) => {
            const ok = await enviar(acao);
            falha(!ok);
            return ok;
          }} voltar={() => trocar(tela === "Prévia" || disponiveis[0]?.chave === rede.eu.chave ? "Compartilhar" : "Amigos")} />
        : <p className={c.estado} role="status">Este convite não está disponível.</p>))}
    {falhou && <div className={c.alerta} role="alert">Não foi possível concluir. Tente de novo.</div>}
    {avisoAtual && <div className={c.alerta} role="status">
      <Icone nome="certo" tamanho={16} /><span>{avisoAtual.texto}</span>
      {avisoAtual.desfazer && <button disabled={ocupado} onClick={() => { avisoAtual.desfazer?.(); avisar(null); }}>Desfazer</button>}
      <button className={css.quadrado} aria-label="Fechar aviso" disabled={ocupado}
        onClick={() => { if (recusado) void confirmarRecusa(); avisar(null); }}><Icone nome="fechar" tamanho={14} /></button>
    </div>}
  </Janela>;
}
