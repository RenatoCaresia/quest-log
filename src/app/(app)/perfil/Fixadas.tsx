"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Botao } from "@/components/Botao";
import { EstrelaDaConquista } from "@/components/EstrelaDaConquista";
import { Icone } from "@/components/Icone";
import { alternar, LUGARES_DAS_FIXADAS, podeAlternar } from "@/domain/perfil/fixadas";
import { NOME_DA_RARIDADE, type ConquistaNaTela } from "@/lib/conquistas/tela";
import { Janela } from "../quests/Janela";
import { guardarFixadas } from "./acoes";
import { DetalheDaConquista } from "./CartaoDaConquista";
import favoritos from "./Favoritos.module.css";
import estilos from "./Fixadas.module.css";
import { ERRO_DAS_FIXADAS, ERRO_AO_LER_AS_FIXADAS } from "./mensagens";

/**
 * As conquistas que a pessoa deixou à vista (QL-13): até três, na ordem em que ela marcou, sobre a prateleira dos
 * favoritos. Tocar numa delas abre o detalhe. Só recebe o que ela descobriu. Critérios em
 * docs/features/ql-13-perfil.feature, fatia 7.
 */
export function Fixadas({
  conquistas,
  fixadas,
  guardar = guardarFixadas,
}: {
  conquistas: readonly ConquistaNaTela[];
  /** null quando o banco não respondeu: sem saber quais são, a tela não deixa trocar. */
  fixadas: string[] | null;
  guardar?: typeof guardarFixadas;
}) {
  const [ids, setIds] = useState(fixadas ?? []);
  const [aberta, setAberta] = useState<ConquistaNaTela | null>(null);
  const [trocando, setTrocando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    if (!aviso) return;
    const espera = setTimeout(() => setAviso(null), 5000);
    return () => clearTimeout(espera);
  }, [aviso]);

  if (!fixadas) {
    return (
      <p role="alert" className="aviso-da-busca m-0">
        {ERRO_AO_LER_AS_FIXADAS}
      </p>
    );
  }

  /** Grava, e só então a prateleira muda. Devolve o aviso, se não deu. */
  async function salvar(novas: string[]): Promise<string | null> {
    const resposta = await guardar(novas).catch(() => ({ erro: ERRO_DAS_FIXADAS }));
    if ("erro" in resposta) return resposta.erro;
    setIds(novas);
    return null;
  }

  const aVista = ids.flatMap((id) => conquistas.find((conquista) => conquista.id === id) ?? []);
  return (
    <div className={estilos.fixadas}>
      {aVista.length > 0 ? (
        <ul aria-label="Conquistas fixadas" className={estilos.prateleira}>
          {aVista.map((conquista) => (
            <li key={conquista.id} data-raridade={conquista.raridade}>
              <button type="button" aria-haspopup="dialog" onClick={() => setAberta(conquista)}>
                <EstrelaDaConquista raridade={conquista.raridade} tamanho={72} />
                <span aria-hidden="true" className={favoritos.tabua} />
                {/* O espaço separa as partes para o leitor de tela. */}
                <strong>{conquista.nome}</strong> <span>{NOME_DA_RARIDADE[conquista.raridade].uma}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className={estilos.convite}>Escolha até três para deixar à vista.</p>
      )}
      <button type="button" className={estilos.trocar} aria-haspopup="dialog" onClick={() => setTrocando(true)}>
        {aVista.length > 0 ? "Trocar as fixadas" : "Fixar conquistas"}
      </button>
      {aberta && <DetalheDaConquista conquista={aberta} aoFechar={() => setAberta(null)} />}
      {trocando && (
        <EscolherFixadas
          conquistas={conquistas}
          atuais={aVista.map(({ id }) => id)}
          salvar={salvar}
          aoFalharFechada={setAviso}
          aoFechar={() => setTrocando(false)}
        />
      )}
      {aviso && (
        <div role="alert" className="aviso-do-backlog-lugar">
          <div className="aviso-do-backlog">
            <Icone nome="alerta" />
            <span>{aviso}</span>
          </div>
        </div>
      )}
    </div>
  );
}

/** A janela de marcar as fixadas. Se não der para salvar, ela continua aberta, com o que a pessoa marcou. */
function EscolherFixadas({
  conquistas,
  atuais,
  salvar,
  aoFalharFechada,
  aoFechar,
}: {
  conquistas: readonly ConquistaNaTela[];
  atuais: string[];
  salvar: (ids: string[]) => Promise<string | null>;
  /** A pessoa fechou a janela enquanto salvava: ela precisa saber que não deu. */
  aoFalharFechada: (erro: string) => void;
  aoFechar: () => void;
}) {
  const janela = useRef<HTMLDialogElement>(null);
  const [ids, setIds] = useState(atuais);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();

  function enviar() {
    if (salvando) return;
    setErro(null);
    iniciar(async () => {
      const naoDeu = await salvar(ids);
      if (!naoDeu) janela.current?.close();
      else if (janela.current) setErro(naoDeu);
      else aoFalharFechada(naoDeu);
    });
  }

  return (
    <Janela ref={janela} titulo="Conquistas fixadas" comecarPeloTitulo aoFechar={aoFechar}>
      <p role="status" className="m-0 text-item text-texto-2">
        {ids.length} de {LUGARES_DAS_FIXADAS} escolhidas
      </p>
      <ul className={estilos.opcoes}>
        {conquistas.map(({ id, nome, raridade }) => {
          const marcada = ids.includes(id);
          return (
            <li key={id}>
              <label>
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={marcada}
                  disabled={salvando || !podeAlternar(ids, id)}
                  onChange={() => setIds(alternar(ids, id))}
                />
                <EstrelaDaConquista raridade={raridade} tamanho={28} />
                <span>
                  <strong>{nome}</strong> <small>{NOME_DA_RARIDADE[raridade].uma}</small>
                </span>
                <span aria-hidden="true" className={estilos.caixa}>
                  {marcada && <Icone nome="certo" tamanho={16} />}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      {erro && (
        <p role="alert" className="campo-erro m-0">
          {erro}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <Botao type="button" disabled={salvando} onClick={enviar}>
          {salvando ? "Salvando…" : "Salvar"}
        </Botao>
        <Botao type="button" variante="secundario" onClick={() => janela.current?.close()}>
          Cancelar
        </Botao>
      </div>
    </Janela>
  );
}
