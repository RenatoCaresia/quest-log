import Image from "next/image";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { Icone } from "@/components/Icone";
import { sair } from "./acoes";
import { ChipDoPerfil, ChipDoPerfilCarregando } from "./ChipDoPerfil";
import { Navegacao } from "./Navegacao";

// Páginas de quem entrou (S1-02). Quem não entrou nem chega aqui: o proxy manda para /entrar.
export default function LayoutDoApp({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <>
      <header className="flex min-h-[84px] flex-wrap items-center gap-x-8 gap-y-4 border-b border-borda bg-[#0b0812] px-6 py-3.5 md:px-10">
        <Link
          href="/inicio"
          aria-label="Quest Log, início"
          className="rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-jogo"
        >
          <Image src="/logo-barra.svg" alt="" width={123} height={40} priority />
        </Link>
        <Navegacao />
        <div className="ml-auto flex items-center gap-4">
          <Suspense fallback={<ChipDoPerfilCarregando />}>
            <ChipDoPerfil />
          </Suspense>
          <form action={sair}>
            <button
              type="submit"
              className="flex min-h-11 cursor-pointer items-center gap-2 rounded-[10px] border-0 bg-transparent px-3 text-[15px] font-bold text-texto-2 hover:text-creme focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jogo"
            >
              <Icone nome="sair" />
              Sair
            </button>
          </form>
        </div>
      </header>
      <main className="flex flex-1 flex-col px-6 py-12 md:px-10">{children}</main>
    </>
  );
}
