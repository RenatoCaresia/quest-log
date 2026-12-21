import type { ItemDoBacklog } from "@/lib/backlog/lista";
import estilos from "./Estante.module.css";

// Tintas do papel, inclusive quando a fonte não tem capa. A mesma obra conserva a
// cor ao filtrar. A mídia é indicada pelo formato, pelo título e pela luz da base.
const TINTAS = ["#252231", "#542722", "#143945", "#392c42", "#c4ab80", "#16273b", "#7a382b",
  "#244239", "#342d2e", "#b4c1c6", "#4f283a", "#252b37", "#1e1d20", "#705239", "#ddd1ba"];

type Props = {
  obra: Pick<ItemDoBacklog, "id" | "midia" | "titulo" | "autoria" | "capa">;
  x: number;
  largura: number;
  altura: number;
  selecionada: boolean;
  apontada: boolean;
  /** Pequena demais para a arte da capa: só a tinta e o título. */
  mapa: boolean;
};

/** O miolo é vetorial para conservar o título nítido ao ampliar. */
export function Lombada({ obra, x, largura, altura, selecionada, apontada, mapa }: Props) {
  const codigo = Array.from(obra.id).reduce((n, letra) => (n * 31 + letra.charCodeAt(0)) >>> 0, 0);
  const indice = codigo % TINTAS.length;
  const livro = obra.midia === "livro";
  const jogo = obra.midia === "jogo";
  const serie = obra.midia === "serie";
  const clara = [4, 9, 14].includes(indice);
  const tamanho = livro ? 53 : serie ? 65 : 43;
  const larguraSvg = Math.round(largura * 900 / altura);
  const centro = larguraSvg / 2;
  const topo = jogo ? 176 : livro && obra.autoria ? 219 : 64;
  const espaco = 770 - topo;
  const titulo = codigo % 3 === 0 && !livro ? obra.titulo.toUpperCase() : obra.titulo;
  const simples = largura < 4;
  return (
    <span data-apontada={apontada || undefined} data-midia={obra.midia}
      data-selecionada={selecionada || undefined} data-simples={simples || undefined}
      className={estilos.lombada}
      style={{ left: x, width: Math.max(1, largura), height: Math.max(26, altura),
        backgroundColor: TINTAS[indice], color: clara ? "#191522" : "#fff4dd" }}>
      {!simples && (
        <svg viewBox={"0 0 " + larguraSvg + " 900"} width="100%" height="100%" preserveAspectRatio="none"
          textAnchor="middle" fill="currentColor" fontFamily={livro || codigo % 3 === 1 ? "Georgia, serif" : "Arial, sans-serif"}>
          {!mapa && !livro && obra.capa && (
            <image href={obra.capa} width={larguraSvg} height="900" preserveAspectRatio="xMidYMid slice" opacity=".2" />
          )}
          {jogo && (
            <>
              <rect width={larguraSvg} height="144" fill="#f6f2e8" />
              <image href="/icone.svg" x="6" y="32" width={larguraSvg - 12} height={larguraSvg - 12} />
            </>
          )}
          {livro && (
            <>
              <path d={"M6 36H" + (larguraSvg - 6) + "M6 865H" + (larguraSvg - 6)} stroke="currentColor" strokeWidth="3" opacity=".58" />
              {obra.autoria && (
                <text transform={"translate(" + centro + " 128) rotate(90)"} fontSize="26"
                  textLength={Math.min(150, obra.autoria.length * 13)} lengthAdjust="spacingAndGlyphs" dominantBaseline="central">
                  {obra.autoria}
                </text>
              )}
            </>
          )}
          <text transform={"translate(" + centro + " " + (topo + espaco / 2) + ") rotate(90)"}
            dominantBaseline="central" fontSize={tamanho} fontWeight={codigo % 2 ? 700 : 500}
            textLength={Math.min(espaco, titulo.length * tamanho * 0.57)} lengthAdjust="spacingAndGlyphs">
            {titulo}
          </text>
          <text x={centro} y="830" fontFamily="Arial, sans-serif" fontWeight="bold" fontStyle="italic"
            fontSize={livro ? 39 : serie ? 32 : 24}>
            {jogo ? "QL" : livro ? "✦" : serie ? "BOX" : "DVD"}
          </text>
        </svg>
      )}
    </span>
  );
}
