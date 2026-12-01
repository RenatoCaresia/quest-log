import type { ReactNode } from "react";

type BotaoProps = {
  children: ReactNode;
  type?: "button" | "submit";
};

export function Botao({ children, type = "button" }: BotaoProps) {
  return <button type={type}>{children}</button>;
}
