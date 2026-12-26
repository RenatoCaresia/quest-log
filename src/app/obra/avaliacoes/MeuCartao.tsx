import { useEffect, useState } from "react";
import { CartaoPublico, type PropsDoCartaoPublico } from "@/app/(app)/perfil/CartaoPublico";
import { meuCartaoPublico } from "./acoes";

/** O próprio cartão, aberto por cima do editor antes de publicar: ele só é lido quando a pessoa pede. */
export function MeuCartao() {
  const [lido, receber] = useState<PropsDoCartaoPublico | "falhou" | null>(null);
  useEffect(() => {
    let viva = true;
    meuCartaoPublico()
      .catch(() => null)
      .then((cartao) => viva && receber(cartao ?? "falhou"));
    return () => {
      viva = false;
    };
  }, []);
  if (lido === null) return <p role="status" className="hint">Carregando…</p>;
  if (lido === "falhou") return <p role="alert" className="hint">Não deu para abrir o seu cartão agora. O que você escreveu continua aqui.</p>;
  return <CartaoPublico {...lido} />;
}
