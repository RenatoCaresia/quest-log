import type { ComponentProps } from "react";

type BotaoProps = Omit<ComponentProps<"button">, "type"> & {
  type?: "button" | "submit";
};

export function Botao({ type = "button", ...resto }: BotaoProps) {
  return <button type={type} {...resto} />;
}
