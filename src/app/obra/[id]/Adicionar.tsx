"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icone } from "@/components/Icone";
import { adicionarAoBacklog } from "@/lib/backlog/acoes";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";

/** `destino` é a ficha que abre depois de gravar. Ela entra no lugar desta página, que já não serve. */
export function Adicionar({ obra, destino = "/backlog/" + obra.id }: { obra: ResultadoDaBusca; destino?: string }) {
  const [espera, iniciar] = useTransition(),
    [erro, avisar] = useState(false);
  const router = useRouter();
  return (
    <div>
      <button
        className="botao botao-principal"
        disabled={espera}
        onClick={() =>
          iniciar(async () => {
            avisar(false);
            try {
              const r = await adicionarAoBacklog(obra);
              if (r.resultado === "falhou") avisar(true);
              else router.replace(destino);
            } catch {
              avisar(true);
            }
          })
        }
      >
        <Icone nome="mais" tamanho={16} />
        {espera ? "Salvando…" : "Adicionar ao backlog"}
      </button>
      {erro && <p role="alert" className="mt-3 mb-0 text-detalhe text-filme">Não foi possível adicionar. Tente de novo.</p>}
    </div>
  );
}
