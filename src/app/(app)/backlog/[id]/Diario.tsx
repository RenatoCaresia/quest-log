"use client";

import { useRef, useState } from "react";
import { Icone } from "@/components/Icone";
import { dataVale, PRIMEIRO_DIA } from "@/domain/backlog/data-do-status";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import { Janela } from "../../quests/Janela";
import { useCaderno } from "./CadernoDaObra";
import { contexto, historico, TIPOS, type Registro } from "./registros";
import estilos from "./Ficha.module.css";

const ROTULO = { filme: "Sessão ou cena", jogo: "Contexto (opcional)", livro: "Página ou capítulo", serie: "Temporada e episódio" };
type Acao = { editar?: Registro; excluir?: Registro };

function Data({ dia }: { dia: string }) {
  const texto = new Date(dia + "T12:00:00Z").toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
  return <time dateTime={dia}>{texto.replaceAll(" de ", " ")}</time>;
}

function Editor({ item, acao, fechar }: { item: ItemDoBacklog; acao: Acao; fechar: () => void }) {
  const { caderno, atualizar, hoje, erro, gravando, versao } = useCaderno();
  const [origem] = useState(versao);
  const idNovo = useRef<string | null>(null);
  const janela = useRef<HTMLDialogElement>(null);
  const [aviso, avisar] = useState("");
  const { editar, excluir } = acao;
  const sair = () => janela.current?.close();
  const cancelar = <button type="button" className="botao botao-secundario" disabled={gravando} onClick={sair}>Cancelar</button>;
  if (excluir) {
    return (
      <Janela ref={janela} titulo="Excluir este registro?" aoFechar={fechar} comecarPeloTitulo>
        <p>O registro sairá do diário desta obra.</p>
        {erro && <p role="alert">{erro}</p>}
        <button type="button" className="botao botao-principal" disabled={gravando} onClick={async () => {
          if (await atualizar({ acao: "excluir", id: excluir.id }, origem)) sair();
        }}>Excluir registro</button>
        {cancelar}
      </Janela>
    );
  }

  async function salvar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    const campo = (chave: string) => String(dados.get(chave) ?? "").trim();
    idNovo.current ??= editar?.id ?? crypto.randomUUID();
    const registro: Registro = { id: idNovo.current, tipo: campo("tipo"), texto: campo("texto"), dia: campo("dia"), onde: campo("onde") };
    if (!registro.texto) return avisar("Escreva algo para guardar.");
    if (!dataVale(registro.dia, hoje)) return avisar("Escolha uma data válida até hoje.");
    avisar("");
    if (await atualizar({ acao: "guardar", registro, novo: !editar }, origem)) sair();
  }

  return (
    <Janela ref={janela} titulo={editar ? "Editar registro" : "Novo registro"} aoFechar={fechar} comecarPeloTitulo>
      <form className={estilos.formulario} onSubmit={salvar}>
        <label className="campo">
          <span className="campo-rotulo">Tipo de registro</span>
          <select className="campo-input" name="tipo" disabled={gravando} defaultValue={editar?.tipo ?? TIPOS[0]}>
            {TIPOS.map((tipo) => <option key={tipo}>{tipo}</option>)}
          </select>
        </label>
        <label className="campo">
          <span className="campo-rotulo">O que quer guardar?</span>
          <textarea className="campo-input" name="texto" readOnly={gravando} rows={4} maxLength={1800} defaultValue={editar?.texto} required placeholder="Escreva com suas palavras…" />
        </label>
        <label className="campo">
          <span className="campo-rotulo">{ROTULO[item.midia]}</span>
          <input name="onde" className="campo-input" defaultValue={editar?.onde ?? contexto(item, caderno.escolha)} maxLength={80} />
        </label>
        <label className="campo">
          <span className="campo-rotulo">Data</span>
          <input type="date" className="campo-input" name="dia" readOnly={gravando} min={PRIMEIRO_DIA} max={hoje} defaultValue={editar?.dia ?? hoje} required />
        </label>
        <small>Privado. Você pode reler este registro em qualquer dispositivo com a sua conta.</small>
        {(aviso || erro) && <p role="alert">{aviso || erro}</p>}
        <button className="botao botao-principal" disabled={gravando}>Guardar registro</button>
      </form>
      {cancelar}
    </Janela>
  );
}

export function Diario({ item }: { item: ItemDoBacklog }) {
  const { caderno, fuso, erro, local, importar, aviso, gravando, indisponivel } = useCaderno();
  const [acao, abrir] = useState<Acao | null>(null);
  const [tudo, expandir] = useState(false);
  const [aba, trocar] = useState("Diário");
  const diario = aba === "Diário";
  const limite = diario ? 2 : 5;
  const eventos = diario ? [] : historico(caderno, item, fuso);
  const quantos = diario ? caderno.registros.length : eventos.length;
  const fim = tudo ? quantos : limite;
  return (
    <section className={estilos.diario} aria-label="Diário e histórico">
      <div className={estilos.menu}>
        <div>
          {["Diário", "Histórico"].map((nome) => (
            <button key={nome} type="button" aria-pressed={aba === nome} onClick={() => { trocar(nome); expandir(false); }}>{nome}</button>
          ))}
        </div>
        {diario && <button type="button" className={estilos.link} disabled={gravando || indisponivel} onClick={() => abrir({})}><Icone nome="mais" tamanho={18} /> Novo registro</button>}
      </div>
      <p className={estilos.meta}><Icone nome="cadeado" tamanho={16} /> {diario ? "Privado · Só você pode ler" : "Atividade da sua conta"}</p>
      {aviso && <p role="status" className="text-texto-2">{aviso}</p>}
      {erro && !acao && <p role="alert">{erro}</p>}
      {diario && local && (local.registros.length > 0 || local.eventos.length > 0 || local.escolha) && (
        <details className={estilos.antigos}>
          <summary>Ver dados só deste navegador</summary>
          <p>Importe quando quiser. As anotações da conta serão mantidas.</p>
          {local.escolha && <p>Preferência local · {local.escolha}</p>}
          {local.escolha && caderno.escolha && local.escolha !== caderno.escolha &&
            <p>Na conta, você já escolheu {caderno.escolha}. Essa escolha será mantida.</p>}
          <ol className={estilos.notas}>
            {local.registros.map((r) => <li key={r.id}>
              <div className={estilos.meta}><Data dia={r.dia} /> · {r.tipo} {r.onde}</div>
              <p>{r.texto}</p>
            </li>)}
            {local.eventos.map((e, i) => <li key={i}><Data dia={e.dia} /> · {e.texto}</li>)}
          </ol>
          <button type="button" className="botao botao-secundario" disabled={gravando || indisponivel} onClick={importar}>
            {gravando ? "Salvando…" : "Importar para minha conta"}
          </button>
        </details>
      )}
      {diario && !quantos && !erro && !local && <p className="text-texto-2">Guarde aqui o primeiro momento que marcou você.</p>}
      {diario ? (
        <ol className={estilos.notas}>
          {caderno.registros.slice(0, fim).map((r) => (
            <li key={r.id}>
              <div className={estilos.meta}><Data dia={r.dia} /> · <strong>{r.tipo}</strong>{r.onde && <span>· {r.onde}</span>}</div>
              <p>{r.tipo === "Citação" ? "“" + r.texto + "”" : r.texto}</p>
              <div className="flex gap-4">
                <button className={estilos.link} type="button" disabled={gravando || indisponivel} onClick={() => abrir({ editar: r })}>Editar</button>
                <button className={estilos.link} type="button" disabled={gravando || indisponivel} onClick={() => abrir({ excluir: r })}>Excluir</button>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <ol className={estilos.linha}>
          {eventos.slice(0, fim).map((evento, i) => (
            <li key={i}><div className={estilos.meta}><Data dia={evento.dia} /></div><p>{evento.texto}</p></li>
          ))}
        </ol>
      )}
      {quantos > limite && <button type="button" className={estilos.link} onClick={() => expandir(!tudo)}>{tudo ? "Mostrar menos" : "Ver todos (" + quantos + ")"}</button>}
      {acao && <Editor item={item} acao={acao} fechar={() => abrir(null)} />}
    </section>
  );
}
