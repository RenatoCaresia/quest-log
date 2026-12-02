import type { Metadata } from "next";
import { FormSenhaNova } from "./FormSenhaNova";

export const metadata: Metadata = { title: "Senha nova · Quest Log" };

export default function PaginaSenhaNova() {
  return <FormSenhaNova />;
}
