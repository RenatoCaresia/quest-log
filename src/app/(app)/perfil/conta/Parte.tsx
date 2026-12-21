import { useId, type ReactNode } from "react";
import estilos from "./Conta.module.css";

/** Uma parte da conta: o título no estilo dos outros do Perfil, e o cartão com o que ela tem. */
export function Parte({ titulo, children }: { titulo: string; children: ReactNode }) {
  const idDoTitulo = useId();
  return (
    <section aria-labelledby={idDoTitulo} className={estilos.parte}>
      <h2 id={idDoTitulo} className="m-0 text-rotulo font-bold tracking-[3px] text-texto-2 uppercase">
        {titulo}
      </h2>
      <div className="cartao-de-numero">{children}</div>
    </section>
  );
}
