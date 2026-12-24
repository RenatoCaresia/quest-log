"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icone } from "@/components/Icone";
import { jaGanhouParaOPerfil, novoNoPerfil } from "@/domain/conta/itens";
import { marcarItens } from "@/lib/perfil/marcar-itens";
import estilos from "./NovoNoPerfil.module.css";

type Props = {
  /** Os itens a avisar, como o banco os guarda: "fundo:locadora". */
  itens: readonly string[];
  /** Os de antes dos avisos são contados, e não citados um a um. */
  deAntes?: boolean;
  /** Ainda não é a hora dele: guarda o lugar na tela, sem aparecer nem contar como avisado. */
  esperando?: boolean;
  marcar?: typeof marcarItens;
};

/**
 * "Novo no seu perfil: fundo Locadora", com o caminho para "Editar perfil" (QL-13, fatia 10). Só conta como avisado
 * quando aparece mesmo na tela: quem não viu na comemoração vê no Início.
 */
export function NovoNoPerfil({ itens, deAntes = false, esperando = false, marcar = marcarItens }: Props) {
  // Um texto, para uma lista igual vinda de novo do servidor não avisar outra vez.
  const chaves = itens.join(" ");
  const aviso = (deAntes ? jaGanhouParaOPerfil : novoNoPerfil)(itens);
  useEffect(() => {
    if (chaves && !esperando) void marcar(chaves.split(" "), false).catch(() => {});
  }, [chaves, esperando, marcar]);
  if (!aviso) return null;
  return (
    <p className={estilos.novo} data-esperando={esperando || undefined}>
      <Icone nome="perfil" tamanho={18} className={estilos.icone} />
      <span>{aviso.texto}</span>
      {/* No Perfil, a comemoração está numa janela por cima do cartão: ela fecha para dar lugar a "Editar perfil". */}
      <Link href={aviso.href} className="link-solto" onClick={(evento) => evento.currentTarget.closest("dialog")?.close()}>
        Editar perfil
      </Link>
    </p>
  );
}

/** Os avisos do Início, uma vez só: o Next guarda a página escondida ao sair, e na volta eles já foram vistos. */
export function AvisosDosItens({ deAntes, novos }: { deAntes: readonly string[]; novos: readonly string[] }) {
  const [visto, setVisto] = useState<string | null>(null);
  const naTela = useRef(false);
  const chaves = [...deAntes, ...novos].join(" ");
  useEffect(() => {
    naTela.current = true;
    return () => {
      naTela.current = false;
      // No modo estrito do desenvolvimento, o React desfaz e refaz o efeito na hora, com a tela ainda à vista.
      queueMicrotask(() => {
        if (!naTela.current) setVisto(chaves);
      });
    };
  }, [chaves]);
  if (!chaves || visto === chaves) return null;
  return (
    <div className={estilos.noInicio}>
      {deAntes.length > 0 && <NovoNoPerfil itens={deAntes} deAntes />}
      {novos.length > 0 && <NovoNoPerfil itens={novos} />}
    </div>
  );
}
