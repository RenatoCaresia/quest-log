import { Suspense } from "react";
import type { Metadata } from "next";
import { FormCriarConta } from "./FormCriarConta";

export const metadata: Metadata = { title: "Criar conta · Quest Log" };

export default function PaginaCriarConta() {
  return <Suspense fallback={null}><FormCriarConta /></Suspense>;
}
