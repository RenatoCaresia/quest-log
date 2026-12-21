"use client";

import { createContext, useContext, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { diaNoFuso } from "@/domain/datas";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import { useFuso } from "@/lib/fuso";
import { chaveDaFicha, lerCaderno, type Caderno } from "./registros";
import { descrever, inicial, type DadosDaFicha, type DiarioDaConta, type Mudanca } from "./diario-da-conta";
import { gravarDiario } from "./gravar-diario";

type Estado = {
  caderno: Caderno; versao: number; local: Caderno | null; aviso: string; erro: string;
  hoje: string; fuso: string; gravando: boolean; indisponivel: boolean;
  atualizar: (mudanca: Mudanca, versao: number) => Promise<boolean>;
  importar: () => Promise<void>;
  sessao: (dia: string, remover?: boolean) => void;
};
const Contexto = createContext<Estado | null>(null);

export function useCaderno() {
  const valor = useContext(Contexto);
  if (!valor) throw new Error("Faltou abrir a ficha.");
  return valor;
}

export function useRegistrarSessao() {
  const contexto = useContext(Contexto);
  return (dia: string, remover = false) => contexto?.sessao(dia, remover);
}

function ouvir(avisar: () => void) {
  window.addEventListener("storage", avisar);
  return () => window.removeEventListener("storage", avisar);
}

function ler(chave: string) {
  try {
    return window.localStorage.getItem(chave);
  } catch {
    return undefined;
  }
}

type Props = { item: ItemDoBacklog; conta: string; dados: DadosDaFicha | null; falhaSessoes: boolean; children: ReactNode };

export function CadernoDaObra({ item, conta, dados, falhaSessoes, children }: Props) {
  const chave = chaveDaFicha(conta, item);
  const fuso = useFuso();
  const hoje = diaNoFuso(new Date(), fuso);
  const texto = useSyncExternalStore(ouvir, () => ler(chave), () => null);
  const [mensagem, avisar] = useState("");
  const [erro, falhar] = useState("");
  const [gravando, aguardar] = useState(false);
  const ocupado = useRef(false);
  const [salvo, confirmar] = useState<DiarioDaConta>(inicial);
  const [sessoes, alterar] = useState<Record<string, boolean>>({});
  const remoto = dados?.diario ?? inicial;
  const atual = salvo.versao > remoto.versao ? salvo : remoto;
  const dias = new Set(dados?.repeticoes ?? []);
  for (const [dia, incluir] of Object.entries(sessoes)) {
    if (incluir) dias.add(dia);
    else dias.delete(dia);
  }
  const caderno: Caderno = {
    registros: atual.registros, escolha: atual.escolha, repeticoes: [...dias],
    eventos: [...(dados?.atividades ?? []).map((a) => descrever(a, item.midia)), ...atual.eventos],
  };
  let local: Caderno | null = null;
  let aviso = mensagem;
  if (texto === undefined) aviso = "O navegador bloqueou a leitura de registros antigos.";
  if (texto) {
    try {
      local = lerCaderno(texto);
    } catch {
      aviso = "Não foi possível ler a cópia antiga. Ela continua neste navegador.";
    }
  }

  async function atualizar(mudanca: Mudanca, versao: number) {
    if (!dados || ocupado.current) return false;
    ocupado.current = true;
    aguardar(true);
    falhar("");
    avisar("");
    try {
      const resposta = await gravarDiario({ conta, id: item.id, adicionadoEm: item.adicionadoEm, versao }, mudanca);
      if ("erro" in resposta) {
        falhar(resposta.erro);
        return false;
      }
      confirmar(resposta.salvo);
      return true;
    } catch {
      falhar("Não foi possível confirmar a gravação. Verifique sua conexão.");
      return false;
    } finally {
      ocupado.current = false;
      aguardar(false);
    }
  }

  async function importar() {
    if (!texto || !(await atualizar({ acao: "importar", texto }, atual.versao))) return;
    try {
      if (localStorage.getItem(chave) !== texto) {
        avisar("A cópia do navegador mudou durante a importação e foi mantida.");
        return;
      }
      localStorage.removeItem(chave);
      window.dispatchEvent(new Event("storage"));
      avisar("Registros importados para sua conta.");
    } catch {
      avisar("Registros importados. A cópia do navegador também foi mantida.");
    }
  }

  function sessao(dia: string, remover = false) {
    alterar((antes) => ({ ...antes, [dia]: !remover }));
  }

  return <Contexto value={{
    caderno, local, atualizar, importar, sessao, versao: atual.versao, hoje, fuso, gravando,
    indisponivel: !dados, erro: dados ? erro : "Não deu para abrir o diário. Recarregue a ficha.",
    aviso: aviso || (falhaSessoes ? "Não foi possível consultar as sessões anteriores." : ""),
  }}>{children}</Contexto>;
}
