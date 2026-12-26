"use client";

import { useRef, useState } from "react";
import { Icone } from "@/components/Icone";
import { diaDoStatus } from "@/domain/backlog/data-do-status";
import { dataDoDia } from "@/domain/datas";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import { Janela } from "../../quests/Janela";
import { useCaderno } from "./CadernoDaObra";
import { FORMATOS, LOCAIS, ritmoDaLeitura } from "./registros";
import estilos from "./Ficha.module.css";

function Temporadas({ item }: { item: ItemDoBacklog }) {
  const [aberta, abrir] = useState(false);
  const p = item.progresso;
  if (p?.midia !== "serie" || !p.episodios.length) return null;
  return (
    <div>
      <button type="button" className={estilos.link} aria-expanded={aberta} onClick={() => abrir(!aberta)}>
        Progresso por temporada <Icone nome="abrir" tamanho={16} />
      </button>
      {aberta && <ol className="chegou">{p.episodios.map((n, i) => {
        const temporada = p.onde?.temporada ?? 0;
        const vistos = item.status === "concluido" || temporada > i + 1 ? n : temporada === i + 1 ? Math.min(n, p.onde?.episodio ?? 0) : 0;
        return (
          <li className={estilos.temporada} key={i}>
            <strong>T{i + 1}</strong>
            <div className="progresso-barra" aria-hidden="true">
              <div className="progresso-barra-cheia" style={{ width: (n ? vistos / n : 0) * 100 + "%" }} />
            </div>
            <span>{vistos} de {n}</span>
          </li>
        );
      })}</ol>}
    </div>
  );
}

function Leitura({ item }: { item: ItemDoBacklog }) {
  const { caderno, hoje, fuso } = useCaderno();
  const p = item.progresso;
  if (p?.midia !== "livro") return null;
  const faltam = p.totalDePaginas && p.pagina && item.status !== "concluido" ? Math.max(0, p.totalDePaginas - p.pagina) : null;
  const ritmo = item.status === "em_andamento" && p.pagina && p.totalDePaginas
    ? ritmoDaLeitura(p.pagina, p.totalDePaginas, diaDoStatus(item, fuso), hoje) : null;
  return (
    <div>
      <strong>{caderno.escolha || "Formato de leitura"}{faltam !== null && " · " + (faltam === 1 ? "1 página restante" : faltam + " páginas restantes")}</strong>
      {ritmo && <small>{ritmo.media} pág./dia · cerca de {ritmo.dias} {ritmo.dias === 1 ? "dia" : "dias"} para terminar</small>}
    </div>
  );
}

/** O filme que a pessoa ainda está vendo, ou pausou, não fica no passado. */
function ondeViu({ status }: ItemDoBacklog) {
  return status === "em_andamento" || status === "pausado" ? "Onde assisto" : "Onde assisti";
}

function Sessoes({ item }: { item: ItemDoBacklog }) {
  const { caderno, fuso } = useCaderno();
  const dias = item.status === "concluido" ? [diaDoStatus(item, fuso), ...caderno.repeticoes].sort() : [];
  const ultima = dias.at(-1);
  return (
    <div>
      <strong>{dias.length > 0 && (dias.length === 1 ? "1 sessão" : dias.length + " sessões") + " · "}{caderno.escolha || ondeViu(item)}</strong>
      {ultima && dias.length > 1 && <small>Última sessão em {dataDoDia(ultima, { agora: new Date(), fuso })}</small>}
    </div>
  );
}

export function ResumoDaObra({ item }: { item: ItemDoBacklog }) {
  const [origem, abrir] = useState<number | null>(null);
  const { caderno, atualizar, erro, versao, gravando, indisponivel } = useCaderno();
  const janela = useRef<HTMLDialogElement>(null);
  if (item.status === "quero" || item.midia === "jogo") return null;
  if (item.midia === "serie") return <Temporadas item={item} />;
  const livro = item.midia === "livro";
  const opcoes = livro ? FORMATOS : LOCAIS;
  return (
    <div className={estilos.extra}>
      {livro ? <Leitura item={item} /> : <Sessoes item={item} />}
      <button type="button" className={estilos.link} disabled={gravando || indisponivel} onClick={() => abrir(versao)}>Editar</button>
      {origem !== null && (
        <Janela ref={janela} titulo={livro ? "Minha leitura" : "Minha sessão"} aoFechar={() => abrir(null)}>
          <form className={estilos.formulario} onSubmit={async (e) => {
            e.preventDefault();
            const escolha = String(new FormData(e.currentTarget).get("escolha") ?? "");
            if (await atualizar({ acao: "escolher", escolha }, origem)) janela.current?.close();
          }}>
            <label className="campo">
              <span className="campo-rotulo">{livro ? "Formato" : ondeViu(item)}</span>
              <select className="campo-input" name="escolha" disabled={gravando} defaultValue={caderno.escolha}>
                <option value="">Não informado</option>
                {opcoes.map((opcao) => <option key={opcao}>{opcao}</option>)}
              </select>
            </label>
            {erro && <p role="alert">{erro}</p>}
            <button className="botao botao-principal" disabled={gravando}>Salvar alterações</button>
          </form>
          <button type="button" className="botao botao-secundario" onClick={() => janela.current?.close()}>Cancelar</button>
        </Janela>
      )}
    </div>
  );
}
