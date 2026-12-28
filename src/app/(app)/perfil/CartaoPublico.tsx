import type { cartaoPublico } from "@/lib/conta/visibilidade";
import { Cartao } from "./Cartao";
import estilos from "./CartaoPublico.module.css";

export type PropsDoCartaoPublico = { cartao: ReturnType<typeof cartaoPublico>; xp: number };

/** O cartão que um visitante vê ao tocar no nome de quem publicou (QL-12, 26/12/2026). */
export function CartaoPublico({ cartao, xp }: PropsDoCartaoPublico) {
  return (
    <>
      <Cartao cartao={cartao} inicialDoEmail={cartao.nome} xp={xp} desde={null} previa />
      {cartao.biografia && <p className={estilos.biografia}>{cartao.biografia}</p>}
      <p className="m-0 text-item leading-[1.6] text-texto-2">
        Junto dele aparecem as avaliações que você publicou. Foto, fundo próprio e título escolhido não aparecem aqui.
      </p>
    </>
  );
}
