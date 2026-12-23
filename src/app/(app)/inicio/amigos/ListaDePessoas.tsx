import { useRef } from "react";
import { Icone } from "@/components/Icone";
import { Foto, useObras } from "./Obras";
import { mostraFoto, nome, type Acao, type Comunidade, type Pessoa } from "./tipos";
import c from "./Descoberta.module.css";
import n from "./Notificacoes.module.css";
import css from "./Social.module.css";

export type Sugestao = Pessoa & { emComum?: number };
export type Relacoes = {
  dados: Comunidade;
  executar: (tipo: Acao["tipo"], p: Pessoa) => void;
  selecionar: (p: Pessoa) => void;
  ocupado: boolean;
};

export function Busca({ valor, mudar, amigos }: { valor: string; mudar: (s: string) => void; amigos: boolean }) {
  const campo = useRef<HTMLInputElement>(null);
  const rotulo = amigos ? "Buscar nos meus amigos" : "Buscar por nome ou @usuário";
  return <form className={c.busca} onSubmit={(e) => { e.preventDefault(); campo.current?.blur(); }}>
    <input ref={campo} type="search" autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="search"
      className={css.campo} placeholder={rotulo} aria-label={rotulo} value={valor} maxLength={60}
      onChange={(e) => mudar(e.target.value)} onKeyDown={(e) => {
        if (e.key === "Escape" && valor) { e.preventDefault(); mudar(""); }
      }} />
    {valor ? <button className={css.quadrado} type="button" aria-label="Limpar busca"
      onClick={() => { mudar(""); campo.current?.focus(); }}><Icone nome="fechar" tamanho={16} /></button>
      : <span><Icone nome="busca" tamanho={18} /></span>}
  </form>;
}

const emComum = (qtd: number) => qtd === 1 ? "1 amigo em comum" : qtd + " amigos em comum";
const tem = (pessoas: Pessoa[], p: Pessoa) => pessoas.some((x) => x.chave === p.chave);

function Identidade({ pessoa, sub, abrir }: { pessoa: Pessoa; sub?: string; abrir: () => void }) {
  return <button className={css.nome + " " + c.pessoa} onClick={abrir} aria-label={"Ver " + nome(pessoa)}>
    <Foto pessoa={pessoa} tamanho={44} />
    <span><strong>{nome(pessoa)}</strong>
      {sub ? <small>{sub}</small> : pessoa.nome && pessoa.usuario && <small>@{pessoa.usuario}</small>}
    </span>
  </button>;
}

function Controles({ pessoa, relacoes, grande }: { pessoa: Pessoa; relacoes: Relacoes; grande?: boolean }) {
  const { dados, selecionar, executar, ocupado } = relacoes;
  const { abrir } = useObras();
  const amigo = dados.amigos.find((p) => p.chave === pessoa.chave);
  if (amigo) return grande
    ? <button className="botao botao-principal" onClick={() => abrir({ tipo: "perfil", pessoa: amigo })}>Ver perfil</button>
    : <button className={css.quadrado} aria-label={"Gerenciar " + nome(pessoa)} onClick={() => selecionar(amigo)}><Icone nome="avancar" tamanho={16} /></button>;
  if (tem(dados.pedidos, pessoa)) return <div className={c.dupla}>
    <button className={css.enviar} disabled={ocupado} aria-label={"Aceitar " + nome(pessoa)} onClick={() => executar("aceitar", pessoa)}>Aceitar</button>
    <button className={css.quadrado} disabled={ocupado} aria-label={"Recusar " + nome(pessoa)} onClick={() => executar("recusar", pessoa)}>
      <Icone nome="fechar" tamanho={16} />
    </button>
  </div>;
  const enviado = tem(dados.solicitados, pessoa);
  const classe = grande ? "botao " + (enviado ? "botao-secundario" : "botao-principal") : enviado ? css.texto : css.escolha;
  return <button className={classe} disabled={ocupado} aria-label={(enviado ? "Cancelar pedido para " : "Adicionar ") + nome(pessoa)}
    onClick={() => executar(enviado ? "cancelar" : "pedir", pessoa)}>
    {!enviado && <Icone nome="mais" tamanho={14} />}{enviado ? grande ? "Cancelar pedido" : "Cancelar" : "Adicionar"}
  </button>;
}

export function Linhas({ pessoas, relacoes, contexto }: {
  pessoas: Sugestao[]; relacoes: Relacoes; contexto?: "sugestoes" | "busca";
}) {
  const { dados, selecionar } = relacoes;
  return pessoas.map((p) => {
    const sub = contexto === "sugestoes" && p.emComum ? emComum(p.emComum)
      : contexto === "busca" && tem(dados.amigos, p) ? "@" + p.usuario + " · Amigos"
      : contexto === "busca" && tem(dados.solicitados, p) ? "Pedido enviado" : undefined;
    return <div key={p.chave} className={c.linha}>
      <Identidade pessoa={p} sub={sub} abrir={() => selecionar(p)} />
      <Controles pessoa={p} relacoes={relacoes} />
    </div>;
  });
}

export function Pedidos({ relacoes }: { relacoes: Relacoes }) {
  const { dados } = relacoes;
  function grupo(titulo: string, pessoas: Pessoa[]) {
    return <section>
      <h3 className={css.etiqueta}>{titulo} · {pessoas.length}</h3>
      {pessoas.length ? <Linhas pessoas={pessoas} relacoes={relacoes} />
        : <p className={c.vazio}>Nenhum pedido {titulo === "Recebidos" ? "recebido" : "enviado"}.</p>}
    </section>;
  }
  return <>
    {grupo("Recebidos", dados.pedidos)}
    {grupo("Enviados", dados.solicitados)}
    <p className={c.dica}>{dados.preferencias.amigos
      ? "Após o aceite, seus amigos veem as novas atividades que você compartilhar."
      : "Sua atividade continua privada após o aceite."}</p>
  </>;
}

export function Detalhe({ pessoa, comuns, relacoes, voltar }: {
  pessoa: Pessoa; comuns: Pessoa[]; relacoes: Relacoes; voltar: () => void;
}) {
  const { abrir } = useObras();
  const { dados } = relacoes;
  const amigo = dados.amigos.find((p) => p.chave === pessoa.chave);
  const atual = amigo ?? pessoa;
  return <div className={[n.rolar, c.rolar, c.ficha].join(" ")}>
    <div className={c.ident}>
      <Foto pessoa={atual} tamanho={68} /><strong>{nome(atual)}</strong>
      {atual.usuario && atual.nome && <small>@{atual.usuario}</small>}
      <Controles pessoa={atual} relacoes={relacoes} grande />
    </div>
    {amigo && <button className={css.linhaLink + " w-full"} onClick={() => abrir({ tipo: "escolher", pessoa: amigo })}>
      Indicar uma obra <Icone nome="envelope" tamanho={17} />
    </button>}
    {comuns.length > 0 && <section>
      <h3 className={css.etiqueta}>{emComum(comuns.length)}</h3>
      {comuns.map((p) => <div key={p.chave} className={c.linha}>
        <Identidade pessoa={p} abrir={() => abrir({ tipo: "perfil", pessoa: p })} />
        <Icone nome="avancar" tamanho={16} />
      </div>)}
    </section>}
    <div className={n.entreN + " " + c.gerencia}>
      {amigo && <button className={css.texto} onClick={() => { voltar(); abrir({ tipo: "remover", pessoa: amigo }); }}>Desfazer amizade</button>}
      {mostraFoto(atual) && <button className={css.texto} onClick={() => { voltar(); abrir({ tipo: "denunciar-foto", pessoa: atual }); }}>Denunciar foto</button>}
      <button className={css.texto} onClick={() => { voltar(); abrir({ tipo: "bloquear", pessoa: atual }); }}>Bloquear</button>
    </div>
  </div>;
}

export function Vazio({ busca, amigos, limpar }: { busca: boolean; amigos: boolean; limpar: () => void }) {
  return <div className={n.nada + " " + c.nada}>
    <Icone nome={busca ? "busca" : "grupo"} tamanho={28} />
    <strong>{busca ? "Ninguém por aqui" : "Sua lista está vazia"}</strong>
    <span>{busca ? "Confira o nome ou o @usuário." : "Encontre alguém para começar."}</span>
    <button className={css.escolha} onClick={limpar}>{amigos ? "Descobrir pessoas" : "Limpar busca"}</button>
  </div>;
}
