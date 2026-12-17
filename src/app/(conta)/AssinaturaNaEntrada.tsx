"use client";

import { usePathname } from "next/navigation";
import { AssinaturaAstralyze } from "@/components/AssinaturaAstralyze";

/**
 * O "Um projeto Astralyze" aparece só na página de entrar (pedido do Renato em 05/12/2026).
 * As outras telas de conta usam o mesmo layout, por isso a escolha é pelo endereço. No computador,
 * elas guardam o lugar dela: senão, numa janela baixa, só "Entrar" teria a barra de rolagem, e tudo
 * andaria para o lado ao trocar de aba.
 */
export function AssinaturaNaEntrada() {
  return usePathname() === "/entrar" ? <AssinaturaAstralyze /> : <div aria-hidden="true" className="hidden h-10 lg:block" />;
}
