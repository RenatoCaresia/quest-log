"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { sufixoDoCadastro } from "@/lib/conta/convite-inicial";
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
export function Abas(props: AbasProps) {
  // Reserve a altura das abas. Um link provisório sem o destino perde a obra
  // ou o convite se a pessoa tocar antes de o navegador ler o endereço.
  const espacoDasAbas = (
    <div aria-hidden="true" className="rounded-xl bg-fundo p-1">
      <div className="h-11" />
    </div>
  );
  return (
    <Suspense fallback={espacoDasAbas}>
      <AbasComDestino {...props} />
    </Suspense>
  );
}

function AbasComDestino(props: AbasProps) {
  const sufixo = sufixoDoCadastro(useSearchParams().get("proximo"));
  return <Links {...props} sufixo={sufixo} />;
}

function Links({ atual, sufixo }: AbasProps & { sufixo: string }) {
  return (
    <nav aria-label="Conta" className="grid grid-cols-2 gap-1 rounded-xl bg-fundo p-1">
      {abas.map((aba) => {
        const ativa = aba.id === atual;
        return (
          <Link
            key={aba.id}
            href={aba.href + sufixo}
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
