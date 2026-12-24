"use client";

import { createContext, useCallback, useContext, useMemo, useOptimistic, useState, type ReactNode } from "react";
import type { StatusDoItem } from "@/domain/backlog/status";
import type { Midia } from "@/lib/busca/resultado";
import type { MudancaDeXp } from "@/lib/progressao/servidor";
import { avisoDeXp, type AvisoDeXp } from "@/lib/progressao/tela";
import { Comemoracao } from "./Comemoracao";

/**
 * A conclusão feita agora na ficha, com o XP que ela deu (null quando o servidor não mediu) e, logo
 * depois, o da primeira nota, que soma na mesma barra.
 */
export type ConclusaoDeAgora = { xp: MudancaDeXp | null; nota: MudancaDeXp | null };

/** Uma mudança de status, com a mídia e o título da caixa ("Filme abandonado"), se ela der XP. */
type MudancaDaLista = { midia: Midia; titulo: string };

/** O que a ficha mostra do XP: sempre a última mudança, e uma coisa de cada vez. */
type XpNaFicha = {
  conclusao: ConclusaoDeAgora | null;
  /** A primeira nota, quando não há uma conclusão de agora em cuja barra somar. */
  daNota: MudancaDeXp | null;
  /** O que o "Assisti de novo" descobriu: ele não dá XP de outro jeito (QL-06). */
  deNovo: MudancaDeXp | null;
  /** O que uma temporada terminada descobriu: o progresso também não dá XP de outro jeito. */
  daTemporada: MudancaDeXp | null;
  daLista: (MudancaDaLista & { xp: MudancaDeXp }) | null;
  /** O XP que saiu, ao desmarcar a conclusão. */
  perda: AvisoDeXp | null;
};

const NADA: XpNaFicha = { conclusao: null, daNota: null, deNovo: null, daTemporada: null, daLista: null, perda: null };

const deuXp = (xp: MudancaDeXp | null) => xp !== null && xp.depois > xp.antes;

/** A pergunta de concluir que está aberta: a do botão "Marcar como …" ou a do fim do progresso. */
type PerguntaAberta = "concluir" | "fim" | null;

type ValorDoXp = Pick<XpNaFicha, "conclusao" | "daNota" | "deNovo" | "daTemporada"> & {
  /** O status que a pessoa acabou de escolher, enquanto o servidor grava; senão, null. */
  destino: StatusDoItem | null;
  /** Só dentro da transição que grava: quando ela termina, o destino some sozinho. */
  anunciarDestino: (para: StatusDoItem) => void;
  /** Uma por vez: abrir uma fecha a outra, porque as duas concluem o mesmo item. */
  pergunta: PerguntaAberta;
  perguntar: (qual: Exclude<PerguntaAberta, null>) => void;
  /** Só fecha a que está aberta: quem fecha a sua não mexe na outra. */
  fecharPergunta: (qual: Exclude<PerguntaAberta, null>) => void;
  mostrarConclusao: (xp?: MudancaDeXp) => void;
  mostrarNota: (xp: MudancaDeXp) => void;
  mostrarDeNovo: (xp: MudancaDeXp) => void;
  mostrarTemporada: (xp?: MudancaDeXp) => void;
  mostrarMudanca: (xp: MudancaDeXp, mudanca: MudancaDaLista) => void;
};

const XpDaFicha = createContext<ValorDoXp>({
  conclusao: null,
  daNota: null,
  deNovo: null,
  daTemporada: null,
  destino: null,
  anunciarDestino: () => {},
  pergunta: null,
  perguntar: () => {},
  fecharPergunta: () => {},
  mostrarConclusao: () => {},
  mostrarNota: () => {},
  mostrarDeNovo: () => {},
  mostrarTemporada: () => {},
  mostrarMudanca: () => {},
});

/**
 * O XP das ações na ficha. Quem conclui (o botão "Marcar como …", a pergunta do fim do progresso ou
 * a lista de status), dá a nota, vê de novo, termina uma temporada ou muda o status avisa aqui, e a
 * ficha comemora.
 */
export function useXpDaFicha() {
  return useContext(XpDaFicha);
}

/**
 * O XP na página do item (QL-05). Ganhar comemora sempre, com a barra, o nível e o som, por qualquer
 * caminho (decidido em 16/12/2026, em docs/features/ql-04-concluir-e-avaliar.feature): concluir, no
 * lugar do botão; a primeira nota, junto das estrelas; o que rever descobre, embaixo do botão dele; o
 * que uma temporada descobre, embaixo do progresso; e as outras mudanças de status, aqui embaixo.
 * Perder, ao desmarcar a conclusão, mostra um aviso parado e em silêncio: "−1.500 XP" e, se for o
 * caso, "Você voltou ao nível 1". Uma mudança que não mexe no XP (ir de Quero para Lendo) apaga o
 * que houver. A região de status existe sempre, para o leitor de tela anunciar cada aviso novo.
 */
export function AvisoDeXpDaPagina({ children }: { children: ReactNode }) {
  const [{ conclusao, daNota, deNovo, daTemporada, daLista, perda }, setXp] = useState(NADA);
  // A fileira de status e a linha do status mudam juntas, na hora do toque (17/12/2026).
  const [destino, anunciarDestino] = useOptimistic<StatusDoItem | null>(null);
  const [pergunta, perguntar] = useState<PerguntaAberta>(null);
  const fecharPergunta = useCallback((qual: PerguntaAberta) => perguntar((atual) => (atual === qual ? null : atual)), []);
  const mostrarConclusao = useCallback((xp?: MudancaDeXp) => setXp({ ...NADA, conclusao: { xp: xp ?? null, nota: null } }), []);
  const mostrarMudanca = useCallback((xp: MudancaDeXp, mudanca: MudancaDaLista) => {
    setXp(deuXp(xp) ? { ...NADA, daLista: { ...mudanca, xp } } : { ...NADA, perda: avisoDeXp(xp.antes, xp.depois) });
  }, []);
  // Sem descoberta, rever não dá XP, e o que a ficha já mostra continua.
  const mostrarDeNovo = useCallback((xp: MudancaDeXp) => deuXp(xp) && setXp({ ...NADA, deNovo: xp }), []);
  // Como rever: um episódio que não descobre nada não mexe no que a ficha mostra.
  const mostrarTemporada = useCallback((xp?: MudancaDeXp) => {
    if (xp && deuXp(xp)) setXp({ ...NADA, daTemporada: xp });
  }, []);
  const mostrarNota = useCallback((xp: MudancaDeXp) => {
    // Só a primeira nota dá XP: trocar não mexe na barra.
    if (!deuXp(xp)) return;
    setXp((agora) =>
      agora.conclusao && deuXp(agora.conclusao.xp)
        ? { ...agora, conclusao: { ...agora.conclusao, nota: xp } }
        : { ...NADA, conclusao: agora.conclusao, daNota: xp },
    );
  }, []);
  const valor = useMemo(
    () => ({ conclusao, daNota, deNovo, daTemporada, destino, anunciarDestino, pergunta, perguntar, fecharPergunta, mostrarConclusao, mostrarNota, mostrarDeNovo, mostrarTemporada, mostrarMudanca }),
    [conclusao, daNota, deNovo, daTemporada, destino, anunciarDestino, pergunta, fecharPergunta, mostrarConclusao, mostrarNota, mostrarDeNovo, mostrarTemporada, mostrarMudanca],
  );

  return (
    <XpDaFicha value={valor}>
      {children}
      {daLista && <ComemoracaoDaLista {...daLista} />}
      <div role="status">{perda && <XpQueSaiu aviso={perda} />}</div>
    </XpDaFicha>
  );
}

function ComemoracaoDaLista({ midia, titulo, xp }: MudancaDaLista & { xp: MudancaDeXp }) {
  const conclusao = useMemo(() => ({ xp, nota: null }), [xp]);
  return <Comemoracao midia={midia} titulo={titulo} conclusao={conclusao} />;
}

/** "−1.500 XP" e, se for o caso, "Você voltou ao nível 1". */
function XpQueSaiu({ aviso }: { aviso: AvisoDeXp }) {
  return (
    <div className="aviso-de-xp">
      <p className="aviso-de-xp-linha">
        <strong className="aviso-de-xp-numero">{aviso.xp}</strong>
        {/* A vírgula escondida separa as duas partes para o leitor de tela. */}
        {aviso.nivel && (
          <span>
            <span className="sr-only">,</span> {aviso.nivel}
          </span>
        )}
      </p>
    </div>
  );
}
