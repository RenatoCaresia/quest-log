import type { ReactNode } from "react";
import { Icone } from "@/components/Icone";
import type { NomeDoIcone } from "@/lib/icones";

// Os avisos das telas de conta (wireframe W-01). O vermelho fica só para erro de verdade.
// role="alert": o leitor de tela anuncia o aviso assim que ele aparece.

export function AvisoNeutro({ icone, children }: { icone: NomeDoIcone; children: ReactNode }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-[10px] border-2 border-borda-forte bg-superficie-2 px-3.5 py-3 text-[15px] leading-normal"
    >
      <Icone nome={icone} className="mt-0.5 shrink-0" />
      <div className="flex flex-col items-start">{children}</div>
    </div>
  );
}

export function AvisoDeErro({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-[10px] border-2 border-filme bg-[#1f0e10] px-3.5 py-3 text-[15px] leading-normal"
    >
      <Icone nome="alerta" className="mt-0.5 shrink-0 text-filme" />
      <span>{children}</span>
    </div>
  );
}
