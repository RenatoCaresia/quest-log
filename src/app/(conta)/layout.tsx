import Image from "next/image";
import type { ReactNode } from "react";
import { IconeDaMidia } from "@/components/IconeDaMidia";
import { AssinaturaNaEntrada } from "./AssinaturaNaEntrada";
import type { Midia } from "@/lib/busca/resultado";

// Telas de conta (wireframe W-01). No computador, a apresentação à esquerda e o formulário à direita.
// No celular, o logo menor, o formulário logo embaixo dele e, depois, a apresentação: quem abre a tela
// já vê o botão, sem arrastar (decidido em 17/12/2026).
const midias: { nome: string; midia: Midia; fundo: string }[] = [
  { nome: "FILME", midia: "filme", fundo: "bg-filme" },
  { nome: "SÉRIE", midia: "serie", fundo: "bg-serie" },
  { nome: "JOGO", midia: "jogo", fundo: "bg-jogo" },
  { nome: "LIVRO", midia: "livro", fundo: "bg-livro" },
];

// A tela começa sempre na mesma altura (.tela-da-conta, em globals.css), e não centralizada pelo que
// tem dentro: trocar de aba, ou aparecer um erro, não move nada do lugar.
export default function LayoutDaConta({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <main className="tela-da-conta">
      <div className="linhas-de-varredura tela-da-conta-logo">
        <Image src="/logo.svg" alt="Quest Log" width={1054} height={693} priority className="h-auto w-full" />
      </div>

      <div className="tela-da-conta-cartao">{children}</div>

      <section className="tela-da-conta-apresentacao">
        <p className="m-0 max-w-[460px] text-corpo leading-[1.6] text-texto-2 lg:text-subtitulo">
          Filmes, séries, jogos e livros num lugar só. Cada título que você termina vale XP, você
          sobe de nível e desbloqueia conquistas.
        </p>
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0 max-[479px]:grid max-[479px]:grid-cols-2">
          {midias.map(({ nome, midia, fundo }) => (
            <li
              key={midia}
              className={`inline-flex h-8 items-center gap-2 rounded-lg px-3 text-xs font-bold tracking-[2px] text-fundo ${fundo}`}
            >
              <IconeDaMidia midia={midia} tamanho={16} />
              {nome}
            </li>
          ))}
        </ul>
        <AssinaturaNaEntrada />
      </section>
    </main>
  );
}
