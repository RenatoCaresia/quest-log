import type { ReactNode } from "react";

type BotaoProps = {
  children: ReactNode;
  type?: "button" | "submit";
};

export function Botao({ children }: BotaoProps) {
  return <button type="button">{children}</button>;
}
