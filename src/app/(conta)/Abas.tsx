import Link from "next/link";

type AbasProps = { atual: "criar-conta" | "entrar" };

const abas = [
  { href: "/criar-conta", id: "criar-conta", texto: "Criar conta" },
  { href: "/entrar", id: "entrar", texto: "Entrar" },
] as const;

/**
 * Troca entre criar conta e entrar. São links de verdade: cada aba tem o seu endereço. A página não
 * volta para o topo, porque as duas ficam no mesmo lugar.
 */
export function Abas({ atual }: AbasProps) {
  return (
    <nav aria-label="Conta" className="grid grid-cols-2 gap-1 rounded-xl bg-fundo p-1">
      {abas.map((aba) => {
        const ativa = aba.id === atual;
        return (
          <Link
            key={aba.id}
            href={aba.href}
            scroll={false}
            aria-current={ativa ? "page" : undefined}
            className={`flex h-11 items-center justify-center rounded-lg text-item font-bold no-underline transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jogo ${
              ativa ? "bg-creme text-fundo" : "text-texto-2 hover:text-creme"
            }`}
          >
            {aba.texto}
          </Link>
        );
      })}
    </nav>
  );
}
