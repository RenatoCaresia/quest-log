"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Botao } from "@/components/Botao";
import { Icone } from "@/components/Icone";
import { QuemVe } from "@/components/QuemVe";
import type { Publicacao } from "@/lib/conta/publicacoes";
import type { quemVeOQue } from "@/lib/conta/visibilidade";
import { Janela } from "../../quests/Janela";
import { CartaoPublico, type PropsDoCartaoPublico } from "../CartaoPublico";
import estilos from "./QuemVeOQue.module.css";

type Props = {
  ve: ReturnType<typeof quemVeOQue>;
  /** null se o servidor não respondeu: a tela fica sem a prévia. */
  cartao: PropsDoCartaoPublico | null;
  publicacoes: Publicacao[] | null;
};

const linhas = (textos: string[]) => textos.map((texto) => <p key={texto}>{texto}</p>);

/**
 * Quem vê o quê em Minha conta (QL-12, 26/12/2026): o resumo com a escolha de agora, o cartão como um visitante o vê
 * e o que a pessoa publicou, para achar e apagar.
 */
export function QuemVeOQue({ ve, cartao, publicacoes }: Props) {
  const janela = useRef<HTMLDialogElement>(null);
  const [aberta, abrir] = useState<"cartao" | "publicacoes" | null>(null);
  return (
    <>
      <QuemVe porExtenso ve={{ todos: linhas(ve.todos), amigos: linhas(ve.amigos), eu: linhas(ve.eu) }} />
      <div className={estilos.acoes}>
        {cartao && <Botao variante="secundario" onClick={() => abrir("cartao")}>Ver meu cartão público</Botao>}
        {!!publicacoes?.length && <Botao variante="secundario" onClick={() => abrir("publicacoes")}>O que publiquei ({publicacoes.length})</Botao>}
        <Link href="/inicio/amigos?janela=privacidade" className={estilos.privacidade}>
          Mudar o que os amigos veem <Icone nome="avancar" tamanho={16} />
        </Link>
      </div>
      {!publicacoes && <p role="alert" className="aviso-da-busca m-0">Não deu para listar o que você publicou agora. Recarregue a página.</p>}
      {aberta && (
        <Janela ref={janela} titulo={aberta === "cartao" ? "Seu cartão público" : "O que publiquei"} comecarPeloTitulo aoFechar={() => abrir(null)}>
          {aberta === "cartao" && cartao && <CartaoPublico {...cartao} />}
          {aberta === "publicacoes" && (
            <>
              <p className="m-0 text-item leading-[1.6] text-texto-2">Toque para abrir na obra. É lá que você edita ou exclui.</p>
              <ul className={estilos.publicacoes}>
                {publicacoes?.map(({ id, titulo, tipo, texto, dia, endereco }) => (
                  <li key={id}>
                    {/* O Next guarda esta tela como ela estava: sem fechar, a janela continuaria aberta na volta. */}
                    <Link href={endereco} onClick={() => janela.current?.close()}>
                      <span>
                        <strong>{titulo}</strong>
                        <small>{tipo} · {dia}</small>
                        {texto && <span className={estilos.trecho}>{texto}</span>}
                      </span>
                      <Icone nome="avancar" tamanho={16} />
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
          <Botao variante="secundario" onClick={() => janela.current?.close()}>Fechar</Botao>
        </Janela>
      )}
    </>
  );
}
