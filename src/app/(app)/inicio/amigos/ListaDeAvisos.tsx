import { type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { esperarGravarAntesDeIr } from "@/lib/backlog/gravacoes";
import { Icone } from "@/components/Icone";
import { nomeDoStatus, statusPossiveis, type StatusDoItem } from "@/domain/backlog/status";
import { CapaVhs } from "../../busca/CapaVhs";
import { INFO_DAS_MIDIAS } from "../../busca/midias";
import { Foto, useObras, useStatus } from "./Obras";
import { nome, type Obra, type Pessoa } from "./tipos";
import { agrupar, categorias, tempo, type Aviso, type Categoria, type Central, type Gravar } from "./central";
import css from "./Social.module.css";
import c from "./Notificacoes.module.css";

const filtros = ["Todas", "Não lidas", "Conversas"] as const;
export type Filtro = typeof filtros[number];
const icones = {
  comentarios: "balao", respostas: "balao", curtidas: "coracao", pedidos: "perfil", aceite: "certo", indicacoes: "envelope", grupos: "quests",
} as const;
export const curto = (p: Pessoa) => nome(p).split(" ")[0];

function Capa({ obra }: { obra: Obra }) {
  return <span className={c.miniCapa} style={{ "--cor-da-midia": INFO_DAS_MIDIAS[obra.midia].cor } as CSSProperties}>
    <CapaVhs resultado={obra} naHora />
  </span>;
}

function Status({ obra }: { obra: Obra }) {
  const { backlog } = useObras();
  const status = useStatus(obra);
  if (!status) return <button className={c.addN} onClick={() => backlog.adicionar(obra)}>+ Adicionar</button>;
  if (status === "concluido") return <Link className={c.situacao} prefetch={false}
    href={"/backlog/" + encodeURIComponent(obra.id) + "?de=amigos"} onClick={(e) => esperarGravarAntesDeIr(e)}>
    <Icone nome="certo" tamanho={14} />Concluído
  </Link>;
  const rotulo = (s: StatusDoItem) => s === "quero" ? "Na lista" : nomeDoStatus(s, obra.midia);
  const destinos = statusPossiveis(status);
  return <div className={c.situacao}>
    {rotulo(status)}<Icone nome="abrir" tamanho={14} />
    <select aria-label="Mudar status" value={status} onChange={(e) => {
      const para = destinos.find((s) => s === e.target.value);
      if (para) backlog.trocar(obra, status, para);
    }}>
      {[status, ...destinos].map((s) => <option key={s} value={s}>{rotulo(s)}</option>)}
    </select>
  </div>;
}

export function Contexto({ obra, titulo, sub }: { obra: Obra | null; titulo: string; sub: string }) {
  return <div className={c.obraN}>
    {obra && <Capa obra={obra} />}
    <span className={c.mioloN}><strong>{titulo}</strong><small>{sub}</small></span>
    {obra && <Status obra={obra} />}
  </div>;
}

function Rotulo({ aviso }: { aviso: Aviso }) {
  const { quem, tipo, evento, indicacao } = aviso;
  const plural = quem.length > 1;
  const nomes = quem.length === 2 ? curto(quem[0]) + " e " + curto(quem[1])
    : plural ? curto(quem[0]) + " e mais " + (quem.length - 1) : nome(quem[0]);
  const texto = {
    comentarios: plural ? "comentaram em" : "comentou em",
    curtidas: plural ? "curtiram sua atividade em" : "curtiu sua atividade em",
    respostas: plural ? "responderam a você em" : "respondeu a você em",
    pedidos: "quer ser seu amigo",
    aceite: "aceitou seu pedido de amizade",
    indicacoes: "indicou",
    grupos: "na quest",
  };
  if (aviso.grupo && aviso.assunto) {
    const frase = {
      convite: "convidou você para", aceite: "aceitou o convite de", inicio: "iniciou",
      conversa: "escreveu em", conclusao: "Quest concluída",
    };
    return <span>{aviso.assunto !== "conclusao" && <strong>{nomes} </strong>}
      {frase[aviso.assunto]} <strong>{aviso.nome}</strong></span>;
  }
  return <span><strong>{nomes}</strong> {texto[tipo]} <strong>{evento?.titulo ?? indicacao?.obra.titulo}</strong></span>;
}

function Linha({ pessoa, tipo, hora, lida, obra, abrir, children }: {
  pessoa: Pessoa; tipo: Categoria; hora: string; lida: boolean; obra?: Obra | null; abrir: () => void; children: ReactNode;
}) {
  const ico = icones[tipo];
  return <button className={c.linhaN} onClick={abrir}>
    <span className={c.pic}><Foto pessoa={pessoa} tamanho={44} /><i data-ico={ico}><Icone nome={ico} tamanho={13} /></i></span>
    <span className={c.mioloN}>
      {!lida && <span className="sr-only">Não lida. </span>}
      {children}
      <small>{!lida && <i className={c.led} />}{hora}</small>
    </span>
    {obra ? <Capa obra={obra} /> : <Icone nome="avancar" tamanho={16} />}
  </button>;
}

type Acoes = { dados: Central; gravar: Gravar; ocupado: boolean };
export function ListaDeAvisos({ dados, filtro, trocar, abrir, conversar, gravar, ocupado }: Acoes & {
  filtro: Filtro; trocar: (f: Filtro) => void; abrir: (a: Aviso) => void; conversar: (id: string) => void;
}) {
  const pendentes = dados.avisos.filter((n) => !n.lida);
  const lista = filtro === "Não lidas" ? pendentes : dados.avisos;
  const conversas = filtro === "Conversas";
  const grupo = agrupar(dados.agora, dados.fuso);
  return <>
    <div className={c.abasN + " " + css.filtros} role="group" aria-label="Filtrar notificações">
      {filtros.map((f) => <button key={f} aria-pressed={f === filtro} onClick={() => trocar(f)}>
        {f}{f === "Não lidas" && pendentes.length > 0 && <span className={c.qt}>{pendentes.length}</span>}
      </button>)}
    </div>
    <div className={c.rolar} key={filtro} data-lista>
      {!(conversas ? dados.conversas : lista).length && <div className={c.nada}>
        <Icone nome={conversas ? "balao" : "certo"} tamanho={28} />
        <strong>{conversas ? "Nenhuma conversa ainda" : filtro === "Não lidas" ? "Tudo em dia!" : "Nenhuma notificação"}</strong>
        <span>{conversas ? "Comente em uma atividade para começar." : "As novidades dos seus amigos aparecem aqui."}</span>
      </div>}
      {conversas ? dados.conversas.map(({ evento, autor, meu, texto, quando }) =>
        <Linha key={evento.id} pessoa={autor} obra={evento.obra} tipo="comentarios" abrir={() => conversar(evento.id)}
          lida={!pendentes.some((n) => n.evento?.id === evento.id)}
          hora={tempo(quando, dados.agora) + (dados.silencios.some((e) => e.id === evento.id) ? " · Silenciada" : "")}>
          <strong>{evento.titulo}</strong><span className={c.elipse}>{meu ? "Você" : curto(autor)} · {texto}</span>
        </Linha>
      ) : lista.map((n, i) => <div key={n.id}>
        {(!i || grupo(lista[i - 1].quando) !== grupo(n.quando)) && <div className={c.grupoN}>{grupo(n.quando)}</div>}
        <Linha pessoa={n.quem[0]} tipo={n.tipo} abrir={() => abrir(n)} hora={tempo(n.quando, dados.agora)}
          lida={n.lida} obra={n.evento?.obra ?? n.indicacao?.obra}><Rotulo aviso={n} /></Linha>
      </div>)}
    </div>
    {!conversas && <div className={c.rodN}>
      <button className={"botao botao-principal " + c.marcar} disabled={ocupado || !pendentes.length}
        onClick={() => gravar({ tipo: "ler_avisos", ate: dados.agora })}>
        <Icone nome="certo" tamanho={16} />{pendentes.length ? "Marcar todas como lidas" : "Tudo lido"}
      </button>
    </div>}
  </>;
}

export function Preferencias({ dados, gravar, ocupado }: Acoes) {
  return <div className={c.rolar + " " + c.ajustesN}>
    <p>Escolha o que aparece no sino da aba Amigos.</p>
    {(Object.keys(categorias) as Categoria[]).map((chave) => <label key={chave}>{categorias[chave]}
      <input role="switch" type="checkbox" disabled={ocupado} checked={dados.config[chave] !== false}
        onChange={(e) => gravar({ tipo: "preferencia_aviso", chave, ativa: e.target.checked })} />
    </label>)}
    <p>Desativar um aviso mantém as conversas disponíveis.</p>
    {!!dados.silencios.length && <>
      <div className={c.grupoN}>Conversas silenciadas</div>
      {dados.silencios.map((e) => <button className={c.linhaPref} key={e.id} disabled={ocupado}
        onClick={() => gravar({ tipo: "reativar", alvo: e.id })}>{e.titulo} <b>Reativar</b></button>)}
    </>}
  </div>;
}

export function Detalhe({ aviso, gravar, ocupado }: { aviso: Aviso; gravar: Gravar; ocupado: boolean }) {
  const pessoa = aviso.quem[0];
  const indicacao = aviso.indicacao;
  return <div className={c.rolar + " " + c.detalheN}>
    <Foto pessoa={pessoa} tamanho={68} /><strong>{nome(pessoa)}</strong>
    {pessoa.usuario && pessoa.nome && <span>@{pessoa.usuario}</span>}
    {indicacao ? <>
      {indicacao.texto && <p>“{indicacao.texto}”</p>}
      <Contexto obra={indicacao.obra} titulo={indicacao.obra.titulo} sub={[indicacao.obra.autoria, indicacao.obra.ano].filter(Boolean).join(" · ")} />
    </> : aviso.tipo === "pedidos" ? <>
      <p>Quer ser seu amigo no Quest Log.</p>
      <div className={c.botoesN}>
        <button className="botao botao-secundario" disabled={ocupado} onClick={() => gravar({ tipo: "recusar", alvo: pessoa.chave })}>Recusar</button>
        <button className="botao botao-principal" disabled={ocupado} onClick={() => gravar({ tipo: "aceitar", alvo: pessoa.chave })}>Aceitar</button>
      </div>
      <small>Após o aceite, valem suas preferências de compartilhamento.</small>
    </> : <p role="status">Vocês são amigos.</p>}
  </div>;
}
