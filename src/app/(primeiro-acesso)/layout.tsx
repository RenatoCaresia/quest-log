import Image from "next/image";
import type { ReactNode } from "react";

// O primeiro acesso (S2-01, wireframe W-02) fica fora da barra do app: a fita do Início
// levaria de volta para cá, e o campo da estante não contaria os itens. Só o logo em cima.
export default function LayoutDoPrimeiroAcesso({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <>
      <header className="flex min-h-[72px] items-center border-b border-borda bg-[#0b0812] px-6 py-4 md:min-h-[92px] md:px-10">
        <Image src="/logo-barra.svg" alt="Quest Log" width={123} height={40} priority />
      </header>
      <main className="flex flex-1 flex-col px-6 pt-8 md:px-10 md:pt-12">{children}</main>
    </>
  );
}
