"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { gravacoesDoBacklog } from "@/lib/backlog/gravacoes";
import type { Midia } from "@/lib/busca/resultado";

const BUSCA = "/busca";

/** De onde a pessoa saiu da lista, para a volta da ficha devolver o filtro, a posição e o foco. */
export type SaidaDaLista = { id: string; filtro: Midia | null; rolagem: number };

type Busca = {
  /** O que foi digitado no campo da barra, em cima no computador e embaixo no celular. */
  termo: string;
  digitar: (termo: string) => void;
  /** Muda a cada Enter no campo, para a tela buscar na hora. */
  confirmacoes: number;
  confirmar: () => void;
  /** Vai para a página da Busca, guardando a tela para onde o fechar volta. */
  abrir: () => void;
  fechar: () => void;
  /** Um resultado abriu a ficha dele: a busca fica guardada até a pessoa voltar ou ir embora. */
  sairParaAFicha: (saida: SaidaDaLista) => void;
  /** De onde a pessoa saiu, sem apagar: a tela usa o filtro antes de a lista existir. */
  verASaida: () => SaidaDaLista | null;
  /** De onde a pessoa saiu, uma vez só: depois disso, a volta já aconteceu. */
  voltarALista: () => SaidaDaLista | null;
  /** Adicionar ou trocar deu XP: o nível da barra do computador é pedido de novo (QL-03). */
  atualizarONivel: () => void;
};

/** Se o endereço é o da página que a Busca abriu: a ficha do backlog ou a da mídia. */
function ehAPagina(caminho: string, id: string | null): boolean {
  return id !== null && (caminho === `/backlog/${id}` || caminho === `${BUSCA}/${id}`);
}

const ContextoDaBusca = createContext<Busca | null>(null);

/**
 * A busca de todas as telas do app. O campo mora na barra, que não muda quando a tela muda: assim
 * o foco (e o teclado do celular) continua nele quando a pessoa sai de outra tela para a Busca. O
 * termo é um só para o computador e o celular, então mudar o tamanho da janela não o perde.
 */
export function BuscaDoApp({ children }: { children: ReactNode }) {
  const caminho = usePathname() ?? "";
  const router = useRouter();
  const [termo, setTermo] = useState("");
  const [confirmacoes, setConfirmacoes] = useState(0);
  const anterior = useRef(caminho);
  // Para onde o fechar volta: a tela em que o campo foi usado, com os filtros do endereço, ou a
  // tela anterior, quando a pessoa chegou por um link.
  const marcada = useRef<string | null>(null);
  const origem = useRef<string | null>(null);
  const saida = useRef<SaidaDaLista | null>(null);
  // O id do título que a Busca abriu: a página dele é a ficha do backlog ou, se ele não está lá, a da
  // mídia, que leva à ficha quando a pessoa adiciona.
  const aberto = useRef<string | null>(null);

  useEffect(() => {
    const de = anterior.current;
    if (de === caminho) return;
    anterior.current = caminho;
    const daFicha = ehAPagina(de, aberto.current);
    if (caminho === BUSCA) {
      if (!daFicha) origem.current = marcada.current ?? de;
      marcada.current = null;
      aberto.current = null;
      return;
    }
    if ((de === BUSCA || daFicha) && ehAPagina(caminho, aberto.current)) return;
    // Sair da Busca, ou da ficha que ela abriu, limpa o campo: a próxima começa com o "Em alta".
    saida.current = null;
    aberto.current = null;
    if (de === BUSCA || daFicha) setTermo("");
  }, [caminho]);

  const digitar = useCallback((novo: string) => {
    saida.current = null;
    setTermo(novo);
  }, []);
  const verASaida = useCallback(() => saida.current, []);

  const valor = useMemo<Busca>(
    () => ({
      termo,
      digitar,
      confirmacoes,
      confirmar: () => setConfirmacoes((vez) => vez + 1),
      abrir() {
        saida.current = null;
        if (!ehAPagina(window.location.pathname, aberto.current)) marcada.current = window.location.pathname + window.location.search;
        router.push(BUSCA);
      },
      fechar() {
        const destino = origem.current ?? "/inicio";
        // Com um item a caminho do servidor, o Backlog abriria sem ele.
        void gravacoesDoBacklog.esperar().then(() => router.push(destino));
      },
      sairParaAFicha(nova) {
        saida.current = nova;
        aberto.current = nova.id;
      },
      verASaida,
      voltarALista() {
        const daqui = saida.current;
        saida.current = null;
        return daqui;
      },
      atualizarONivel: () => router.refresh(),
    }),
    [termo, digitar, confirmacoes, verASaida, router],
  );
  return <ContextoDaBusca value={valor}>{children}</ContextoDaBusca>;
}

/** A busca do app, ou null fora dele (no primeiro acesso e nos testes). */
export function useBuscaDoApp() {
  return useContext(ContextoDaBusca);
}

/**
 * Liga um campo da barra ao termo do app. O campo não é controlado: num aparelho mais lento, dá
 * para digitar antes de o JavaScript carregar, e o React apagaria o texto. Quando a barra carrega,
 * ela entrega o que já estiver lá; depois, o campo acompanha o que mudou fora dele. Devolve a ref
 * para o <input>.
 */
export function useCampoDaBusca() {
  const campo = useRef<HTMLInputElement>(null);
  const busca = useBuscaDoApp();
  const termo = busca?.termo ?? "";
  const ultimo = useRef(termo);

  useEffect(() => {
    const digitado = campo.current?.value ?? "";
    if (digitado) busca?.digitar(digitado);
    // Só uma vez, ao carregar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (termo === ultimo.current) return;
    ultimo.current = termo;
    if (campo.current && campo.current.value !== termo) campo.current.value = termo;
  }, [termo]);
  return campo;
}
