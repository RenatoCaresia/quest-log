import { INFO_DAS_MIDIAS } from "@/app/(app)/busca/midias";
import type { Midia } from "@/lib/busca/resultado";
import { Capa } from "@/lib/story/card";
import { ajustarTexto } from "@/lib/story/tipografia";
import type { ObraDoLink } from "./link";

/** A medida que o WhatsApp e as redes pedem para a prévia de um link. */
export const TAMANHO_DA_IMAGEM = { width: 1200, height: 630 } as const;
const LARGURA_DA_CAPA = 330;
const LARGURA_DO_TEXTO = 580;
// O gerador de imagem não lê as variáveis de globals.css.
const CORES: Record<Midia, string> = { filme: "#ff4d3d", serie: "#ff5cc0", jogo: "#2fe3ee", livro: "#46ee7e" };

type Props = { obra: ObraDoLink | null; capa: string | null; logo: string };

/* eslint-disable @next/next/no-img-element -- o ImageResponse do Next desenha elementos img com dados locais. */
/** A prévia do link: a capa do card de story ao lado do título. Sem a obra, só a logo. */
export function ImagemDoLink({ obra, capa, logo }: Props) {
  const fundo = {
    display: "flex", width: "100%", height: "100%", alignItems: "center",
    background: "radial-gradient(ellipse at 28% 42%, #1f1729 0%, #0b0812 62%)",
    color: "#f4ebd0", fontFamily: "Adventor", fontWeight: 700,
  } as const;
  if (!obra) {
    return (
      <div style={{ ...fundo, justifyContent: "center" }}>
        <img src={logo} width={620} height={408} alt="Quest Log" />
      </div>
    );
  }
  const { titulo, ano, midia, autoria } = obra;
  // A letra começa no tamanho em que a palavra mais comprida cabe numa linha, para nenhuma se partir.
  const maior = Math.min(...titulo.split(/\s+/).map((palavra) => ajustarTexto(palavra, LARGURA_DO_TEXTO, 88, 44, 1).tamanho));
  const nome = ajustarTexto(titulo, LARGURA_DO_TEXTO, maior, 44, 3);
  return (
    <div style={fundo}>
      <div style={{ display: "flex", marginLeft: 104, marginTop: -80 }}>
        <Capa capa={capa} largura={LARGURA_DA_CAPA} altura={Math.round((634 * LARGURA_DA_CAPA) / 440)} titulo={titulo} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", marginLeft: 92, width: LARGURA_DO_TEXTO }}>
        <div data-midia style={{ display: "flex", fontSize: 32, color: CORES[midia] }}>
          {INFO_DAS_MIDIAS[midia].nome + (ano ? " · " + ano : "")}
        </div>
        <div data-titulo style={{ display: "flex", flexDirection: "column", marginTop: 12 }}>
          {nome.linhas.map((linha, i) => (
            <div key={i} style={{ display: "flex", fontSize: nome.tamanho, lineHeight: 1.08, letterSpacing: -2, whiteSpace: "nowrap" }}>
              {linha}
            </div>
          ))}
        </div>
        {midia === "livro" && autoria && (
          <div data-autoria style={{ display: "flex", marginTop: 14, fontSize: 32, fontWeight: 400, color: "#d4c8d9", whiteSpace: "nowrap" }}>
            {ajustarTexto(autoria, LARGURA_DO_TEXTO, 32, 32, 1).linhas[0]}
          </div>
        )}
        <img src={logo} width={164} height={108} alt="Quest Log" style={{ marginTop: 40 }} />
      </div>
    </div>
  );
}
