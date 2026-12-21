"use client";

import { memo, useLayoutEffect, useMemo, useRef, useSyncExternalStore, type CSSProperties } from "react";
import { Icone } from "@/components/Icone";
import { IconeDaMidia } from "@/components/IconeDaMidia";
import type { Midia } from "@/lib/busca/resultado";
import type { PremioDaComemoracao } from "@/lib/progressao/comemoracao";
import { arrumarAEstante, type Peca } from "@/lib/quests/estante-do-ano";
import type { ObraDoPremio } from "@/lib/quests/premio";
import { CapaVhs } from "../../busca/CapaVhs";
import { INFO_DAS_MIDIAS } from "../../busca/midias";
import { Lombada } from "../Lombada";
import { mostrarOsQueCairam } from "./cena-do-premio";
import estilos from "./TelinhaDoPremio.module.css";

/** Com mais títulos que isto, a arte da capa some na lombada, e baixar todas pesaria. */
const LOMBADAS_COM_ARTE = 24;

/** O título de cada lugar. O último é sempre o de agora; se algum não veio do banco, falta no começo. */
const obraDoLugar = ({ obras, quantidade }: PremioDaComemoracao, lugar: number): ObraDoPremio | undefined => obras[lugar - (quantidade - obras.length)];

/**
 * Os lugares da quest, com a capa que cai em cada um. É só desenho: quem ouve a tela sabe pelo placar.
 * Não muda enquanto os títulos caem: quem os mostra é a cena (cena-do-premio.ts).
 */
export const CapasDaQuest = memo(function CapasDaQuest({ premio }: { premio: PremioDaComemoracao }) {
  const { quantidade, midia } = premio;
  return (
    <div aria-hidden="true" data-titulos className={estilos.capas} data-linhas={quantidade > 5 ? 2 : 1} style={{ "--quantos": Math.min(5, quantidade) } as CSSProperties}>
      {Array.from({ length: quantidade }, (_, lugar) => (
        <span key={lugar} data-lugar className={estilos.lugar}>
          <Vazio midia={midia} tamanho={quantidade > 5 ? 20 : 28} />
          <Capa obra={obraDoLugar(premio, lugar)} midia={midia} />
        </span>
      ))}
      <i data-anel className={estilos.anel} />
    </div>
  );
});

function Vazio({ midia, tamanho }: { midia: Midia | null; tamanho: number }) {
  return midia ? <IconeDaMidia midia={midia} tamanho={tamanho} /> : <Icone nome="quests" tamanho={tamanho} />;
}

type PropsDaCapa = { obra: ObraDoPremio | undefined; midia: Midia | null; medida?: Peca };

/** A capa de um título; sem o título, o ícone da mídia no lugar dela. */
function Capa({ obra, midia, medida }: PropsDaCapa) {
  const daObra = obra?.midia ?? midia;
  const tamanho = medida && { width: medida.largura, height: medida.altura };
  return (
    <span data-peca className={estilos.peca} style={{ "--cor-da-midia": daObra ? INFO_DAS_MIDIAS[daObra].cor : "var(--color-creme)", ...tamanho } as CSSProperties}>
      {daObra ? (
        <CapaVhs resultado={{ midia: daObra, capa: obra?.capa ?? null }} naHora />
      ) : (
        <span className="capa-vhs">
          <Icone nome="quests" tamanho={28} />
        </span>
      )}
    </span>
  );
}

/**
 * A estante do ano: as capas de frente, com poucos títulos, ou a lombada de cada um, a mesma da Minha
 * estante. `tela` é o tamanho dela: `useTamanhoDaTela`.
 */
export const EstanteDaMeta = memo(function EstanteDaMeta({ premio, tela }: { premio: PremioDaComemoracao; tela: string }) {
  const { quantidade } = premio;
  // Uma meta tem sempre uma mídia; o tipo é o mesmo da quest, que pode não ter.
  const midia = premio.midia!;
  const estante = useMemo(() => {
    const [largura, altura] = tela.split("x").map(Number);
    return arrumarAEstante(quantidade, midia, Math.min(652, largura - 48), Math.min(172, Math.max(84, altura * 0.2)));
  }, [quantidade, midia, tela]);
  const titulos = useRef<HTMLDivElement>(null);
  // A pessoa girou o celular no meio: a estante se refaz, com os que já tinham caído.
  useLayoutEffect(() => mostrarOsQueCairam(titulos.current!, Number(titulos.current!.dataset.titulos)), [estante]);

  return (
    <div ref={titulos} aria-hidden="true" data-titulos className={estilos.estante}>
      {estante.fileiras.map((grupos, i) => (
        <div key={i}>
          <div className={estilos.fileira} style={{ height: estante.altura }}>
            {grupos.map((grupo) => (
              <span key={grupo[0].titulo} data-grupo data-ultimo={grupo[0].titulo === quantidade - 1 || undefined} className={estilos.grupo} style={{ gap: estante.espaco, marginInline: estante.espaco / 2 }}>
                {grupo.map((peca) => {
                  const obra = obraDoLugar(premio, peca.titulo);
                  return estante.deFrente ? (
                    <Capa key={peca.titulo} obra={obra} midia={midia} medida={peca} />
                  ) : (
                    <span key={peca.titulo} data-peca className={estilos.peca} style={{ width: peca.largura, height: peca.altura }}>
                      <Lombada
                        obra={obra ?? { id: String(peca.titulo), midia, titulo: "", autoria: null, capa: null }}
                        x={0}
                        largura={peca.largura}
                        altura={peca.altura}
                        selecionada={false}
                        apontada={false}
                        mapa={quantidade > LOMBADAS_COM_ARTE}
                      />
                    </span>
                  );
                })}
              </span>
            ))}
          </div>
          <div data-base className={estilos.madeira} />
        </div>
      ))}
    </div>
  );
});

function aoMudarDeTamanho(avisar: () => void) {
  window.addEventListener("resize", avisar);
  return () => window.removeEventListener("resize", avisar);
}

/** "390x844". No servidor, um celular comum: a telinha só aparece depois de um toque. */
export function useTamanhoDaTela(): string {
  return useSyncExternalStore(
    aoMudarDeTamanho,
    () => `${window.innerWidth}x${window.innerHeight}`,
    () => "390x844",
  );
}
