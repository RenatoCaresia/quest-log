import Image from "next/image";
import type { ReactNode } from "react";
import { AssinaturaAstralyze } from "@/components/AssinaturaAstralyze";
import { Icone } from "@/components/Icone";
import type { NomeDoIcone } from "@/lib/icones";

// Telas de conta (wireframe W-01): apresentação à esquerda, formulário à direita.
// No celular, a apresentação fica em cima.
const midias: { nome: string; icone: NomeDoIcone; fundo: string }[] = [
  { nome: "FILME", icone: "claquete", fundo: "bg-filme" },
  { nome: "SÉRIE", icone: "tv", fundo: "bg-serie" },
  { nome: "JOGO", icone: "controle", fundo: "bg-jogo" },
  { nome: "LIVRO", icone: "livro", fundo: "bg-livro" },
];

export default function LayoutDaConta({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-12 md:px-10 md:py-16">
      <div className="flex w-full max-w-[1160px] flex-wrap items-center gap-x-16 gap-y-12">
        <section className="flex min-w-0 flex-[1_1_460px] flex-col gap-8">
          <div className="linhas-de-varredura max-w-[520px]">
            <Image src="/logo.svg" alt="Quest Log" width={1054} height={693} priority className="h-auto w-full" />
          </div>
          <p className="m-0 max-w-[460px] text-subtitulo leading-[1.6] text-texto-2">
            Filmes, séries, jogos e livros num lugar só. Cada título que você termina vale XP, você
            sobe de nível e desbloqueia conquistas.
          </p>
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
            {midias.map((midia) => (
              <li
                key={midia.nome}
                className={`inline-flex h-8 items-center gap-2 rounded-lg px-3 text-xs font-bold tracking-[2px] text-fundo ${midia.fundo}`}
              >
                <Icone nome={midia.icone} tamanho={16} />
                {midia.nome}
              </li>
            ))}
          </ul>
          <AssinaturaAstralyze />
        </section>

        <div className="box-border flex max-w-[480px] min-w-0 flex-[1_1_400px] flex-col gap-6 rounded-2xl bg-superficie p-6 md:p-8">
          {children}
        </div>
      </div>
    </main>
  );
}
