"use client";

import { useContext, useEffect, useRef, useState } from "react";
import { EstrelaDaConquista } from "@/components/EstrelaDaConquista";
import { Icone } from "@/components/Icone";
import { tituloDoNivel } from "@/domain/progressao/nivel";
import { alturaDoTeclado } from "@/lib/navegacao/teclado";
import { Estrelas } from "../../backlog/Estrelas";
import { AbrirConversa } from "./Notificacoes";
import { Foto, Incluir, Linha, LinkDaObra, Nome, useObras } from "./Obras";
import { nome, type Acao, type Atividade, type Comentario } from "./tipos";
import css from "./Social.module.css";

export type Enviar = (acao: Acao, sucesso?: string, desfazer?: Acao) => Promise<boolean>;

function Resposta({ item, enviar }: { item: Comentario; enviar: Enviar }) {
  const [mostrar, abrir] = useState(false);
  return (
    <div className={css.resposta}>
      <div className={css.entre}>
        {item.meu ? (
          <span className={css.nome}><Foto pessoa={item.autor} tamanho={36} /><strong>Você</strong></span>
        ) : <Nome pessoa={item.autor} tamanho={36} />}
        {item.meu && <button className={css.texto} onClick={() => enviar({ tipo: "excluir", alvo: item.id })}>Excluir</button>}
      </div>
      <div className="ml-11">
        {item.spoiler && (
          <button className={css.texto} aria-expanded={mostrar} onClick={() => abrir(!mostrar)}>
            <Icone nome="cadeado" tamanho={16} />{mostrar ? "Ocultar spoiler" : "Mostrar spoiler"}
          </button>
        )}
        {(!item.spoiler || mostrar) && <p className={css.frase}>{item.texto}</p>}
      </div>
    </div>
  );
}

function Conversa({ post, enviar, mais }: Props) {
  const [texto, digitar] = useState("");
  const [spoiler, marcar] = useState(false);
  const [ocupado, aguardar] = useState(false);
  const campo = useRef<HTMLTextAreaElement>(null);

  // O teclado pode reduzir só a área visível. Reposiciona apenas ao escrever,
  // sem roubar a rolagem de quem está lendo outros comentários.
  useEffect(() => {
    const area = window.visualViewport;
    function ajustar() {
      if (!area || !campo.current || document.activeElement !== campo.current) return;
      const teclado = alturaDoTeclado(innerHeight, area.height, area.offsetTop);
      const base = area.height + area.offsetTop - (teclado ? 12 : innerWidth < 768 ? 176 : 12);
      const caixa = campo.current.form?.getBoundingClientRect();
      if (caixa && caixa.bottom > base) window.scrollBy(0, caixa.bottom - base);
    }
    const atual = campo.current;
    atual?.addEventListener("focus", ajustar);
    area?.addEventListener("resize", ajustar);
    return () => {
      atual?.removeEventListener("focus", ajustar);
      area?.removeEventListener("resize", ajustar);
    };
  }, []);

  return (
    <div className={css.conversa}>
      {post.total > post.respostas.length && <button className={css.texto} onClick={mais}>Comentários anteriores</button>}
      {post.respostas.map((r) => <Resposta key={r.id} item={r} enviar={enviar} />)}
      {post.total === 0 && <p className={css.detalhe}>Seja o primeiro a comentar.</p>}
      <form onSubmit={async (evento) => {
        evento.preventDefault();
        if (ocupado || !texto.trim()) return;
        aguardar(true);
        if (await enviar({ tipo: "comentar", alvo: post.id, texto: texto.trim(), spoiler })) {
          digitar("");
          marcar(false);
        }
        aguardar(false);
      }}>
        <textarea ref={campo} className={css.campo} aria-label="Escrever comentário" rows={2} maxLength={500} disabled={ocupado}
          placeholder="Escreva um comentário…" value={texto} onChange={(e) => digitar(e.target.value)} />
        <div className={css.entre}>
          <label className={css.check}><input type="checkbox" checked={spoiler} onChange={(e) => marcar(e.target.checked)} />Tem spoiler</label>
          <button className={css.enviar} disabled={ocupado || !texto.trim()}>{ocupado ? "Enviando…" : "Comentar"}</button>
        </div>
      </form>
    </div>
  );
}

function Vitoria({ post }: { post: Atividade }) {
  const { abrir } = useObras();
  if (post.nivel) {
    return (
      <button className={css.vitoria} onClick={() => abrir({ tipo: "perfil", pessoa: post.autor })}>
        <span className="nivel-do-inicio-numero">{post.nivel}</span>
        <span className={css.miolo}><span className={css.etiqueta}>Nível {post.nivel}</span><strong className={css.obraTitulo}>{tituloDoNivel(post.nivel)}</strong></span>
      </button>
    );
  }
  if (post.raridade) {
    const nomes = { incomum: "Incomum", rara: "Rara", epica: "Épica", lendaria: "Lendária" };
    return (
      <div className={css.vitoria} data-raridade={post.raridade}>
        <EstrelaDaConquista tamanho={52} raridade={post.raridade} />
        <div className={css.miolo}>
          <span className={css.etiqueta} style={{ color: "var(--cor-da-raridade)" }}>{nomes[post.raridade]}</span>
          <strong className={css.obraTitulo}>{post.titulo || "Conquista secreta"}</strong>
          {!post.titulo && <span className={css.detalhe}>O nome aparece quando você desbloquear.</span>}
        </div>
      </div>
    );
  }
  return (
    <div className={css.vitoria}>
      <div className={css.miolo}><span className={css.etiqueta}>Quest concluída</span><strong className={css.obraTitulo}>{post.titulo}</strong></div>
      <div className={css.mini}>{post.capas?.map((o) => <LinkDaObra key={o.id} obra={o} capa />)}</div>
    </div>
  );
}

type Props = { post: Atividade; enviar: Enviar; mais: () => void };
export function Publicacao({ post, enviar, mais }: Props) {
  const { abrir } = useObras();
  const conversar = useContext(AbrirConversa);
  const [aberto, alternar] = useState(false);
  const [intencao, curtir] = useState<boolean | null>(null);
  const curti = intencao ?? post.curti;
  const total = post.curtidas + Number(curti) - Number(post.curti);
  const obra = post.obra;
  return (
    <article className={css.post} aria-label={"Atividade de " + nome(post.autor)}>
      <div className={css.autor}>
        <Nome pessoa={post.autor} sub={post.acao} tamanho={48} />
        <small>{post.quando}</small>
        <button className={css.quadrado} aria-label={"Opções da atividade de " + nome(post.autor)} onClick={() => abrir({ tipo: "opcoes", post })}>
          <svg width="21" height="7" viewBox="0 0 21 7" fill="currentColor" aria-hidden="true">
            {[3, 10.5, 18].map((cx) => <circle key={cx} cx={cx} cy="3.5" r="2" />)}
          </svg>
        </button>
      </div>
      {obra ? (
        <Linha obra={obra}>
          {post.temporada != null && <span className={css.detalhe}>Temporada {post.temporada}</span>}
          {post.nota != null && <><span className="sr-only">{post.nota / 2} de 5 estrelas</span><Estrelas nota={post.nota} tamanho={18} /></>}
          <Incluir obra={obra} />
        </Linha>
      ) : <Vitoria post={post} />}
      <div className={css.acoes}>
        <button className={css.texto} aria-pressed={curti} aria-label={(curti ? "Descurtir" : "Curtir") + ", " + total + (total === 1 ? " curtida" : " curtidas")}
          disabled={intencao !== null} onClick={async () => {
            curtir(!curti);
            await enviar({ tipo: curti ? "descurtir" : "curtir", alvo: post.id });
            curtir(null);
          }}><Icone nome="coracao" tamanho={18} />{total}</button>
        <button className={css.texto} aria-expanded={conversar ? undefined : aberto} aria-haspopup={conversar ? "dialog" : undefined}
          onClick={() => conversar ? conversar(post.id) : alternar(!aberto)}>
          {post.total ? post.total + (post.total === 1 ? " comentário" : " comentários") : "Comentar"}
        </button>
        {obra && <button className={css.texto} onClick={() => abrir({ tipo: "indicar", obra })}><Icone nome="envelope" tamanho={16} />Indicar</button>}
      </div>
      {aberto && <Conversa post={post} enviar={enviar} mais={mais} />}
    </article>
  );
}
