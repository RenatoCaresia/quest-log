"use client";
import { useState, useRef, useEffect, createContext, useContext } from "react";
import Image from "next/image";
import { Icone as I } from "@/components/Icone";
import { QuemVe } from "@/components/QuemVe";
import { Cartao } from "@/app/(app)/perfil/Cartao";
import { marcarFavoritoDoItem } from "@/lib/backlog/acoes";
import { agir, ler } from "./acoes";
import { Compartilhar, Heart, Icon, Janela, Mensagem, Pen, Pessoa, Selector, Star, dec, num } from "./Pecas";
import { MeuCartao } from "./MeuCartao";
import type { Acao, Consulta, Conversa, Filtro, Linha, Mural, Visita, Pagina } from "./tipos";
import { chaveDoRascunho, guardar, recuperar, type Rascunho } from "./rascunho";
import "./avaliacoes.css";

type Obra = { id: string; titulo: string; capa: string | null };
type Destino = { perfil?: string; conversa?: string; escrever?: boolean };
type Tela =
  | { tipo: "perfil"; id: string }
  | { tipo: "conversa"; id: string }
  | { tipo: "escrever" | "notas" | "cartao" }
  | { tipo: "entrar"; escrever?: boolean }
  | { tipo: "opcoes" | "excluir" | "denunciar"; linha: Linha }
  | { tipo: "compartilhar"; caminho: string; titulo: string };
type Props = {
  obra: Obra;
  conta?: string;
  favorito?: boolean;
  inicial?: Destino;
  mural: Mural | null;
  /** A ficha concluída já tem o "Compartilhar" dela, com a imagem e o link. */
  semCompartilhar?: boolean;
};
type Controles = Props & {
  entrou: boolean;
  abrir: (t: Tela) => void;
  fechar: () => void;
  salvar: (acao: Acao, mensagem: string, apos?: () => void) => Promise<boolean>;
  ocupado: boolean;
  versao: number;
  avisar: (t: string) => void;
};
const Contexto = createContext<Controles | null>(null);
function usePainel() {
  return useContext(Contexto)!;
}
const indisponivel = "Não foi possível carregar agora. Tente novamente.";
function link(obra: string, tipo?: "perfil" | "avaliacao", id?: string) {
  return "/obra/" + encodeURIComponent(obra) + (tipo && id ? "?" + tipo + "=" + encodeURIComponent(id) : "");
}

// Cada aba ou janela mantém a própria posição. Uma resposta antiga nunca substitui uma consulta nova.
function usePaginas<T extends Pagina>(pedido: Consulta, inicio: T | null, versao: number) {
  const { obra, perfil, conversa, filtro } = pedido;
  const [estado, set] = useState<{ dados: T | null; falha: boolean; pagina: number; esperando: boolean }>({
    dados: inicio,
    falha: false,
    pagina: 0,
    esperando: !inicio,
  });
  const [tentativa, repetir] = useState(0);
  const primeira = useRef(!!inicio);
  useEffect(() => {
    if (primeira.current && tentativa === 0) return;
    let viva = true;
    ler({ obra, perfil, conversa, filtro })
      .then((r) => {
        if (viva) set({ dados: r as T | null, falha: !r, pagina: 0, esperando: false });
      })
      .catch(() => {
        if (viva) set({ dados: null, falha: true, pagina: 0, esperando: false });
      });
    return () => {
      viva = false;
    };
  }, [obra, perfil, conversa, filtro, versao, tentativa]);
  async function mais() {
    if (estado.esperando) return;
    set({ ...estado, esperando: true });
    const proxima = await ler({ ...pedido, pagina: estado.pagina + 1 }).catch(() => null);
    if (!proxima || !estado.dados) {
      set({ ...estado, falha: true, esperando: false });
      return;
    }
    const todas = new Map([...estado.dados.itens, ...proxima.itens].map((p) => [p.id, p]));
    set({
      dados: { ...estado.dados, itens: Array.from(todas.values()), mais: proxima.mais },
      pagina: estado.pagina + 1,
      esperando: false,
      falha: false,
    });
  }
  const aviso = estado.falha ? (
    <div role="alert" className="hint">
      {indisponivel}
      <button className="minor" onClick={() => repetir((t) => t + 1)}>
        Tentar novamente
      </button>
    </div>
  ) : estado.esperando ? (
    <p role="status" className="hint">
      Carregando…
    </p>
  ) : null;
  return {
    dados: estado.dados,
    aviso,
    mais: (rotulo: string) =>
      estado.dados?.mais ? (
        <button className="more botao botao-secundario" disabled={estado.esperando} onClick={mais}>
          {rotulo}
          <I nome="abrir" tamanho={16} />
        </button>
      ) : null,
  };
}
function Editor({ titulo, sair, voltar, aviso, conta }: {
  conta: string; titulo: string; sair: () => void; voltar?: () => void; aviso: string;
}) {
  const { mural, obra, favorito, salvar, ocupado, avisar, abrir } = usePainel();
  const minha = mural?.minha;
  const chave = chaveDoRascunho(conta, obra.id, minha?.id);
  const original = { texto: minha?.texto ?? "", nota: minha?.nota ?? 0, spoiler: !!minha?.spoiler };
  const [recuperado] = useState(() => recuperar(chave));
  const [dados, atualizar] = useState<Rascunho>(recuperado ?? original);
  const [guardado, gravado] = useState(!!recuperado);
  const [saida, confirmar] = useState<"voltar" | "sair" | null>(null);
  const { texto, nota, spoiler } = dados;
  const gostei = dados.gostei ?? !!favorito;

  function mudou(r: Rascunho) {
    return r.texto !== original.texto || r.nota !== original.nota || r.spoiler !== original.spoiler ||
      (favorito !== undefined && r.gostei !== undefined && r.gostei !== favorito);
  }
  const alterado = mudou(dados);

  function mudar(parte: Partial<Rascunho>) {
    const novo = { ...dados, ...parte };
    atualizar(novo);
    gravado(guardar(chave, mudou(novo) ? novo : null));
  }

  function fechar() {
    if (saida === "voltar" && voltar) voltar();
    else sair();
  }

  function pedirSaida(destino: "sair" | "voltar") {
    if (ocupado) return;
    if (alterado) confirmar(destino);
    else if (destino === "voltar" && voltar) voltar();
    else sair();
  }

  return (
    <>
      <Janela title={titulo} toast={aviso}
        exit={() => pedirSaida("sair")}
        back={voltar && (() => pedirSaida("voltar"))}>
        <form
          className="stack"
          inert={ocupado}
          onSubmit={async (e) => {
            e.preventDefault();
            if (!texto.trim() && !nota) return;
            const ok = await salvar(
              {
                tipo: "publicar",
                alvo: minha?.id,
                obra: obra.id,
                titulo: obra.titulo,
                capa: obra.capa,
                nota: nota || null,
                texto: texto.trim(),
                spoiler,
              },
              minha ? "Avaliação atualizada" : "Avaliação publicada",
              () => guardar(chave, null),
            );
            if (ok && favorito !== undefined && favorito !== gostei) {
              const resultado = await marcarFavoritoDoItem(obra.id, gostei).catch(() => ({ erro: true }));
              if (resultado.erro) avisar("Avaliação salva. Não foi possível atualizar o favorito.");
            }
          }}
        >
          {alterado && <p className="hint" role="status">
            {!guardado ? "Não foi possível guardar nesta aba. Mantenha o editor aberto." :
              recuperado ? "Rascunho recuperado nesta aba." : "Rascunho salvo nesta aba."}
          </p>}
          <div className="titleRow">
            {obra.capa && <Image unoptimized width={42} height={63} src={obra.capa} alt="" />}
            <div>
              <strong>{obra.titulo}</strong>
              <div className="hint">Avaliação pública</div>
            </div>
            {favorito !== undefined && (
              <div className="push">
                <Icon
                  label={gostei ? "Remover dos favoritos" : "Adicionar aos favoritos"}
                  aria-pressed={gostei}
                  onClick={() => mudar({ gostei: !gostei })}
                >
                  <Heart on={gostei} />
                </Icon>
              </div>
            )}
          </div>
          <div>
            <strong>Sua nota pública</strong>
            <Selector rating={nota} rate={(nota) => mudar({ nota })} />
          </div>
          <label>
            Sua opinião
            <textarea
              value={texto}
              maxLength={2500}
              rows={4}
              placeholder="O que ficou com você?"
              onChange={(e) => mudar({ texto: e.target.value })}
            />
            <small className="count">{texto.length} / 2.500</small>
          </label>
          <label className="check">
            <input type="checkbox" checked={spoiler} onChange={(e) => mudar({ spoiler: e.target.checked })} />
            Contém spoiler
          </label>
          <section className="quem" aria-label="Quem vê o quê">
            <div className="split">
              <strong>Quem vê o quê</strong>
              <button type="button" className="minor" onClick={() => abrir({ tipo: "cartao" })}>
                Ver meu cartão
                <I nome="avancar" tamanho={14} />
              </button>
            </div>
            <QuemVe
              ve={{
                todos: <p><strong>Qualquer pessoa</strong>, mesmo sem conta, lê esta avaliação e vê o seu cartão.</p>,
                amigos: <p><strong>Seus amigos</strong> veem as notas e as conclusões que você deixou em Privacidade.</p>,
                eu: <p><strong>Só você</strong> lê o seu diário.</p>,
              }}
            />
          </section>
          <button className="botao botao-principal" disabled={ocupado || (!nota && !texto.trim())}>
            {minha ? "Salvar alterações" : "Publicar avaliação"}
          </button>
        </form>
      </Janela>
      {saida && (
        <Janela title={guardado ? "Guardar rascunho?" : "Descartar alterações?"} toast="" exit={() => confirmar(null)}>
          <div className="stack">
            <p className="hint">{guardado
              ? "Você pode retomar a avaliação nesta aba. Fechar a aba apaga o rascunho."
              : "Não foi possível guardar o rascunho nesta aba. Se sair, você perde as alterações."}</p>
            <button className="botao botao-principal" onClick={() => confirmar(null)}>Continuar escrevendo</button>
            {guardado && <button className="botao botao-secundario" onClick={fechar}>Guardar nesta aba</button>}
            <button className="minor" onClick={() => { guardar(chave, null); fechar(); }}>Descartar rascunho</button>
          </div>
        </Janela>
      )}
    </>
  );
}
function Curtir({ p }: { p: Linha }) {
  const { salvar, ocupado, entrou } = usePainel();
  return (
    <button
      disabled={ocupado}
      aria-label={(p.curti ? "Descurtir" : "Curtir") + ", " + num(p.curtidas)}
      aria-pressed={p.curti}
      onClick={() => salvar({ tipo: "curtir", alvo: p.id, valor: !p.curti }, "")}
    >
      <Heart small on={entrou && p.curti} />
      {num(p.curtidas)}
    </button>
  );
}
function Publicacao({ p, naConversa = false }: { p: Linha; naConversa?: boolean }) {
  const { abrir, obra } = usePainel();
  return (
    <article className="post" aria-label={"Avaliação de " + p.autor.nome}>
      <div className="line">
        <Pessoa autor={p.autor} data={p.criado} abrir={() => abrir({ tipo: "perfil", id: p.autor.id })} />
        <div className="row push">
          {!!p.nota && <Star n={p.nota} size={17} />}
          <Icon label="Opções da avaliação" onClick={() => abrir({ tipo: "opcoes", linha: p })}>
            <b className="dots">•••</b>
          </Icon>
        </div>
      </div>
      <div className="bodyPost">
        <Mensagem post={p} key={String(p.spoiler) + p.texto} />
        <div className="actions">
          <Curtir p={p} />
          <button
            aria-label={(p.comentarios ? p.comentarios + " comentários" : "Comentar") + " · " + p.autor.nome}
            onClick={() =>
              naConversa ? document.getElementById("resposta-publica")?.focus() : abrir({ tipo: "conversa", id: p.id })
            }
          >
            <I nome="balao" tamanho={16} />
            {p.comentarios || "Comentar"}
          </button>
          <button
            aria-label="Compartilhar avaliação"
            onClick={() =>
              abrir({
                tipo: "compartilhar",
                caminho: link(obra.id, "avaliacao", p.id),
                titulo: "Avaliação de " + p.autor.nome + " · " + obra.titulo,
              })
            }
          >
            <I nome="compartilhar" tamanho={17} />
          </button>
          {p.autor.meu && (
            <button className="push" aria-label="Editar avaliação" onClick={() => abrir({ tipo: "escrever" })}>
              <Pen />
              Editar
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
function Lista({ filtro }: { filtro: Filtro }) {
  const { mural, obra, versao } = usePainel();
  const { dados, aviso, mais } = usePaginas<Mural>(
    { obra: obra.id, filtro },
    filtro === "Todas" ? mural : null,
    versao,
  );
  return (
    <>
      {aviso}
      {dados?.itens.length === 0 && (
        <p className="empty">
          {filtro === "Amigos"
            ? "Nenhum amigo avaliou esta obra ainda."
            : "Ainda não há avaliações. Que tal publicar a primeira?"}
        </p>
      )}
      {dados?.itens.map((p, i) => (
        <div key={p.id}>
          {filtro === "Todas" && i > 0 && dados.itens[i - 1].autor.amigo && !p.autor.amigo && (
            <h3 className="sub">Populares na comunidade</h3>
          )}
          <Publicacao p={p} />
        </div>
      ))}
      {mais("Ver mais avaliações")}
    </>
  );
}
function ConversaAberta({ id }: { id: string }) {
  const { obra, versao, salvar, abrir, ocupado, entrou } = usePainel();
  const { dados, aviso, mais } = usePaginas<Conversa>({ obra: obra.id, conversa: id }, null, versao);
  const [texto, escrever] = useState(""),
    [spoiler, marcar] = useState(false),
    [edicao, editar] = useState<string | null>(null);
  const campo = useRef<HTMLTextAreaElement>(null);
  function preparar(texto = "", spoiler = false, edicao: string | null = null) {
    escrever(texto);
    marcar(spoiler);
    editar(edicao);
    if (texto) campo.current?.focus();
  }
  if (!dados) return aviso;
  return (
    <>
      <Publicacao p={dados.conversa} naConversa />
      <h3 className="sub">Comentários ({dados.conversa.comentarios})</h3>
      {entrou ? (
        <form
          className="stack respond"
          onSubmit={(e) => {
            e.preventDefault();
            if (texto.trim())
              void salvar(
                { tipo: edicao ? "editar" : "comentar", alvo: edicao || id, texto: texto.trim(), spoiler },
                edicao ? "Comentário atualizado" : "Comentário publicado",
                () => preparar(),
              );
          }}
        >
          <textarea
            id="resposta-publica"
            ref={campo}
            placeholder="Escreva um comentário público…"
            aria-label="Comentário público"
            rows={2}
            maxLength={1200}
            value={texto}
            onChange={(e) => escrever(e.target.value)}
          />
          <p className="hint">Seu comentário e seu cartão com nome, @, biografia e nível serão públicos.</p>
          <div className="split">
            <label className="check">
              <input type="checkbox" checked={spoiler} onChange={(e) => marcar(e.target.checked)} />
              Spoiler
            </label>
            <button className="status" disabled={ocupado || !texto.trim()}>
              <I nome="enviar" tamanho={15} />
              {edicao ? "Salvar" : "Enviar"}
            </button>
          </div>
          {edicao && (
            <button type="button" onClick={() => preparar()}>
              Cancelar edição
            </button>
          )}
        </form>
      ) : (
        <button className="minor" id="resposta-publica" onClick={() => abrir({ tipo: "entrar" })}>
          Entrar para comentar
        </button>
      )}
      {dados.itens.map((r) => (
        <div className="reply" key={r.id}>
          <Pessoa autor={r.autor} data={r.criado} abrir={() => abrir({ tipo: "perfil", id: r.autor.id })} />
          <Mensagem key={r.texto + String(r.spoiler)} post={r} reply />
          <div className="actions">
            <Curtir p={r} />
            {r.autor.meu ? (
              <>
                <button onClick={() => preparar(r.texto, r.spoiler, r.id)}>Editar</button>
                <button
                  onClick={() => {
                    if (edicao === r.id) preparar();
                    abrir({ tipo: "excluir", linha: r });
                  }}
                >
                  Excluir
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() =>
                    entrou
                      ? preparar(r.autor.usuario ? "@" + r.autor.usuario + " " : r.autor.nome + ", ", r.spoiler)
                      : abrir({ tipo: "entrar" })
                  }
                >
                  Responder
                </button>
                <button onClick={() => abrir({ tipo: "denunciar", linha: r })}>Denunciar</button>
              </>
            )}
          </div>
        </div>
      ))}
      {aviso}
      {mais("Mais comentários")}
    </>
  );
}
function Perfil({ id }: { id: string }) {
  const { obra, abrir, versao } = usePainel();
  const { dados, aviso, mais } = usePaginas<Visita>({ obra: obra.id, perfil: id }, null, versao);
  if (!dados) return aviso;
  const u = dados.perfil;
  return (
    <>
      <Cartao
        cartao={{ ...u, imagemDoAvatar: null, imagemDoFundo: null }}
        inicialDoEmail={u.nome[0]}
        xp={u.xp}
        previa
        desde={null}
      />
      <p className="mobileBio">{u.biografia}</p>
      <div className="split">
        <p className="hint">{u.amigo ? "Amizade confirmada" : "Perfil público"}</p>
        <button
          className="minor"
          onClick={() =>
            abrir({ tipo: "compartilhar", caminho: link(obra.id, "perfil", id), titulo: "Perfil de " + u.nome })
          }
        >
          <I nome="compartilhar" tamanho={17} />
          Compartilhar perfil
        </button>
      </div>
      <h3 className="sub">Avaliações públicas</h3>
      {!dados.itens.length && <p className="hint">Nenhuma avaliação publicada ainda.</p>}
      {dados.itens.map((p) => (
        <a className="profileWork" key={p.id} href={link(p.obra, "avaliacao", p.id)}>
          {p.capa && <Image unoptimized width={55} height={83} src={p.capa} alt="" />}
          <span>
            <strong>{p.titulo}</strong>
            {!!p.nota && <Star n={p.nota} />}
            <span className="snippet">{p.spoiler ? "Contém spoiler" : p.texto || "Ver avaliação"}</span>
          </span>
          <I nome="avancar" tamanho={16} />
        </a>
      ))}
      {aviso}
      {mais("Mais avaliações")}
    </>
  );
}
function Folha({ tela, conversa }: { tela: Tela; conversa?: string }) {
  const { abrir, fechar, obra, salvar, mural, ocupado } = usePainel();
  switch (tela.tipo) {
    case "perfil":
      return <Perfil id={tela.id} />;
    case "conversa":
      return <ConversaAberta id={tela.id} />;
    case "cartao":
      return <MeuCartao />;
    case "compartilhar":
      return <Compartilhar {...tela} />;
    case "entrar":
      return (
        <>
          <p>Entre na sua conta para publicar e interagir com a comunidade.</p>
          <a
            className="botao botao-principal"
            href={"/entrar?proximo=" + encodeURIComponent(tela.escrever
              ? link(obra.id) + "?escrever=1"
              : link(obra.id, conversa ? "avaliacao" : undefined, conversa))}
          >
            Entrar no Quest Log
          </a>
        </>
      );
    case "notas": {
      const valores = mural?.histograma ?? [];
      return (
        <>
          <p>{obra.titulo}</p>
          {valores.map((n, i) => (
            <div className="hist" key={i}>
              <span>{5 - i} ★</span>
              <span>
                <i style={{ width: (n / Math.max(...valores, 1)) * 100 + "%" }} />
              </span>
              <span>{num(n)}</span>
            </div>
          ))}
          <p className="hint">
            Somente as notas públicas do Quest Log. Cada faixa inclui a meia estrela anterior. A nota do catálogo
            aparece separadamente.
          </p>
        </>
      );
    }
    case "opcoes": {
      const p = tela.linha;
      return (
        <div className="stack menuOpts">
          <button onClick={() => abrir({ tipo: "perfil", id: p.autor.id })}>
            <I nome="perfil" />
            Ver perfil de {p.autor.nome}
          </button>
          {!conversa && (
            <button onClick={() => abrir({ tipo: "conversa", id: p.id })}>
              <I nome="balao" />
              Abrir conversa
            </button>
          )}
          {p.autor.meu ? (
            <>
              <button onClick={() => abrir({ tipo: "escrever" })}>
                <Pen />
                Editar avaliação
              </button>
              <button onClick={() => abrir({ tipo: "excluir", linha: p })}>Excluir avaliação</button>
            </>
          ) : (
            <button onClick={() => abrir({ tipo: "denunciar", linha: p })}>
              <I nome="alerta" />
              Denunciar avaliação
            </button>
          )}
        </div>
      );
    }
    case "excluir":
      return (
        <>
          <p>
            {conversa && tela.linha.id !== conversa
              ? "Este comentário será removido da conversa."
              : "Sua avaliação e os comentários dela serão removidos. Seu diário não muda."}
          </p>
          <button
            disabled={ocupado}
            className="botao botao-principal"
            onClick={() => salvar({ tipo: "excluir", alvo: tela.linha.id }, "Exclusão concluída")}
          >
            Confirmar exclusão
          </button>
          <button className="minor center" onClick={fechar}>
            Cancelar
          </button>
        </>
      );
    case "denunciar":
      return (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            void salvar(
              { tipo: "denunciar", alvo: tela.linha.id, motivo: String(new FormData(e.currentTarget).get("motivo")) },
              "Denúncia registrada. Conteúdo ocultado.",
            );
          }}
        >
          <label>
            Motivo
            <select name="motivo">
              <option>Spoiler sem aviso</option>
              <option>Assédio ou discurso de ódio</option>
              <option>Spam</option>
              <option>Outro motivo</option>
            </select>
          </label>
          <p className="hint">O conteúdo será ocultado para sua conta e a denúncia ficará registrada para análise.</p>
          <button disabled={ocupado} className="botao botao-principal">
            Denunciar e ocultar
          </button>
        </form>
      );
  }
}
export function Avaliacoes(props: Props) {
  const { obra, conta, inicial, semCompartilhar } = props;
  const entrou = !!conta;
  const [mural, atualizar] = useState(props.mural),
    [filtro, filtrar] = useState<Filtro>("Todas");
  const [pilha, telas] = useState<Tela[]>(() =>
    inicial?.conversa
      ? [{ tipo: "conversa", id: inicial.conversa }]
      : inicial?.perfil
        ? [{ tipo: "perfil", id: inicial.perfil }]
        : [],
  );
  const [ocupado, aguardar] = useState(false),
    [versao, renovar] = useState(0),
    [aviso, mensagem] = useState("");
  const trava = useRef(false);
  const secao = useRef<HTMLElement>(null);
  // Só abrir depois da hidratação, com a nota anterior já disponível. O atalho é de uso único.
  useEffect(() => {
    if (!entrou || !inicial?.escrever || inicial.conversa || inicial.perfil || !mural) return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("escrever") !== "1") return;
    const quadro = requestAnimationFrame(() => {
      url.searchParams.delete("escrever");
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
      telas([{ tipo: "escrever" }]);
    });
    return () => cancelAnimationFrame(quadro);
  }, [entrou, inicial, mural]);
  useEffect(() => {
    if (!aviso) return;
    const timer = setTimeout(() => mensagem(""), 4200);
    return () => clearTimeout(timer);
  }, [aviso]);
  const conversa = pilha.find((t) => t.tipo === "conversa");
  function fechar() {
    if (!trava.current) telas((ts) => ts.slice(0, -1));
  }
  function abrir(t: Tela) {
    if (trava.current) return;
    mensagem("");
    if (!entrou && (t.tipo === "escrever" || t.tipo === "denunciar")) {
      t = { tipo: "entrar", escrever: t.tipo === "escrever" };
    }
    telas((atual) => [...atual.filter((p) => p.tipo !== "opcoes"), t]);
  }
  async function salvar(acao: Acao, texto: string, apos?: () => void) {
    if (!entrou) {
      abrir({ tipo: "entrar" });
      return false;
    }
    if (trava.current) return false;
    trava.current = true;
    aguardar(true);
    mensagem("");
    try {
      if (!(await agir(acao))) throw Error();
      const novo = await ler({ obra: obra.id }).catch(() => null);
      atualizar(novo && "total" in novo ? novo : null);
      renovar((n) => n + 1);
      if (acao.tipo === "publicar") {
        telas([]);
        filtrar("Todas");
        requestAnimationFrame(() => secao.current?.scrollIntoView({ block: "start" }));
      }
      if (acao.tipo === "excluir" && conta && acao.alvo === mural?.minha?.id) {
        guardar(chaveDoRascunho(conta, obra.id, acao.alvo), null);
      }
      if (acao.tipo === "excluir" || acao.tipo === "denunciar")
        telas(conversa && acao.alvo !== conversa.id ? [conversa] : []);
      apos?.();
      mensagem(novo ? texto : "Salvo. Recarregue para atualizar a lista.");
      return true;
    } catch {
      mensagem("Não foi possível salvar. Confira sua sessão e tente novamente.");
      return false;
    } finally {
      trava.current = false;
      aguardar(false);
    }
  }
  const titulos = {
    escrever: mural?.minha ? "Editar avaliação" : "Escrever avaliação",
    entrar: "Entrar",
    notas: "Notas da comunidade",
    opcoes: "Avaliação",
    excluir: "Confirmar exclusão?",
    denunciar: "Denunciar",
    compartilhar: "Compartilhar",
    perfil: "Perfil público",
    cartao: "Seu cartão público",
    conversa: obra.titulo,
  };
  const filtros: Filtro[] = entrou ? ["Todas", "Amigos", "Populares", "Recentes"] : ["Todas", "Populares", "Recentes"];
  return (
    <Contexto.Provider value={{ ...props, entrou, mural, abrir, fechar, salvar, ocupado, versao, avisar: mensagem }}>
      <section ref={secao} className="ql-avaliacoes reviews" aria-label="Avaliações" aria-busy={ocupado}>
        <div className="line revtop">
          <div>
            <h2>Avaliações</h2>
            {mural && (
              <button className="average" onClick={() => abrir({ tipo: "notas" })}>
                <span className="gold">
                  <Star n={2} size={17} />
                  {mural.media !== null && dec(mural.media)}
                </span>
                <span>
                  {mural.notas === 0 ? "Sem" : num(mural.notas)} {mural.notas === 1 ? "nota" : "notas"}
                  <span className="source-long"> no Quest Log</span>
                </span>
                <I nome="avancar" tamanho={12} />
              </button>
            )}
          </div>
          {mural && (
            <button className="botao botao-secundario create push" onClick={() => abrir({ tipo: "escrever" })}>
              <Pen />
              {mural.minha ? "Editar avaliação" : "Escrever avaliação"}
            </button>
          )}
        </div>
        {mural ? (
          <>
            <div className="tabs" role="group" aria-label="Filtrar avaliações">
              {filtros.map((t) => (
                <button key={t} aria-pressed={filtro === t} onClick={() => filtrar(t)}>
                  {t}
                </button>
              ))}
            </div>
            <Lista key={filtro + versao} filtro={filtro} />
          </>
        ) : (
          <p className="hint">
            Avaliações indisponíveis agora.{" "}
            <button
              className="minor"
              onClick={async () => {
                const r = await ler({ obra: obra.id }).catch(() => null);
                if (r && "total" in r) atualizar(r);
                else mensagem(indisponivel);
              }}
            >
              Tentar novamente
            </button>
          </p>
        )}
        {!semCompartilhar && (
          <button
            className="minor"
            onClick={() => abrir({ tipo: "compartilhar", titulo: obra.titulo, caminho: link(obra.id) })}
          >
            <I nome="compartilhar" tamanho={16} />
            Compartilhar ficha
          </button>
        )}
        {pilha.map((t, i) => t.tipo === "escrever" && conta ? (
          <Editor conta={conta} key={t.tipo + i} titulo={titulos.escrever} sair={() => { if (!trava.current) telas([]); }}
            voltar={i ? fechar : undefined} aviso={aviso} />
        ) : (
          <Janela
            key={t.tipo + i}
            title={titulos[t.tipo]}
            // O cartão abre por cima do editor: fechar volta para o que a pessoa estava escrevendo.
            exit={() => {
              if (t.tipo === "cartao") fechar();
              else if (!trava.current) telas([]);
            }}
            back={i ? fechar : undefined}
            toast={i === pilha.length - 1 ? aviso : ""}
          >
            <Folha tela={t} conversa={conversa?.id} />
          </Janela>
        ))}
        {!pilha.length && aviso && (
          <div className="toast" role="status">
            {aviso}
          </div>
        )}
      </section>
    </Contexto.Provider>
  );
}
