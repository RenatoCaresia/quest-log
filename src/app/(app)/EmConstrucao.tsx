import type { ReactNode } from "react";

/** Página que ainda não foi feita: só o título e o que ela vai ter. */
export function EmConstrucao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-[1160px] flex-col gap-4">
      <h1 className="m-0 text-titulo-celular md:text-titulo leading-[1.1] font-bold tracking-[-1px]">{titulo}</h1>
      <p className="m-0 max-w-[560px] text-base leading-[1.6] text-texto-2">{children}</p>
      <p className="m-0 text-rotulo font-bold tracking-[3px] text-texto-2">EM CONSTRUÇÃO</p>
    </div>
  );
}
