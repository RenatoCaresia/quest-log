import { useLayoutEffect, useRef, useState } from "react";
import { Icone } from "@/components/Icone";
import { Foto } from "./Obras";
import { Contexto, curto } from "./ListaDeAvisos";
import { nome } from "./tipos";
import { tempo, type Conversa, type Gravar, type Mensagem } from "./central";
import css from "./Social.module.css";
import c from "./Notificacoes.module.css";

export type Rascunho = { texto: string; spoiler: boolean; para?: string };

function Fala({ evento, mensagem: m, pai, agora, responder, gravar, ocupado }: {
  evento: string; mensagem: Mensagem; pai?: Mensagem; agora: string; responder: () => void; gravar: Gravar; ocupado: boolean;
}) {
  const [aberto, revelar] = useState(false);
  const [excluir, confirmar] = useState(false);
  return <article className={c.falaN}>
    <Foto pessoa={m.autor} tamanho={36} />
    <div className={c.mioloN}>
      <div className={c.autorN}><strong>{m.meu ? "Você" : nome(m.autor)}</strong><small>{tempo(m.quando, agora)}</small></div>
      {pai && <small>Em resposta a {pai.meu ? "você" : curto(pai.autor)}</small>}
      {m.spoiler && <button className={c.linkN} aria-expanded={aberto} onClick={() => revelar(!aberto)}>
        <Icone nome="cadeado" tamanho={14} />{aberto ? "Ocultar spoiler" : "Mostrar spoiler"}
      </button>}
      {(!m.spoiler || aberto) && <p>{m.texto}</p>}
      <div className={c.botoesN}>
        {m.meu ? excluir ? <>
          <button className={c.linkN} onClick={() => confirmar(false)}>Cancelar</button>
          <button className={c.linkN} disabled={ocupado} onClick={() => gravar({ tipo: "excluir", alvo: m.id })}>Confirmar exclusão</button>
        </> : <button className={c.linkN} onClick={() => confirmar(true)}>Excluir</button> : <>
          <button className={c.linkN} onClick={responder}>Responder</button>
          <button className={c.icbtn + " " + c.gostar} aria-label={m.gostei ? "Descurtir comentário" : "Curtir comentário"}
            aria-pressed={m.gostei} disabled={ocupado} onClick={() => gravar({ tipo: m.gostei ? "desgostar" : "gostar", alvo: evento, comentario: m.id })}>
            <Icone nome="coracao" tamanho={16} />
          </button>
        </>}
      </div>
    </div>
  </article>;
}

export function ConversaDaAtividade({ conversa, agora, curtidas, silenciada, rascunho, alterar, gravar, ocupado }: {
  conversa: Conversa; agora: string; curtidas: boolean; silenciada: boolean; rascunho: Rascunho;
  alterar: (valor: Rascunho) => void; gravar: Gravar; ocupado: boolean;
}) {
  const [mostrar, expandir] = useState(curtidas);
  const rolar = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLTextAreaElement>(null);
  const { id, curtiram, respostas } = conversa;
  const porId = new Map(respostas.map((m) => [m.id, m]));
  const { texto, spoiler, para } = rascunho;
  const destino = para ? porId.get(para) : null;
  const ultima = respostas.at(-1);
  const seguir = useRef(!curtidas);

  useLayoutEffect(() => {
    const area = rolar.current;
    if (area && (seguir.current || ultima?.meu)) area.scrollTop = area.scrollHeight;
  }, [ultima?.id, ultima?.meu]);

  return <>
    <Contexto obra={conversa.obra} titulo={conversa.titulo}
      sub={(conversa.minha ? "Você" : curto(conversa.autor)) + " " + conversa.acao} />
    <div className={c.rolar + " " + c.falaLista} ref={rolar} onScroll={({ currentTarget: el }) => {
      seguir.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
    }}>
      <div className={c.entreN}>
        {curtiram.length ? <button className={c.linkN} aria-expanded={mostrar} onClick={() => expandir(!mostrar)}>
          <Icone nome="coracao" tamanho={16} />{curtiram.length + (curtiram.length === 1 ? " curtida" : " curtidas")}
          <Icone nome="abrir" tamanho={12} className={mostrar ? "rotate-180" : ""} />
        </button> : <small>{respostas.length === 1 ? "1 comentário" : respostas.length + " comentários"}</small>}
        <button className={c.linkN} aria-pressed={silenciada} disabled={ocupado}
          onClick={() => gravar({ tipo: silenciada ? "reativar" : "silenciar", alvo: id })}>
          <Icone nome="sino" tamanho={14} />{silenciada ? "Reativar avisos" : "Silenciar"}
        </button>
      </div>
      {mostrar && curtiram.length > 0 && <div className={c.listaLikes}>
        {curtiram.map((p) => <div key={p.chave}><Foto pessoa={p} tamanho={32} /><strong>{nome(p)}</strong></div>)}
      </div>}
      {!respostas.length && <div className={c.nada}>Seja o primeiro a comentar.</div>}
      {respostas.map((m) => <Fala key={m.id} evento={id} mensagem={m} pai={m.para ? porId.get(m.para) : undefined} agora={agora}
        gravar={gravar} ocupado={ocupado} responder={() => {
          alterar({ texto, spoiler: spoiler || m.spoiler, para: m.id });
          campo.current?.focus();
        }} />)}
    </div>
    <form className={c.escrever} onSubmit={async (e) => {
      e.preventDefault();
      if (!texto.trim() || ocupado) return;
      if (await gravar({ tipo: "responder", alvo: id, texto: texto.trim(), spoiler, para: destino?.id })) {
        alterar({ texto: "", spoiler: false });
        campo.current?.focus();
      }
    }}>
      {destino && <div className={c.entreN}>
        <small>Respondendo a {curto(destino.autor)}</small>
        <button type="button" className={c.icbtn} aria-label="Cancelar resposta" onClick={() => alterar({ texto, spoiler })}>
          <Icone nome="fechar" tamanho={14} />
        </button>
      </div>}
      <div className={c.caixaTexto}>
        <textarea ref={campo} rows={2} maxLength={500} placeholder={destino ? "Escreva sua resposta…" : "Escreva um comentário…"}
          aria-label="Escrever comentário" value={texto} readOnly={ocupado}
          onChange={(e) => alterar({ ...rascunho, texto: e.target.value })}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }} />
        <button aria-label="Enviar comentário" disabled={ocupado || !texto.trim()}><Icone nome="enviar" tamanho={18} /></button>
      </div>
      <div className={c.entreN}>
        <label className={css.check}><input type="checkbox" checked={spoiler} disabled={ocupado}
          onChange={(e) => alterar({ ...rascunho, spoiler: e.target.checked })} />Tem spoiler</label>
        <small>{texto.length > 399 ? texto.length + " / 500" : ""}</small>
      </div>
    </form>
  </>;
}
