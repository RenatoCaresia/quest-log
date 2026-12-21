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
  const { caderno, atualizar, hoje, erro } = useCaderno();
  const janela = useRef<HTMLDialogElement>(null);
  const [aviso, avisar] = useState("");
  const { editar, excluir } = acao;
  const sair = () => janela.current?.close();
  const cancelar = <button type="button" className="botao botao-secundario" onClick={sair}>Cancelar</button>;
  if (excluir) {
    return (
      <Janela ref={janela} titulo="Excluir este registro?" aoFechar={fechar} comecarPeloTitulo>
        <p>O registro sairá do diário desta obra.</p>
        {erro && <p role="alert">{erro}</p>}
        <button type="button" className="botao botao-principal" onClick={() => {
          if (atualizar((antes) => ({ ...antes, registros: antes.registros.filter((r) => r.id !== excluir.id) }))) sair();
        }}>Excluir registro</button>
        {cancelar}
      </Janela>
    );
  }

  function salvar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    const campo = (chave: string) => String(dados.get(chave) ?? "").trim();
    const registro: Registro = { id: editar?.id ?? crypto.randomUUID(), tipo: campo("tipo"), texto: campo("texto"), dia: campo("dia"), onde: campo("onde") };
    if (!registro.texto) return avisar("Escreva algo para guardar.");
    if (!dataVale(registro.dia, hoje)) return avisar("Escolha uma data válida até hoje.");
    avisar("");
    const salvo = atualizar((antes) => ({
      ...antes,
      registros: [registro, ...antes.registros.filter((r) => r.id !== registro.id)].sort((a, b) => b.dia.localeCompare(a.dia)),
    }));
    if (salvo) sair();
  }

  return (
    <Janela ref={janela} titulo={editar ? "Editar registro" : "Novo registro"} aoFechar={fechar} comecarPeloTitulo>
      <form className={estilos.formulario} onSubmit={salvar}>
        <label className="campo">
          <span className="campo-rotulo">Tipo de registro</span>
          <select className="campo-input" name="tipo" defaultValue={editar?.tipo ?? TIPOS[0]}>
            {TIPOS.map((tipo) => <option key={tipo}>{tipo}</option>)}
          </select>
        </label>
        <label className="campo">
          <span className="campo-rotulo">O que quer guardar?</span>
          <textarea className="campo-input" name="texto" rows={4} maxLength={1800} defaultValue={editar?.texto} required placeholder="Escreva com suas palavras…" />
        </label>
        <label className="campo">
          <span className="campo-rotulo">{ROTULO[item.midia]}</span>
          <input name="onde" className="campo-input" defaultValue={editar?.onde ?? contexto(item, caderno.escolha)} maxLength={80} />
        </label>
        <label className="campo">
          <span className="campo-rotulo">Data</span>
          <input type="date" className="campo-input" name="dia" min={PRIMEIRO_DIA} max={hoje} defaultValue={editar?.dia ?? hoje} required />
        </label>
        <small>Salvo apenas neste navegador. Limpar os dados do site apaga o diário.</small>
        {(aviso || erro) && <p role="alert">{aviso || erro}</p>}
        <button className="botao botao-principal">Guardar registro</button>
      </form>
      {cancelar}
    </Janela>
  );
}

export function Diario({ item }: { item: ItemDoBacklog }) {
  const { caderno, fuso, erro } = useCaderno();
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
        {diario && <button type="button" className={estilos.link} onClick={() => abrir({})}><Icone nome="mais" tamanho={18} /> Novo registro</button>}
      </div>
      <p className={estilos.meta}><Icone nome="cadeado" tamanho={16} /> {diario ? "Só neste navegador" : "Atividade registrada neste navegador e situação atual"}</p>
      {erro && <p role="alert">{erro}</p>}
      {diario && !quantos && !erro && <p className="text-texto-2">Guarde aqui o primeiro momento que marcou você.</p>}
      {diario ? (
        <ol className={estilos.notas}>
          {caderno.registros.slice(0, fim).map((r) => (
            <li key={r.id}>
              <div className={estilos.meta}><Data dia={r.dia} /> · <strong>{r.tipo}</strong>{r.onde && <span>· {r.onde}</span>}</div>
              <p>{r.tipo === "Citação" ? "“" + r.texto + "”" : r.texto}</p>
              <div className="flex gap-4">
                <button className={estilos.link} type="button" onClick={() => abrir({ editar: r })}>Editar</button>
                <button className={estilos.link} type="button" onClick={() => abrir({ excluir: r })}>Excluir</button>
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
