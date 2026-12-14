// O desenho do card de story (QL-09), o wireframe 08: docs/features/ql-09-compartilhar.feature.
// Ele vira uma imagem pelo ImageResponse do Next.js (Satori), que só entende flexbox e estilos
// em linha, sem as variáveis do CSS: as cores são as dos tokens de src/app/globals.css.
import type { EstrelasDoCard } from "@/domain/story/card";
import type { Midia } from "@/lib/busca/resultado";
import { icones, type NomeDoIcone } from "@/lib/icones";

/** O tamanho do story do Instagram. */
export const TAMANHO_DO_CARD = { width: 1080, height: 1920 } as const;

const COR = {
  fundo: "#08060d",
  creme: "#f4ebd0",
  texto2: "#a69fb8",
  borda: "#2a2438",
  filme: "#ff4d3d",
  serie: "#ff5cc0",
  jogo: "#2fe3ee",
  livro: "#46ee7e",
  estrela: "#ffcb2e",
} as const;

const SELO: Record<Midia, string> = { filme: "Filme concluído", serie: "Série concluída", jogo: "Jogo concluído", livro: "Livro concluído" };
const ICONE: Record<Midia, NomeDoIcone> = { filme: "claquete", serie: "tv", jogo: "controle", livro: "livro" };

/** O que o card mostra. A capa vem como dados (data URL), para a imagem não depender da fonte. */
export type DadosDoCard = {
  titulo: string;
  midia: Midia;
  capa: string | null;
  estrelas: EstrelasDoCard | null;
};

/** "quest-log-interestelar.png": o título sem acentos, em minúsculas, com hífens. */
export function nomeDoArquivo(titulo: string): string {
  const limpo = titulo
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
  return `quest-log-${limpo || "card"}.png`;
}

const ESTRELA = "M13 1l3.5 7.6 8.3.9-6.2 5.6 1.8 8.2L13 19.1 5.6 23.3l1.8-8.2L1.2 9.5l8.3-.9z";

function Estrela({ tipo }: { tipo: "cheia" | "meia" | "apagada" }) {
  const fill = tipo === "cheia" ? COR.estrela : tipo === "meia" ? "url(#meia)" : COR.borda;
  return (
    <svg width="73" height="73" viewBox="0 0 26 26" data-estrela={tipo}>
      {tipo === "meia" && (
        <defs>
          <linearGradient id="meia">
            <stop offset="50%" stopColor={COR.estrela} />
            <stop offset="50%" stopColor={COR.borda} />
          </linearGradient>
        </defs>
      )}
      <path d={ESTRELA} fill={fill} />
    </svg>
  );
}

function Icone({ nome, cor, tamanho, traco = 2 }: { nome: NomeDoIcone; cor: string; tamanho: number; traco?: number }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke={cor} strokeWidth={traco} strokeLinejoin="round" strokeLinecap="round">
      <path d={icones[nome]} />
    </svg>
  );
}

function Capa({ capa, midia }: { capa: string | null; midia: Midia }) {
  const moldura = {
    width: 440,
    height: 634,
    borderRadius: 28,
    border: `8px solid ${COR.creme}`,
    boxShadow: `0 20px 0 ${COR.filme}, 0 40px 0 ${COR.serie}, 0 60px 0 ${COR.jogo}, 0 80px 0 ${COR.livro}`,
    display: "flex",
    overflow: "hidden",
  } as const;
  if (capa) {
    return (
      <div style={moldura}>
        {/* eslint-disable-next-line @next/next/no-img-element -- o Satori só desenha <img>. */}
        <img src={capa} width={424} height={618} alt="" style={{ objectFit: "cover" }} data-capa />
      </div>
    );
  }
  // Sem capa: o bloco na cor da mídia, com o desenho dela.
  return (
    <div style={{ ...moldura, alignItems: "center", justifyContent: "center", background: COR[midia] }} data-sem-capa>
      <Icone nome={ICONE[midia]} cor={COR.fundo} tamanho={160} traco={1.6} />
    </div>
  );
}

/**
 * O card: o logo, a capa (ou o bloco da mídia), o selo "Filme concluído" na cor da mídia, o
 * título em até 3 linhas e as estrelas da nota. Sem XP, sem nível, sem conquista e sem o nome
 * de quem compartilha (decidido em 14/12/2026).
 */
export function CardDeStory({ titulo, midia, capa, estrelas, logo }: DadosDoCard & { logo: string }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 40,
        padding: "96px 88px 88px",
        background: "radial-gradient(ellipse at 50% 36%, #1f1729 0%, #0b0812 62%)",
        color: COR.creme,
        fontFamily: "Adventor",
        textAlign: "center",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- o Satori só desenha <img>. */}
      <img src={logo} width={420} height={276} alt="Quest Log" />
      <div style={{ flex: 1, width: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 40 }}>
        <Capa capa={capa} midia={midia} />
        <div
          style={{
            marginTop: 100,
            height: 76,
            padding: "0 32px",
            display: "flex",
            alignItems: "center",
            borderRadius: 16,
            background: COR[midia],
            color: COR.fundo,
            fontWeight: 700,
            fontSize: 32,
            letterSpacing: 7,
          }}
        >
          {SELO[midia].toUpperCase()}
        </div>
        <div
          style={{
            display: "block",
            maxWidth: "100%",
            fontWeight: 700,
            fontSize: 96,
            lineHeight: 1.05,
            letterSpacing: -3,
            lineClamp: 3,
            textAlign: "center",
          }}
          data-titulo
        >
          {titulo}
        </div>
        {estrelas && (
          <div style={{ display: "flex", gap: 11 }} data-estrelas>
            {Array.from({ length: estrelas.cheias }, (_, i) => (
              <Estrela key={`c${i}`} tipo="cheia" />
            ))}
            {estrelas.meia && <Estrela tipo="meia" />}
            {Array.from({ length: estrelas.apagadas }, (_, i) => (
              <Estrela key={`a${i}`} tipo="apagada" />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
