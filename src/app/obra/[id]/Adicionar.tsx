"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icone } from "@/components/Icone";
import { adicionarAoBacklog } from "@/lib/backlog/acoes";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";

export function Adicionar({ obra }: { obra: ResultadoDaBusca }) {
  const [espera, iniciar] = useTransition(),
    [erro, avisar] = useState(false);
  const router = useRouter();
  return (
    <div>
      <button
        className="botao botao-secundario"
        disabled={espera}
        onClick={() =>
          iniciar(async () => {
            avisar(false);
            try {
              const r = await adicionarAoBacklog(obra);
              if (r.resultado === "falhou") avisar(true);
              else router.push("/backlog/" + obra.id);
            } catch {
              avisar(true);
            }
          })
        }
      >
        <Icone nome="mais" tamanho={16} />
        {espera ? "Salvando…" : "Adicionar ao backlog"}
      </button>
      {erro && <p role="alert">Não foi possível adicionar. Tente de novo.</p>}
    </div>
  );
}
