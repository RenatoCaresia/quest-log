"use client";

import { useOptimistic, useRef, useState, useTransition } from "react";
import { diaDoStatus } from "@/domain/backlog/data-do-status";
import { dataDoDia } from "@/domain/datas";
import { nomeDoStatus } from "@/domain/backlog/status";
import { mudarDataDoItem } from "@/lib/backlog/acoes";
import { gravarNaFicha } from "@/lib/backlog/gravacoes";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import { ERRO_DA_DATA, perguntaDaData } from "@/lib/backlog/mudar-data";
import { useFuso } from "@/lib/fuso";
import { vibrar } from "@/lib/vibrar";
import { Janela } from "../../quests/Janela";
import { useTextoDoStatus } from "../StatusComData";
import { useXpDaFicha } from "./AvisoDeXp";
import { CalendarioDaData } from "./CalendarioDaData";

type Props = {
  item: Pick<ItemDoBacklog, "id" | "status" | "midia" | "statusDesde" | "dataDoStatus">;
  /** No app, a Server Action; nos testes, de mentira. */
  mudar?: typeof mudarDataDoItem;
};

/**
 * O status com a data na ficha: "Lendo · desde 12 de novembro" (QL-04). Ao escolher outro na fileira,
 * a linha muda na hora, com "salvando…" no lugar da data, que só o servidor sabe; se ele recusar, ela
 * volta (documento de ajustes de UX, 17/12/2026). A troca tem movimento; abrir a ficha, não.
 *
 * A data é da pessoa: "Mudar data" abre o calendário, e o dia escolhido aparece aqui antes de o
 * servidor gravar. Quero não tem: a data dele é a de quando o título entrou no backlog.
 */
export function LinhaDoStatus({ item, mudar = mudarDataDoItem }: Props) {
  const { destino } = useXpDaFicha();
  const fuso = useFuso();
  const [data, mostrarData] = useOptimistic(item.dataDoStatus);
  const [gravando, iniciar] = useTransition();
  const [aberta, setAberta] = useState(false);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const janela = useRef<HTMLDialogElement>(null);
  const gravado = useTextoDoStatus({ ...item, dataDoStatus: data });
  const status = destino ?? item.status;
  const linha = destino ? `${nomeDoStatus(destino, item.midia)} · salvando…` : gravado;
  const texto = linha.replace(/^Quero · /, "Na lista · ");

  // Só o que a pessoa troca tem movimento: o status ou a data, e não o fuso do navegador, que chega depois.
  const mostrado = `${status} ${data}`;
  const [anterior, setAnterior] = useState(mostrado);
  const [mudou, setMudou] = useState(false);
  if (mostrado !== anterior) {
    setAnterior(mostrado);
    setMudou(true);
  }

  function escolher(dia: string) {
    janela.current?.close();
    if (dia === diaDoStatus({ ...item, dataDoStatus: data }, fuso)) return;
    vibrar(8);
    setErro("");
    setAviso("");
    iniciar(async () => {
      mostrarData(dia);
      await gravarNaFicha(async () => {
        // Sem rede, a Server Action lança o erro em vez de responder: para a tela, é a mesma falha.
        const resposta = await mudar(item.id, dia).catch(() => ({ erro: ERRO_DA_DATA }));
        if (resposta.erro) {
          setErro(resposta.erro);
          return false;
        }
        setAviso(`Data mudada para ${dataDoDia(dia, { agora: new Date(), fuso })}.`);
        return true;
      });
    });
  }

  const ocupada = gravando || destino !== null;
  return (
    <div className="flex flex-col items-start gap-1">
      <div className="linha-do-status-com-data">
        {/* A chave nova faz o navegador tocar a animação a cada troca. */}
        <p key={mostrado} className="linha-do-status" data-mudou={mudou || undefined}>
          {texto}
        </p>
        {status !== "quero" && (
          <button
            type="button"
            className="botao-texto mudar-data"
            // Enquanto grava, o botão continua com o foco: um disabled o perderia.
            aria-disabled={ocupada || undefined}
            onClick={() => !ocupada && setAberta(true)}
          >
            {gravando ? "Salvando…" : "Mudar data"}
          </button>
        )}
      </div>
      {erro && (
        <p role="alert" className="m-0 text-detalhe text-filme">
          {erro}
        </p>
      )}
      <p role="status" className="sr-only">
        {aviso}
      </p>
      {aberta && (
        <Janela ref={janela} titulo={perguntaDaData(item.status, item.midia)} comecarPeloTitulo aoFechar={() => setAberta(false)}>
          <CalendarioComHoje item={{ ...item, dataDoStatus: data }} fuso={fuso} escolher={escolher} />
          <p className="m-0 text-detalhe leading-[1.5] text-texto-2">
            Seu XP, suas quests e suas metas não mudam: contam pelo dia do registro.
          </p>
          <button type="button" className="botao botao-secundario self-start" onClick={() => janela.current?.close()}>
            Cancelar
          </button>
        </Janela>
      )}
    </div>
  );
}

/** O "hoje" é o de quando a janela abriu, e não o de quando a página carregou. */
function CalendarioComHoje({ item, fuso, escolher }: { item: Props["item"]; fuso: string; escolher: (dia: string) => void }) {
  const [agora] = useState(() => new Date());
  return <CalendarioDaData relogio={{ agora, fuso }} escolhido={diaDoStatus(item, fuso)} escolher={escolher} />;
}
