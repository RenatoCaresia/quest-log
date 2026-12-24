import Image from "next/image";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { Icone } from "@/components/Icone";
import { sair } from "./acoes";
import { AtivarToque } from "./AtivarToque";
import { BarraDeFitas } from "./BarraDeFitas";
import { BuscaDoApp } from "./BuscaDoApp";
import { ChipDoPerfil, ChipDoPerfilCarregando } from "./ChipDoPerfil";
import { EfeitoDeTroca } from "./EfeitoDeTroca";
import { Estante } from "./Estante";
import { GuardarOFuso } from "./GuardarOFuso";

// Páginas de quem entrou (S1-02). Quem não entrou nem chega aqui: o proxy manda para /entrar.
// Celular primeiro (S2-02): até 767 px a barra de fitas fica embaixo; a partir de 768 px
// (o "md" do Tailwind) a estante fica em cima.
export default function LayoutDoApp({ children }: Readonly<{ children: ReactNode }>) {
  return (
    // O campo de busca mora na barra, em cima ou embaixo, e entrega o que foi digitado à Busca.
    <BuscaDoApp>
      <header className="relative z-10 hidden min-h-[92px] flex-wrap items-center gap-x-8 gap-y-4 border-b border-borda bg-[#0b0812] px-10 py-4 md:flex">
        <Link
          href="/inicio"
          aria-label="Quest Log, início"
          className="rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-jogo"
        >
          <Image src="/logo-barra.svg" alt="" width={123} height={40} priority />
        </Link>
        <Estante
          perfil={
            <Suspense fallback={<ChipDoPerfilCarregando />}>
              <ChipDoPerfil />
            </Suspense>
          }
          sair={
            <form action={sair}>
              <button
                type="submit"
                aria-label="Sair"
                title="Sair"
                className="flex size-11 cursor-pointer items-center justify-center rounded-[10px] border-2 border-borda-forte bg-transparent text-texto-2 hover:border-creme hover:text-creme focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jogo"
              >
                <Icone nome="sair" tamanho={18} />
              </button>
            </form>
          }
        />
      </header>
      <EfeitoDeTroca>
        {/* Embaixo, no celular, sobra espaço para a barra de fitas não cobrir o fim da página. */}
        <main className="flex flex-1 flex-col px-6 pt-12 pb-[196px] md:px-10 md:pb-12">{children}</main>
      </EfeitoDeTroca>
      <BarraDeFitas />
      <GuardarOFuso />
      <AtivarToque />
    </BuscaDoApp>
  );
}
