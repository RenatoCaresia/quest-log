"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Bloco, Esqueleto } from "@/components/Esqueleto";
import { Icone } from "@/components/Icone";
import { Obras, Incluir, Linha, Nome, useObras } from "./Obras";
import { Notificacoes } from "./Notificacoes";
import type { Central } from "./central";
import { Descoberta, type Aba } from "./Descoberta";
import estilo from "./Descoberta.module.css";
import { Caixa, Candidato } from "./Caixa";
import { Publicacao, type Enviar } from "./Publicacao";
import { FILTROS, type Acao, type Comunidade, type Filtro, type Indicacao, type JanelaSocial, type Obra, type Pessoa } from "./tipos";
import { agir, buscarObras, buscarPessoas, lerComunidade } from "./acoes";
import css from "./Social.module.css";

function Cabeca({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <div className="cabecalho-do-inicio">
      <h2 className="m-0 text-subtitulo font-bold">{titulo}</h2>
      {children}
    </div>
  );
}

function Indicacoes({ itens, enviar }: { itens: Indicacao[]; enviar: Enviar }) {
  const { backlog } = useObras();
  const [posicao, trocar] = useState(0);
  const lista = itens.filter((i) => !backlog.estado.marcas[i.obra.id]);
  const n = lista.length;
  const agora = Math.min(posicao, n - 1);
  const atual = lista[agora];
  if (!atual) return null;

  return (
    <section className="secao-do-inicio" aria-label="Indicações de amigos">
      <Cabeca titulo="Indicações">
        {n > 1 && <div className={css.paginar}>
          <button className={css.quadrado} aria-label="Indicação anterior" onClick={() => trocar((agora - 1 + n) % n)}><Icone nome="avancar" tamanho={16} className="rotate-180" /></button>
          <span>{agora + 1} de {n}</span>
          <button className={css.quadrado} aria-label="Próxima indicação" onClick={() => trocar((agora + 1) % n)}><Icone nome="avancar" tamanho={16} /></button>
        </div>}
      </Cabeca>
      <article className={css.indicacao} aria-live="polite">
        <div className={css.entre}>
          <Nome pessoa={atual.pessoa} sub="indicou para você" />
          <button className={css.quadrado} aria-label="Dispensar indicação" onClick={() =>
            enviar({ tipo: "dispensar", alvo: atual.id }, "Indicação dispensada", { tipo: "restaurar", alvo: atual.id })}>
            <Icone nome="fechar" tamanho={16} />
          </button>
        </div>
        <Linha obra={atual.obra}>
          {atual.texto && <p className={css.frase}>{atual.texto}</p>}
          <Incluir obra={atual.obra} />
        </Linha>
      </article>
    </section>
  );
}

function Lateral({ dados, enviar, pessoas }: { dados: Comunidade; enviar: Enviar; pessoas: (aba: Aba) => void }) {
  const { abrir } = useObras();
  if (!dados.pedidos.length && !dados.amigos.length) return null;
  return (
    <aside className={css.lateral}>
      {dados.pedidos.length > 0 && <section>
        <Cabeca titulo="Pedidos de amizade" />
        <div className={css.grupo}>{dados.pedidos.slice(0, 3).map((p) => <Candidato key={p.chave} pessoa={p} dados={dados} enviar={enviar} />)}
          {dados.pedidos.length > 3 && <button className={css.linhaLink} onClick={() => pessoas("Pedidos")}>Ver todos os pedidos</button>}
        </div>
      </section>}
      <section>
        <Cabeca titulo={dados.amigos.length + (dados.amigos.length === 1 ? " amigo" : " amigos")}>
          <button className="link-do-inicio" onClick={() => abrir({ tipo: "pessoas" })}><Icone nome="busca" tamanho={16} />Buscar pessoas</button>
        </Cabeca>
        <div className={css.grupo}>
          {dados.amigos.slice(0, 7).map((p) => <Nome key={p.chave} pessoa={p} sub={p.usuario ? "@" + p.usuario : undefined} />)}
          <button className={css.linhaLink} onClick={() => pessoas("Amigos")}>Gerenciar amizades <Icone nome="avancar" tamanho={16} /></button>
        </div>
      </section>
      <button className={css.linhaLink} onClick={() => abrir({ tipo: "privacidade" })}><Icone nome="cadeado" tamanho={16} />Minha privacidade <Icone nome="avancar" tamanho={16} /></button>
    </aside>
  );
}

type Consulta = { filtro: Filtro; limite: number; comentarios: number };
const primeira: Consulta = { filtro: "Todas", limite: 12, comentarios: 12 };
type Aviso = { texto: string; desfazer?: Acao };
const erroGeral = "Não foi possível atualizar agora. Tente de novo.";

/** A aba pessoal recebe só as indicações. Amigos e o feed completo só chegam quando solicitados. */
export function Social({ inicial = null, indicacoes, avisos, convite, privacidade = false }: { convite?: string; /** Quem vem do aviso do Perfil já encontra a Privacidade aberta. */ privacidade?: boolean; avisos?: Central | null; inicial?: Comunidade | null; indicacoes?: Indicacao[] }) {
  const pessoal = indicacoes !== undefined;
  const router = useRouter();
  const [aba, pessoas] = useState<Aba | null>(convite ? "Convite" : null);
  const [dados, atualizar] = useState(inicial);
  const [anterior, guardar] = useState(inicial);
  const [consulta, consultar] = useState(primeira);
  const [pilha, janelas] = useState<JanelaSocial[]>(privacidade ? [{ tipo: "privacidade" }] : []);
  const [erro, falha] = useState("");
  const [aviso, avisar] = useState<Aviso | null>(null);
  const [espera, esperar] = useState(false);
  const gravando = useRef(false);
  const janela = pilha.at(-1);
  if (anterior !== inicial) {
    guardar(inicial);
    if (consulta === primeira) atualizar(inicial);
  }

  useEffect(() => {
    if (!aviso) return;
    const timer = setTimeout(() => avisar(null), 5000);
    return () => clearTimeout(timer);
  }, [aviso]);

  async function carregar(opcoes: Consulta, acao?: Acao) {
    if (gravando.current) return false;
    gravando.current = true;
    esperar(true);
    falha("");
    try {
      if (acao && !(await agir(acao))) throw new Error();
      if (pessoal && acao) router.refresh();
      if (!pessoal || !acao || janela) {
        const resultado = await lerComunidade(opcoes);
        if (!resultado) throw new Error();
        atualizar(resultado);
        consultar(opcoes);
      }
      return true;
    } catch {
      falha(erroGeral);
      return false;
    } finally {
      gravando.current = false;
      esperar(false);
    }
  }

  const enviar: Enviar = async (acao, mensagem, desfazer) => {
    const ok = await carregar(consulta, acao);
    if (ok && mensagem) avisar({ texto: mensagem, desfazer });
    return ok;
  };
  async function abrir(j: JanelaSocial) {
    falha("");
    avisar(null);
    if (j.tipo === "pessoas" && !pessoal) {
      pessoas("Descobrir");
      return;
    }
    if (!dados && !(await carregar(primeira))) return;
    janelas((antes) => [...antes, j]);
  }
  function fechar() {
    janelas([]);
    falha("");
    // Sem isto, recarregar a página abriria a janela de novo.
    if (privacidade) router.replace("/inicio/amigos", { scroll: false });
  }
  const maisComentarios = () => { void carregar({ ...consulta, comentarios: consulta.comentarios + 24 }); };
  return (
    <Obras abrir={abrir} origem={pessoal ? "inicio" : "amigos"}>
      <Notificacoes inicial={avisos} comunidade={dados} recarregar={() => carregar(consulta)}>
      {pessoal ? <Indicacoes itens={indicacoes} enviar={enviar} /> : dados ? (
        <div className={css.duas}>
          <section className={css.principal + " " + estilo.atividade} aria-label="Atividade recente">
            <Cabeca titulo="Atividade recente">
              <button className="link-do-inicio" onClick={() => abrir({ tipo: "pessoas" })}>
                <Icone nome="perfil" tamanho={16} />Adicionar amigos {dados.pedidos.length > 0 && <span className={css.contador}>{dados.pedidos.length}</span>}
              </button>
            </Cabeca>
            {!!dados.amigos.length && <div className={css.filtros} role="group" aria-label="Filtrar atividades">
              {FILTROS.map((filtro) => <button key={filtro} aria-pressed={consulta.filtro === filtro} onClick={() => carregar({ ...primeira, filtro })}>{filtro}</button>)}
            </div>}
            <div className={css.fluxo} aria-busy={espera}>
              {dados.atividades.map((post) => <Publicacao key={post.id} post={post} enviar={enviar} mais={maisComentarios} />)}
              {dados.atividades.length === 0 && <div className={css.vazio}>
                <p>{dados.amigos.length ? "Nenhuma atividade por aqui ainda." : "Encontre seus amigos pelo nome ou @usuário para acompanhar o que eles estão lendo, jogando e assistindo."}</p>
                <button className="botao botao-secundario" onClick={() => abrir({ tipo: "pessoas" })}>Buscar pessoas</button>
              </div>}
              {dados.mais && <button className={css.linhaLink} onClick={() => carregar({ ...consulta, limite: consulta.limite + 12 })}>Ver mais atividades</button>}
              {dados.atividades.length > 0 && !dados.mais && <div className={css.entre}>
                <span className={css.detalhe}>Você chegou ao fim.</span>
                <button className={css.texto} onClick={() => window.scrollTo(0, 0)}>Voltar ao topo</button>
              </div>}
            </div>
          </section>
          <Lateral dados={dados} enviar={enviar} pessoas={pessoas} />
        </div>
      ) : <div className={css.vazio}>
        <p role="alert">Não deu para carregar as atividades dos amigos.</p>
        <button className="botao botao-secundario" onClick={() => carregar(primeira)}>Tentar de novo</button>
      </div>}
      {espera && !dados && <Esqueleto><Bloco altura={48} /></Esqueleto>}
      {aba && dados && <Descoberta inicial={aba} convite={convite} dados={dados} enviar={enviar}
        ocupado={espera} fechar={() => {
          pessoas(null);
          falha("");
          if (convite) router.replace("/inicio/amigos", { scroll: false });
        }} />}
      {janela && dados && (
        <Caixa key={pilha.length} janela={janela} dados={dados} enviar={enviar} erro={erro}
          procurar={async (termo): Promise<Pessoa[]> => buscarPessoas(termo)}
          catalogo={async (termo): Promise<Obra[]> => buscarObras(termo)}
          trocarAba={(aba) => janelas((p) => p.map((j, i) => i === p.length - 1 && j.tipo === "perfil" ? { ...j, aba } : j))}
          fechar={fechar} voltar={() => { janelas((p) => p.slice(0, -1)); falha(""); }} anterior={!!aba || pilha.length > 1} />
      )}
      {!janela && !aba && (erro || aviso) && <div className="aviso-do-backlog-lugar">
        <div className="aviso-do-backlog">
          <span role={erro ? "alert" : "status"} className="flex-1">{erro || aviso?.texto}</span>
          {!erro && aviso?.desfazer && <button className="aviso-do-backlog-botao" onClick={() => { if (aviso.desfazer) void enviar(aviso.desfazer); avisar(null); }}>Desfazer</button>}
          <button className={css.quadrado} aria-label="Fechar aviso" onClick={() => { avisar(null); falha(""); }}><Icone nome="fechar" tamanho={16} /></button>
        </div>
      </div>}
      </Notificacoes>
    </Obras>
  );
}
