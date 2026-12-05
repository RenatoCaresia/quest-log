"use client";

import { usePathname } from "next/navigation";
import { AssinaturaAstralyze } from "@/components/AssinaturaAstralyze";

/**
 * O "Um projeto Astralyze" aparece só na página de entrar (pedido do Renato em 05/12/2026).
 * As outras telas de conta usam o mesmo layout, por isso a escolha é pelo endereço.
 */
export function AssinaturaNaEntrada() {
  return usePathname() === "/entrar" ? <AssinaturaAstralyze /> : null;
}
