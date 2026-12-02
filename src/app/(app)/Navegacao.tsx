"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icone } from "@/components/Icone";
import type { NomeDoIcone } from "@/lib/icones";

const itens: { href: string; texto: string; icone: NomeDoIcone }[] = [
  { href: "/inicio", texto: "Início", icone: "inicio" },
  { href: "/backlog", texto: "Backlog", icone: "backlog" },
  { href: "/quests", texto: "Quests", icone: "quests" },
];

const foco = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jogo";

/** Os links principais e a busca. Precisa do navegador para saber a página atual. */
export function Navegacao() {
  const caminho = usePathname();
  const naBusca = caminho.startsWith("/busca");

  return (
    <>
      <nav aria-label="Principal" className="flex gap-2">
        {itens.map((item) => {
          const atual = caminho === item.href || caminho.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={atual ? "page" : undefined}
              className={`flex h-12 items-center gap-2 rounded-[10px] px-4 text-[15px] font-bold no-underline ${foco} ${
                atual ? "bg-superficie-2 text-creme" : "text-texto-2 hover:text-creme"
              }`}
            >
              <Icone nome={item.icone} />
              {item.texto}
            </Link>
          );
        })}
      </nav>
      <Link
        href="/busca"
        aria-current={naBusca ? "page" : undefined}
        className={`flex h-12 max-w-[440px] min-w-0 flex-[1_1_280px] items-center gap-2.5 rounded-xl border-2 bg-superficie px-4 text-[15px] text-texto-2 no-underline ${foco} ${
          naBusca ? "border-creme" : "border-texto-2"
        }`}
      >
        <Icone nome="busca" className="shrink-0" />
        <span className="truncate">Buscar filme, série, jogo ou livro</span>
      </Link>
    </>
  );
}
