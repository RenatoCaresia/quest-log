"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ComemorarNaBusca } from "@/app/(app)/busca/ComemorarNaBusca";
import { EscolherStatus } from "@/app/(app)/busca/EscolherStatus";
import { Icone } from "@/components/Icone";
import type { StatusDoItem } from "@/domain/backlog/status";
import { adicionarAoBacklog } from "@/lib/backlog/acoes";
import type { ComemoracaoNaBusca } from "@/lib/backlog/na-busca";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";

/**
 * Adicionar pela página de um título, com a seta de escolher o status, como em todo lugar que adiciona
 * (QL-03). `destino` é a ficha que abre depois de gravar. Ela entra no lugar desta página, que já não
 * serve. O que deu XP comemora antes.
 */
export function Adicionar({ obra, destino = "/backlog/" + obra.id }: { obra: ResultadoDaBusca; destino?: string }) {
  const [espera, iniciar] = useTransition();
  const [erro, avisar] = useState(false);
  const [festa, comemorar] = useState<ComemoracaoNaBusca | null>(null);
  const router = useRouter();

  function adicionar(status: StatusDoItem) {
    if (espera) return;
    iniciar(async () => {
      avisar(false);
      const { resultado, xp } = await adicionarAoBacklog(obra, status).catch(() => ({ resultado: "falhou" as const, xp: undefined }));
      if (resultado === "falhou") avisar(true);
      else if (xp && xp.depois > xp.antes) comemorar({ resultado: obra, status, xp });
      else router.replace(destino);
    });
  }

  return (
    <section aria-label="Adicionar">
      <div className="previa-da-busca-acoes max-w-[380px]">
        <button type="button" className="botao botao-principal" aria-disabled={espera} onClick={() => adicionar("quero")}>
          <Icone nome="mais" tamanho={16} />
          {espera ? "Salvando…" : "Adicionar ao backlog"}
        </button>
        <EscolherStatus resultado={obra} status={null} aoEscolher={(_, __, para) => adicionar(para)} />
      </div>
      {erro && (
        <p role="alert" className="mt-3 mb-0 text-detalhe text-filme">
          Não foi possível adicionar. Tente de novo.
        </p>
      )}
      {festa && <ComemorarNaBusca comemoracao={festa} voltar="Abrir a ficha" aoFechar={() => router.replace(destino)} />}
    </section>
  );
}
