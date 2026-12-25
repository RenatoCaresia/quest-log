"use client";

import { useLinkStatus } from "next/link";

/** Dentro de um link: enquanto a página dele não chega, o cartão continua aceso (Resultados.css). */
export function Abrindo() {
  const { pending } = useLinkStatus();
  return pending ? <span hidden data-abrindo /> : null;
}
