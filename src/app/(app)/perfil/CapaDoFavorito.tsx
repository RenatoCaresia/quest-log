import type { CSSProperties } from "react";
import { IconeDaMidia } from "@/components/IconeDaMidia";
import type { ObraDoPerfil } from "@/lib/perfil/favoritos";
import { INFO_DAS_MIDIAS } from "../busca/midias";
import estilos from "./Favoritos.module.css";

/** A cor da mídia, que acende a tábua embaixo da capa. */
export const daMidia = (obra: Pick<ObraDoPerfil, "midia">) => ({ "--cor-da-midia": INFO_DAS_MIDIAS[obra.midia].cor }) as CSSProperties;

/** A capa de uma obra, ou o símbolo da mídia quando ela não tem capa. Só visual: quem a usa diz o título. */
export function CapaDoFavorito({ obra }: { obra: Pick<ObraDoPerfil, "midia" | "capa"> }) {
  return (
    <span aria-hidden="true" className={estilos.capa} style={daMidia(obra)}>
      {obra.capa ? (
        // As fontes já mandam a capa pronta, como no Início.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={obra.capa} alt="" loading="lazy" decoding="async" draggable={false} />
      ) : (
        <IconeDaMidia midia={obra.midia} tamanho={28} />
      )}
    </span>
  );
}
