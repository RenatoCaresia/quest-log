"use client";

import Link from "next/link";
import { Fragment, useRef, useState, type CSSProperties } from "react";
import { Icone } from "@/components/Icone";
import { IconeDaMidia } from "@/components/IconeDaMidia";
import { nomeDoStatus, statusPossiveis } from "@/domain/backlog/status";
import { ehQuemVe, NOMES_DE_QUEM_VE, QUEM_VE } from "@/domain/conta/fotos";
import { fotoNaTela } from "@/lib/conta/foto-de-outro";
import { INFO_DAS_MIDIAS } from "../../busca/midias";
import { Cartao } from "../../perfil/Cartao";
import { Janela } from "../../quests/Janela";
import { Compatibilidade } from "./Compatibilidade";
import { Linha, LinkDaObra, Nome, useObras } from "./Obras";
import type { Enviar } from "./Publicacao";
import { ABAS_DO_AMIGO, mostraFoto, nome, type AbaDoAmigo, type Acao, type Comunidade, type JanelaSocial, type Obra, type Pessoa, type Preferencias } from "./tipos";
import css from "./Social.module.css";

type Ambiente = {
  dados: Comunidade;
  enviar: Enviar;
  procurar: (termo: string) => Promise<Pessoa[]>;
  catalogo: (termo: string) => Promise<Obra[]>;
};
type Props = Ambiente & {
  janela: JanelaSocial;
  fechar: () => void;
  voltar: () => void;
  /** A aba fica na janela, para a volta da Privacidade cair na mesma. */
  trocarAba: (aba: AbaDoAmigo) => void;
  anterior: boolean;
  erro: string;
};

function tem(lista: Pessoa[], pessoa: Pessoa) {
  return lista.some((p) => p.chave === pessoa.chave);
}

export function Candidato({ pessoa, dados, enviar, noPerfil = false }: Pick<Ambiente, "dados" | "enviar"> & { pessoa: Pessoa; noPerfil?: boolean }) {
  const alvo = pessoa.chave;
  const solicitado = tem(dados.solicitados, pessoa);
  return (
    <div className={css.candidato}>
      <Nome pessoa={pessoa} estatico={noPerfil} sub={pessoa.usuario ? "@" + pessoa.usuario : undefined} />
      {tem(dados.pedidos, pessoa) ? (
        <div className="flex items-center">
          <button className={css.enviar} aria-label={"Aceitar " + nome(pessoa)} onClick={() => enviar({ tipo: "aceitar", alvo }, "Pedido aceito")}>Aceitar</button>
          <button className={css.quadrado} aria-label={"Recusar " + nome(pessoa)} onClick={() => enviar({ tipo: "recusar", alvo }, "Pedido recusado")}><Icone nome="fechar" tamanho={16} /></button>
        </div>
      ) : tem(dados.amigos, pessoa) ? <span className={css.detalhe}>Amigos</span>
        : tem(dados.bloqueados, pessoa) ? <button className={css.texto} onClick={() => enviar({ tipo: "desbloquear", alvo })}>Desbloquear</button>
        : <button className={css.texto} onClick={() => enviar({ tipo: solicitado ? "cancelar" : "pedir", alvo }, solicitado ? "Pedido cancelado" : "Pedido enviado")}>{solicitado ? "Cancelar pedido" : "Adicionar"}</button>}
    </div>
  );
}

function Pesquisa<T>({ buscar, rotulo, mostrar, aoFiltrar }: {
  buscar: (q: string) => Promise<T[]>;
  rotulo: string;
  mostrar: (r: T[]) => React.ReactNode;
  aoFiltrar?: (filtrando: boolean) => void;
}) {
  const [q, digitar] = useState("");
  const [lista, receber] = useState<T[] | null>(null);
  const [esperando, esperar] = useState(false);
  const [falhou, falhar] = useState(false);
  return (
    <div className={css.blocos}>
      <form className={css.entre} onSubmit={async (e) => {
        e.preventDefault();
        if (!q.trim()) return;
        esperar(true);
        falhar(false);
        try { receber(await buscar(q.trim())); }
        catch { falhar(true); }
        finally { esperar(false); }
      }}>
        <input className={css.campo} type="search" aria-label={rotulo} placeholder={rotulo} maxLength={100}
          value={q} disabled={esperando} onChange={(e) => { digitar(e.target.value); aoFiltrar?.(!!e.target.value.trim()); receber(null); falhar(false); }} />
        <button className={css.quadrado} disabled={esperando || !q.trim()} aria-label="Buscar"><Icone nome="busca" tamanho={18} /></button>
      </form>
      {esperando && <p role="status">Buscando…</p>}
      {falhou ? <p role="alert">Não deu para buscar. Tente de novo.</p> : lista && (lista.length ? mostrar(lista) : <p role="status">Nenhum resultado.</p>)}
    </div>
  );
}

function Pessoas({ dados, enviar, procurar }: Ambiente) {
  const { abrir } = useObras();
  const [filtrando, filtrar] = useState(false);
  const grupos = [
    { titulo: "Pedidos de amizade", pessoas: dados.pedidos },
    { titulo: "Pedidos enviados", pessoas: dados.solicitados },
    { titulo: "Seus amigos", pessoas: dados.amigos },
  ];
  return (
    <>
      {dados.meuUsuario ? <Pesquisa buscar={procurar} aoFiltrar={filtrar} rotulo="Buscar por @usuário" mostrar={(lista) => lista.map((p) =>
        <Candidato key={p.chave} pessoa={p} dados={dados} enviar={enviar} />)} /> :
        <Link className={css.linhaLink} href="/perfil">Defina seu @usuário no Perfil para fazer amigos <Icone nome="avancar" tamanho={16} /></Link>}
      {dados.preferencias.amigos && (filtrando || dados.pedidos.length > 0) && (
        <p className={css.detalhe}>Após o aceite, seus amigos veem suas novas atividades. Para mantê-las privadas, escolha “Só eu” em Privacidade.</p>
      )}
      {!filtrando && grupos.map((grupo) => grupo.pessoas.length > 0 && (
        <section key={grupo.titulo}>
          <h3 className={css.etiqueta}>{grupo.titulo} · {grupo.pessoas.length}</h3>
          {grupo.pessoas.map((p) => <Candidato key={p.chave} pessoa={p} dados={dados} enviar={enviar} />)}
        </section>
      ))}
      {dados.enviadas.length > 0 && <button className={css.linhaLink} onClick={() => abrir({ tipo: "enviadas" })}>Indicações enviadas <Icone nome="avancar" tamanho={16} /></button>}
      <button className={css.linhaLink} onClick={() => abrir({ tipo: "privacidade" })}>Privacidade e bloqueios <Icone nome="avancar" tamanho={16} /></button>
    </>
  );
}

function Privacidade({ dados, enviar }: Ambiente) {
  const pref = dados.preferencias;
  const [salvando, salvarEmCurso] = useState(false);
  const grupos = { obras: "Obras iniciadas e concluídas", notas: "Notas", quests: "Quests", conquistas: "Conquistas e níveis", favoritos: "Favoritos do Perfil" };
  async function gravar(acao: Acao) {
    salvarEmCurso(true);
    try {
      await enviar(acao);
    } finally {
      salvarEmCurso(false);
    }
  }
  const salvar = (mudanca: Partial<Preferencias>) => gravar({ tipo: "privacidade", preferencias: { ...pref, ...mudanca } });
  return (
    <>
      <label>Quem vê minha atividade?
        <select className={css.campo} disabled={salvando} value={pref.amigos ? "amigos" : "eu"} onChange={(e) => salvar({ amigos: e.target.value === "amigos" })}>
          <option value="amigos">Só amigos</option><option value="eu">Só eu</option>
        </select>
      </label>
      {pref.amigos && <div>{(Object.keys(grupos) as (keyof typeof grupos)[]).map((k) => <Fragment key={k}>
        <label className={css.check}><input type="checkbox" disabled={salvando} checked={pref[k]} aria-describedby={k === "notas" ? "notas-na-compatibilidade" : undefined}
          onChange={(e) => salvar({ [k]: e.target.checked })} />{grupos[k]}</label>
        {k === "notas" && <p className={css.detalhe + " " + css.dicaDoCheck} id="notas-na-compatibilidade">Também entram na Compatibilidade.</p>}
      </Fragment>)}</div>}
      <label>Quem vê minhas fotos?
        <select className={css.campo} disabled={salvando} value={dados.fotos ?? ""} aria-describedby="quem-ve-fotos"
          onChange={(e) => { if (ehQuemVe(e.target.value)) void gravar({ tipo: "quem_ve_fotos", quem: e.target.value }); }}>
          {!dados.fotos && <option value="" disabled>Só eu, até você escolher</option>}
          {QUEM_VE.map((quem) => <option key={quem} value={quem}>{NOMES_DE_QUEM_VE[quem]}</option>)}
        </select>
      </label>
      <p className={css.detalhe} id="quem-ve-fotos">Todo mundo é quem tem conta no Quest Log. A foto do fundo aparece só no cartão, para os amigos.</p>
      <p className={css.detalhe}>Seu diário, a página atual e o último episódio visto continuam privados.</p>
      {!!dados.bloqueados.length && <section><h3 className={css.etiqueta}>Bloqueados</h3>
        {dados.bloqueados.map((p) => <Candidato key={p.chave} pessoa={p} dados={dados} enviar={enviar} />)}</section>}
      {dados.ocultas > 0 && <button className={css.linhaLink} onClick={() => enviar({ tipo: "reexibir" })}>Mostrar atividades ocultas ({dados.ocultas})</button>}
    </>
  );
}

function CartaoDaPessoa({ aba = "Perfil", trocarAba, ...props }: Pick<Ambiente, "dados" | "enviar"> & { pessoa: Pessoa; aba?: AbaDoAmigo; trocarAba: Props["trocarAba"] }) {
  if (!tem(props.dados.amigos, props.pessoa)) return <Perfil {...props} />;
  return (
    <>
      <div className={css.filtros} role="group" aria-label="Partes do cartão">
        {ABAS_DO_AMIGO.map((nomeDaAba) => <button type="button" key={nomeDaAba} aria-pressed={nomeDaAba === aba} onClick={() => trocarAba(nomeDaAba)}>{nomeDaAba}</button>)}
      </div>
      {aba === "Perfil" ? <Perfil {...props} /> : <Compatibilidade pessoa={props.pessoa} />}
    </>
  );
}

function Perfil({ pessoa, dados, enviar }: Pick<Ambiente, "dados" | "enviar"> & { pessoa: Pessoa }) {
  const { abrir, backlog: { estado: { marcas } } } = useObras();
  const amigo = dados.amigos.find((p) => p.chave === pessoa.chave);
  const p = amigo ?? pessoa;
  // O que a pessoa acabou de adicionar ou tirar já conta aqui, antes de o servidor responder.
  const comuns = p.favoritos?.filter((o) => Object.hasOwn(marcas, o.id) ? marcas[o.id] : o.status).map((o) => o.titulo);
  return (
    <>
      {amigo ? (
        <>
          <Cartao cartao={{ ...p, nome: nome(p), imagemDoAvatar: fotoNaTela(p.chave, "avatar", p.imagemDoAvatar), imagemDoFundo: fotoNaTela(p.chave, "fundo", p.imagemDoFundo) }} inicialDoEmail={nome(p).replace(/^@/, "")} desde={null} xp={p.xp ?? null} previa />
          {p.biografia && <p className="text-item md:hidden">{p.biografia}</p>}
          {!!p.favoritos?.length && <><h3 className={css.etiqueta} id="favoritos-do-amigo">Favoritos</h3>
            <ul className={css.favoritos} aria-labelledby="favoritos-do-amigo">
              {p.favoritos.map((o) => <li key={o.id} style={{ "--cor-da-midia": INFO_DAS_MIDIAS[o.midia].cor } as CSSProperties}>
                <LinkDaObra obra={o} capa />
                <span className={css.nomeDoFavorito}><IconeDaMidia midia={o.midia} tamanho={16} />
                  <span><span className="sr-only">{INFO_DAS_MIDIAS[o.midia].nome}: </span>{o.titulo}</span></span>
              </li>)}
            </ul></>}
          {!!comuns?.length && <p className={css.detalhe}>No seu backlog também · {comuns.join(", ")}</p>}
          <button className="botao botao-secundario" onClick={() => abrir({ tipo: "escolher", pessoa })}>Indicar uma obra</button>
        </>
      ) : <Candidato pessoa={p} dados={dados} enviar={enviar} noPerfil />}
      {!tem(dados.bloqueados, p) && <div className={css.entre}>
        {amigo && <button className={css.texto} onClick={() => abrir({ tipo: "remover", pessoa })}>Desfazer amizade</button>}
        {mostraFoto(p) && <button className={css.texto} onClick={() => abrir({ tipo: "denunciar-foto", pessoa: p })}>Denunciar foto</button>}
        <button className={css.texto} onClick={() => abrir({ tipo: "bloquear", pessoa })}>Bloquear</button>
      </div>}
    </>
  );
}

function Indicar({ obra, pessoa, dados, enviar }: Pick<Ambiente, "dados" | "enviar"> & { obra: Obra; pessoa?: Pessoa }) {
  const [para, escolher] = useState(pessoa?.chave ?? "");
  const [texto, escrever] = useState("");
  const enviou = (u: string) => dados.enviadas.some((r) => r.obra.id === obra.id && r.pessoa.chave === u);
  return (
    <form className={css.blocos} onSubmit={(e) => {
      e.preventDefault();
      if (para && !enviou(para)) void enviar({ tipo: "indicar", alvo: para, obra: obra.id, texto: texto.trim() }, "Indicação enviada");
    }}>
      <Linha obra={obra} detalhe />
      <label>Para quem?
        <select className={css.campo} required value={para} onChange={(e) => escolher(e.target.value)}>
          <option value="">Escolha um amigo</option>
          {dados.amigos.map((p) => <option key={p.chave} value={p.chave} disabled={enviou(p.chave)}>{nome(p)}{enviou(p.chave) ? " · Já indicado" : ""}</option>)}
        </select>
      </label>
      <label>Mensagem opcional
        <textarea className={css.campo} rows={3} maxLength={240} value={texto} onChange={(e) => escrever(e.target.value)} placeholder="Por que você lembrou dessa pessoa?" />
      </label>
      <button disabled={!para || enviou(para)} className="botao botao-principal">{enviou(para) ? "Já indicado" : "Enviar indicação"}</button>
    </form>
  );
}

export function Caixa({ janela: j, fechar, voltar, trocarAba, anterior, erro, ...ambiente }: Props) {
  const { abrir, backlog } = useObras();
  const ref = useRef<HTMLDialogElement>(null);
  const { dados, enviar, catalogo } = ambiente;
  const pessoa = "pessoa" in j && j.pessoa ? nome(j.pessoa) : "";
  const comAbas = j.tipo === "perfil" && tem(dados.amigos, j.pessoa);
  const titulos = {
    pessoas: "Pessoas", perfil: comAbas ? pessoa : "Perfil", bloquear: "Bloquear " + pessoa + "?", remover: "Desfazer amizade?",
    escolher: "Indicar para " + pessoa, privacidade: "Privacidade", enviadas: "Indicações enviadas",
    opcoes: "Opções da atividade", denunciar: "Denunciar atividade?", "denunciar-foto": "Denunciar foto?", indicar: "Indicar a um amigo", obra: "Obra",
  };
  async function concluir(acao: Acao, mensagem?: string, desfazer?: Acao) {
    const ok = await enviar(acao, mensagem, desfazer);
    if (ok) fechar();
    return ok;
  }
  return (
    <Janela className={css.caixa + (comAbas ? " " + css.comAbas : "")} ref={ref} titulo={titulos[j.tipo]} aoFechar={fechar} comecarPeloTitulo>
      <div className={css.blocos}>
        <button className={css.fechar} aria-label="Fechar" onClick={fechar}><Icone nome="fechar" tamanho={18} /></button>
        {j.tipo === "pessoas" && <Pessoas {...ambiente} />}
        {j.tipo === "privacidade" && <Privacidade {...ambiente} />}
        {j.tipo === "perfil" && <CartaoDaPessoa pessoa={j.pessoa} aba={j.aba} trocarAba={trocarAba} dados={dados} enviar={enviar} />}
        {j.tipo === "escolher" && <Pesquisa buscar={catalogo} rotulo="Título no seu backlog" mostrar={(lista) => lista.map((o) =>
          <button className={css.linhaLink} key={o.id} onClick={() => abrir({ tipo: "indicar", pessoa: j.pessoa, obra: o })}>{o.titulo}<Icone nome="avancar" tamanho={16} /></button>)} />}
        {j.tipo === "enviadas" && dados.enviadas.map((r) => <div key={r.id}><Linha obra={r.obra}><span>Para {nome(r.pessoa)}</span>
          {r.texto && <p className={css.frase}>{r.texto}</p>}</Linha></div>)}
        {j.tipo === "indicar" && <Indicar dados={dados} obra={j.obra} pessoa={j.pessoa} enviar={concluir} />}
        {j.tipo === "obra" && <>
          <Linha obra={j.obra} detalhe />
          <h3 className={css.etiqueta}>Adicionar ao backlog</h3>
          <div className="flex flex-wrap gap-2">
            {(["quero" as const, ...statusPossiveis("quero")]).map((status) =>
              <button key={status} className={css.escolha} onClick={() => { backlog.adicionar(j.obra, status); fechar(); }}>
                {status === "quero" ? "Na lista" : nomeDoStatus(status, j.obra.midia)}
              </button>)}
          </div>
          {!!dados.amigos.length && <button className="botao botao-secundario" onClick={() => abrir({ tipo: "indicar", obra: j.obra })}>Indicar a um amigo</button>}
        </>}
        {j.tipo === "opcoes" && <>
          <button className={css.linhaLink} onClick={() => abrir({ tipo: "perfil", pessoa: j.post.autor })}>Ver perfil de {nome(j.post.autor)}</button>
          <button className={css.linhaLink} onClick={() => concluir({ tipo: "ocultar", alvo: j.post.id }, "Atividade ocultada", { tipo: "mostrar", alvo: j.post.id })}>Ocultar atividade</button>
          <button className={css.linhaLink} onClick={() => abrir({ tipo: "denunciar", post: j.post })}>Denunciar atividade</button>
          <button className={css.linhaLink} onClick={() => abrir({ tipo: "bloquear", pessoa: j.post.autor })}>Bloquear {nome(j.post.autor)}</button>
        </>}
        {j.tipo === "denunciar" && <><p>A atividade será ocultada e a denúncia ficará registrada para análise.</p>
          <button className="botao botao-secundario" onClick={() => concluir({ tipo: "denunciar", alvo: j.post.id }, "Denúncia registrada")}>Denunciar e ocultar</button></>}
        {j.tipo === "denunciar-foto" && <><p>As fotos de {pessoa} deixam de aparecer para você, e a denúncia ficará registrada para análise. {pessoa} não recebe nenhum aviso.</p>
          <button className="botao botao-secundario" onClick={() => concluir({ tipo: "denunciar_foto", alvo: j.pessoa.chave }, "Denúncia registrada")}>Denunciar e esconder</button></>}
        {(j.tipo === "remover" || j.tipo === "bloquear") && <><p>{pessoa} deixará de aparecer nas suas amizades e atividades.</p>
          <button className="botao botao-secundario" onClick={() => concluir({ tipo: j.tipo === "bloquear" ? "bloquear" : "remover", alvo: j.pessoa.chave }, j.tipo === "bloquear" ? "Pessoa bloqueada" : "Amizade desfeita")}>{j.tipo === "bloquear" ? "Bloquear" : "Desfazer amizade"}</button></>}
        {erro && <p role="alert">{erro}</p>}
        <button className={css.texto} onClick={voltar}>{anterior ? "Voltar" : "Fechar janela"}</button>
      </div>
    </Janela>
  );
}
