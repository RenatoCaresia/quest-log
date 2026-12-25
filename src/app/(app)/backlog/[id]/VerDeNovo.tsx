"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { desfazerVerDeNovoDoItem, verDeNovoOItem, type RespostaDeRever } from "@/lib/backlog/acoes";
import { gravarNaFicha } from "@/lib/backlog/gravacoes";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import type { Midia } from "@/lib/busca/resultado";
import { liberarOSom } from "@/lib/som/som";
import { useXpDaFicha } from "./AvisoDeXp";
import { useRegistrarSessao } from "./CadernoDaObra";
import { Comemoracao } from "./Comemoracao";
import estilos from "./Ficha.module.css";

const DE_NOVO: Record<Midia, { botao: string; titulo: string }> = {
  filme: { botao: "Assisti de novo", titulo: "Filme assistido de novo" },
  serie: { botao: "Assisti de novo", titulo: "Série assistida de novo" },
  livro: { botao: "Li de novo", titulo: "Livro lido de novo" },
  jogo: { botao: "Joguei de novo", titulo: "Jogo jogado de novo" },
};

/** Quando o pedido nem chega ao servidor, para a tela, é a mesma falha. */
const NAO_REGISTROU = { erro: "Não deu para registrar agora. Tente de novo." };
const NAO_DESFEZ = { erro: "Não deu para desfazer agora. Tente de novo." };

type Props = {
  item: Pick<ItemDoBacklog, "id" | "midia">;
  /** No app, as Server Actions; nos testes, de mentira. */
  rever?: typeof verDeNovoOItem;
  desfazer?: typeof desfazerVerDeNovoDoItem;
};

/** O que a ficha diz da sessão de hoje. Com o dia, ela nasceu aqui, e dá para desfazer. */
type Registro = { aviso: string; dia: string | null };

/**
 * "Assisti de novo" na ficha do concluído (QL-06, docs/features/ql-06-conquistas.feature): registra a
 * sessão de hoje, no máximo uma por dia, sem dar de novo o XP da obra. Num dia comum, a ficha só diz
 * que registrou, com "Desfazer". Se ela descobrir uma conquista, a comemoração é a de sempre.
 */
export function VerDeNovo({ item, rever = verDeNovoOItem, desfazer = desfazerVerDeNovoDoItem }: Props) {
  const [registro, setRegistro] = useState<Registro | null>(null);
  const [erro, setErro] = useState("");
  const [gravando, iniciar] = useTransition();
  const { deNovo, mostrarDeNovo } = useXpDaFicha();
  const registrarSessao = useRegistrarSessao();
  const botao = useRef<HTMLButtonElement>(null);
  const conclusao = useMemo(() => ({ xp: deNovo, nota: null }), [deNovo]);

  function registrar() {
    // Um segundo toque, com o primeiro a caminho, não faz nada.
    if (gravando) return;
    setErro("");
    // O navegador só libera o som dentro de um toque; a descoberta, se houver, vem com a resposta.
    liberarOSom();
    iniciar(async () => {
      await gravarNaFicha(async () => {
        const { sessao, erro: falha }: RespostaDeRever = await rever(item.id).catch(() => NAO_REGISTROU);
        if (!sessao) {
          setErro(falha ?? NAO_REGISTROU.erro);
          return false;
        }
        if (sessao.nova) registrarSessao(sessao.dia);
        const descobriu = sessao.xp.depois > sessao.xp.antes;
        if (descobriu) mostrarDeNovo(sessao.xp);
        if (descobriu) setRegistro(null);
        else if (sessao.nova) setRegistro({ aviso: "A sessão de hoje foi registrada.", dia: sessao.dia });
        // A que nasceu nesta ficha ainda dá para desfazer.
        else setRegistro((antes) => ({ aviso: "A sessão de hoje já está registrada.", dia: antes?.dia === sessao.dia ? sessao.dia : null }));
        return true;
      });
    });
  }

  function voltarAtras(dia: string) {
    if (gravando) return;
    setErro("");
    iniciar(async () => {
      await gravarNaFicha(async () => {
        const { erro: falha } = await desfazer(item.id, dia).catch(() => NAO_DESFEZ);
        if (falha) {
          setErro(falha);
          return false;
        }
        registrarSessao(dia, true);
        setRegistro({ aviso: "Sessão desfeita.", dia: null });
        // O "Desfazer" sai da tela: o foco volta ao botão que registrou.
        botao.current?.focus();
        return true;
      });
    });
  }

  const { botao: rotulo, titulo } = DE_NOVO[item.midia];
  return (
    <div className={`flex flex-col items-stretch ${estilos.verDeNovo}`}>
      <button ref={botao} type="button" className="botao botao-secundario self-start" aria-disabled={gravando || undefined} onClick={registrar}>
        {rotulo}
      </button>
      {erro && (
        <p role="alert" className="m-0 mt-3 text-detalhe text-filme">
          {erro}
        </p>
      )}
      {/* A região existe sempre, para o leitor de tela anunciar cada aviso novo. */}
      <div role="status">
        {registro && (
          <p className="aviso-de-registro mt-3!">
            <strong>{registro.aviso}</strong>
            {registro.dia && (
              <button type="button" className="botao-texto" aria-disabled={gravando || undefined} onClick={() => voltarAtras(registro.dia!)}>
                Desfazer
              </button>
            )}
          </p>
        )}
      </div>
      {deNovo && (
        <div className="mt-3">
          <Comemoracao key={deNovo.depois} midia={item.midia} titulo={titulo} conclusao={conclusao} />
        </div>
      )}
    </div>
  );
}
