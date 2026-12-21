"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { diaNoFuso } from "@/domain/datas";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import { useFuso } from "@/lib/fuso";
import { acompanhar, chaveDaFicha, lerCaderno, vazio, type Caderno } from "./registros";

type Atualizar = (editar: (atual: Caderno) => Caderno) => boolean;
type Estado = { caderno: Caderno; atualizar: Atualizar; erro: string; hoje: string; fuso: string };
const Contexto = createContext<Estado | null>(null);

export function useCaderno() {
  const valor = useContext(Contexto);
  if (!valor) throw new Error("Faltou abrir a ficha.");
  return valor;
}

export function useRegistrarSessao() {
  const contexto = useContext(Contexto);
  return (dia: string, remover = false) => contexto?.atualizar((atual) => {
    const outros = atual.repeticoes.filter((d) => d !== dia);
    return { ...atual, repeticoes: remover ? outros : [dia, ...outros] };
  });
}

const AVISO = "Não foi possível guardar neste navegador. Verifique o espaço e as permissões de armazenamento.";
const MUDOU = "quest-log:diario";
function ouvir(avisar: () => void) {
  window.addEventListener("storage", avisar);
  window.addEventListener(MUDOU, avisar);
  return () => {
    window.removeEventListener("storage", avisar);
    window.removeEventListener(MUDOU, avisar);
  };
}

function ler(chave: string) {
  try {
    return window.localStorage.getItem(chave);
  } catch {
    return undefined;
  }
}

export function CadernoDaObra({ item, conta, children }: { item: ItemDoBacklog; conta: string; children: ReactNode }) {
  const chave = chaveDaFicha(conta, item);
  const fuso = useFuso();
  const hoje = diaNoFuso(new Date(), fuso);
  const texto = useSyncExternalStore(ouvir, () => ler(chave), () => null);
  const caderno = useMemo(() => {
    try {
      return texto === undefined ? null : lerCaderno(texto);
    } catch {
      return null;
    }
  }, [texto]);
  const [falhou, marcarFalha] = useState(false);
  const atualizar = useCallback<Atualizar>((editar) => {
    try {
      // Reler antes de editar preserva os outros registros, inclusive os de outra aba.
      const atual = lerCaderno(window.localStorage.getItem(chave));
      const novo = editar(atual);
      if (atual !== novo) {
        window.localStorage.setItem(chave, JSON.stringify(novo));
        window.dispatchEvent(new Event(MUDOU));
      }
      marcarFalha(false);
      return true;
    } catch {
      marcarFalha(true);
      return false;
    }
  }, [chave]);

  const anterior = useRef(item);
  useEffect(() => {
    const antes = anterior.current;
    anterior.current = item;
    if (antes === item || antes.id !== item.id) return;
    atualizar((atual) => acompanhar(atual, antes, item, fuso, hoje));
  }, [item, atualizar, fuso, hoje]);

  const erro = falhou || !caderno ? AVISO : "";
  return <Contexto value={{ caderno: caderno ?? vazio, atualizar, erro, hoje, fuso }}>{children}</Contexto>;
}
