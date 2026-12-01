import type { ComponentProps } from "react";

type BotaoProps = Omit<ComponentProps<"button">, "type"> & {
  type?: "button" | "submit";
  /**
   * "principal": creme com o eco embaixo, para a ação mais importante da tela.
   * "secundario": só a borda, para as outras ações.
   */
  variante?: "principal" | "secundario";
};

// Os estilos e os estados de interação (mouse, foco, clique, reduzir movimento)
// ficam em globals.css, nas classes .botao. Regras em docs/identidade-visual.md.
export function Botao({ type = "button", variante = "principal", className, ...resto }: BotaoProps) {
  const classes = ["botao", `botao-${variante}`, className].filter(Boolean).join(" ");
  return <button type={type} className={classes} {...resto} />;
}
