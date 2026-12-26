import type { EstrelasDoCard } from "@/domain/story/card";
import type { Midia } from "@/lib/busca/resultado";
import { normalizarFrase } from "./frase";
import { estrelaNeon, faixasNeon, type TipoDeEstrela } from "./neon";
import { ajustarTexto } from "./tipografia";

export { nomeDoArquivo } from "./arquivo";

export const TAMANHO_DO_CARD = { width: 1080, height: 1920 } as const;
const CREME = "#f4ebd0";

export type DadosDoCard = {
  titulo: string;
  midia: Midia;
  capa: string | null;
  estrelas: EstrelasDoCard | null;
};

/* eslint-disable @next/next/no-img-element -- o ImageResponse do Next desenha elementos img com dados locais. */
export function Capa({ capa, largura, altura, titulo }: { capa: string | null; largura: number; altura: number; titulo: string }) {
  return (
    <div style={{ display: "flex", width: largura, height: altura, position: "relative" }}>
      <img src={faixasNeon(largura)} width={largura + 180} height={260} alt="" style={{ position: "absolute", left: -90, top: altura - 90 }} />
      <div style={{ display: "flex", width: largura, height: altura, borderRadius: 28, border: `8px solid ${CREME}`, overflow: "hidden", background: "#191322" }}>
        {capa ? (
          <img src={capa} width={largura - 16} height={altura - 16} alt="" style={{ objectFit: "cover" }} data-capa />
        ) : (
          <div data-sem-capa style={{
            display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center",
            background: "radial-gradient(ellipse at 50% 36%, #382a49 0%, #0b0812 78%)",
          }}>
            {["#46ee7e", "#2fe3ee", "#ff5cc0", "#ff4d3d", CREME].map((cor, i) => (
              <div key={cor} style={{ display: "flex", position: "absolute", top: (altura - 16) / 2 - 104 - i * 8, fontSize: 240, lineHeight: 1, color: cor }}>
                {Array.from(titulo.trim())[0]?.toUpperCase()}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Estrela({ tipo }: { tipo: TipoDeEstrela }) {
  // A imagem inclui uma margem de 60 px para o brilho, fora dos 86 px da estrela.
  return (
    <div data-estrela={tipo} style={{ display: "flex", position: "relative", width: 86, height: 86 }}>
      <img alt="" src={estrelaNeon(tipo)} width={206} height={206} style={{ position: "absolute", top: -60, left: -60 }} />
    </div>
  );
}

function Texto({ ajuste, frase = false }: { ajuste: ReturnType<typeof ajustarTexto>; frase?: boolean }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", color: frase ? "#d4c8d9" : CREME }}>
      {ajuste.linhas.map((linha, i) => (
        <div key={i} style={{ display: "flex", fontSize: ajuste.tamanho, lineHeight: frase ? 1.28 : 1.06, letterSpacing: frase ? -0.4 : -2.5, whiteSpace: "nowrap" }}>
          {linha}
        </div>
      ))}
    </div>
  );
}

/** Uma composição para as quatro mídias. Só reservamos espaço para o que a pessoa escolheu mostrar. */
export function CardDeStory({ titulo, midia, capa, estrelas, logo, frase = "" }: DadosDoCard & { logo: string; frase?: string }) {
  const texto = normalizarFrase(frase);
  const largura = texto ? 460 : 500;
  const altura = Math.round(634 * largura / 440);
  const topo = texto ? 136 : 160;
  const inicio = topo + 204 + 52;
  const curto = ajustarTexto(titulo, 910, midia === "jogo" ? 92 : 100, 68, 2);
  const nome = curto.cortado ? ajustarTexto(titulo, 910, 74, 46, 3) : curto;

  return (
    <div style={{
      display: "flex", width: "100%", height: "100%", flexDirection: "column", alignItems: "center",
      background: "radial-gradient(ellipse at 50% 36%, #1f1729 0%, #0b0812 62%)",
      color: CREME, fontFamily: "Adventor", fontWeight: 700,
    }}>
      <img src={logo} width={310} height={204} alt="Quest Log" style={{ marginTop: topo }} />
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", marginTop: 52, height: 1744 - inicio, width: "100%" }}>
        <Capa capa={capa} largura={largura} altura={altura} titulo={titulo} />
        <div data-titulo style={{ display: "flex", marginTop: texto ? 135 : 148 }}>
          <Texto ajuste={nome} />
        </div>
        {estrelas && (
          <div style={{ display: "flex", gap: 14, marginTop: 36 }} data-estrelas>
            {Array.from({ length: estrelas.cheias }, (_, i) => <Estrela key={i} tipo="cheia" />)}
            {estrelas.meia && <Estrela tipo="meia" />}
            {Array.from({ length: estrelas.apagadas }, (_, i) => <Estrela key={i} tipo="apagada" />)}
          </div>
        )}
        {texto && (
          <div data-frase style={{ display: "flex", marginTop: 54 }}>
            <Texto ajuste={ajustarTexto(`“${texto}”`, 893, 46, 20, 2)} frase />
          </div>
        )}
      </div>
    </div>
  );
}
