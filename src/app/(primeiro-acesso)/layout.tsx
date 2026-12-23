import Image from "next/image";
import type { ReactNode } from "react";

export default function LayoutDoPrimeiroAcesso({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <>
      <header className="mx-auto flex w-full max-w-[1160px] px-5 py-4 md:px-8 md:py-5">
        <Image src="/logo-barra.svg" alt="Quest Log" className="h-auto w-[94px] md:w-32" width={123} height={40} priority />
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
    </>
  );
}
