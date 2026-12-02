import type { Metadata } from "next";
import { FormEsqueciASenha } from "./FormEsqueciASenha";

export const metadata: Metadata = { title: "Esqueci a senha · Quest Log" };

export default function PaginaEsqueciASenha() {
  return <FormEsqueciASenha />;
}
