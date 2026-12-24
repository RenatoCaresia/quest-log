import type { ReactNode } from "react";
import { PrateleiraVazia } from "@/app/(app)/busca/PecasDaBusca";

/** Uma tela que não abriu, com a cara do app: o que houve e a saída. */
export function TelaDeErro({ titulo, texto, children }: { titulo: string; texto: string; children: ReactNode }) {
  return (
    <div className="m-auto flex flex-col items-center gap-2 px-6">
      <PrateleiraVazia titulo={titulo} texto={texto} ehATela />
      {children}
    </div>
  );
}
