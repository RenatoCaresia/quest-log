import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { IconeDaMidia } from "@/components/IconeDaMidia";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import type { Midia } from "@/lib/busca/resultado";
import { INFO_DAS_MIDIAS } from "../busca/midias";
import { Lombada } from "./Lombada";
import estilos from "./Estante.module.css";

type Props = {
  largura: number;
  base: number;
  midia: Midia;
  nome: string;
  obras: ItemDoBacklog[];
  oculta: boolean;
  zoom: number;
  selecionada: number;
  aoEscolher: (indice: number) => void;
};

function limitar(n: number, maximo: number) {
  return Math.max(0, Math.min(n, maximo));
}

/** Frações da altura de uma caixa de DVD. As lombadas ficam alinhadas pela base. */
function medir(midia: Midia, i: number) {
  switch (midia) {
    case "filme": return { largura: 0.0805, altura: 1 };
    case "jogo": return { largura: 0.081, altura: 0.935 };
    case "livro": return { largura: 0.104 + (i * 7 % 5) * 0.014, altura: 1.045 - (i * 5 % 9) * 0.016 };
    case "serie": return { largura: 0.142 + (i % 4) * 0.014, altura: 1 };
  }
}

export function Prateleira({ largura, base, midia, nome, obras, oculta, zoom, selecionada, aoEscolher }: Props) {
  const faixa = useRef<HTMLButtonElement>(null);
  const [sobre, apontar] = useState<number | null>(null);
  const [inicio, deslocar] = useState(0);
  const arrasto = useRef<{ x: number; base: number; moveu: boolean; id: number } | null>(null);
  const perto = zoom > 1;
  const mapa = zoom === 0;
  const ultimo = obras.length - 1;

  const { caixas, total } = useMemo(() => {
    let total = 0;
    const caixas = [];
    for (const [i, obra] of obras.entries()) {
      const medida = medir(midia, i);
      caixas.push({ obra, i, x: total, ...medida });
      total += medida.largura;
    }
    return { caixas, total };
  }, [midia, obras]);

  // A fileira nunca vira uma imagem do tamanho da coleção. Na vista normal e de
  // perto só as lombadas no recorte precisam da arte. No mapa, no máximo uma por pixel.
  const espaco = Math.max(1, largura - 16);
  const escala = mapa ? espaco / Math.max(5.9, total) : base * zoom;
  const limite = mapa ? 0 : Math.max(0, Math.ceil(total * escala - espaco));
  const foco = caixas[selecionada] ?? caixas[0];
  const esquerda = perto
    ? limitar((foco.x + foco.largura / 2) * escala - espaco / 2, limite)
    : limitar(inicio, limite);
  const posicao = perto ? selecionada : esquerda;
  const maximo = perto ? ultimo : limite;
  const passo = perto ? 1 : Math.round(espaco * 0.8);

  function ir(valor: number) {
    if (perto) aoEscolher(limitar(Math.round(valor), ultimo));
    else deslocar(limitar(Math.round(valor), limite));
  }

  function indiceEm(x: number) {
    const local = (x + esquerda - 8) / escala;
    const i = caixas.findIndex((c) => c.x + c.largura > local);
    return i < 0 ? ultimo : i;
  }

  // Trackpad ou Shift + roda. A roda vertical continua rolando a página.
  useEffect(() => {
    const alvo = faixa.current;
    if (!alvo || mapa || perto || !limite) return;
    function rolar(e: WheelEvent) {
      const delta = e.shiftKey ? e.deltaY || e.deltaX : e.deltaX;
      if (e.ctrlKey || !delta || (!e.shiftKey && Math.abs(delta) < Math.abs(e.deltaY))) return;
      e.preventDefault();
      deslocar((x) => limitar(Math.round(x + delta), limite));
    }
    alvo.addEventListener("wheel", rolar, { passive: false });
    return () => alvo.removeEventListener("wheel", rolar);
  }, [mapa, perto, limite]);

  const primeiro = indiceEm(0);
  const fim = indiceEm(largura);
  const visiveis = caixas.slice(primeiro, fim + 1).filter((caixa, i, lista) =>
    !mapa || i === 0 || Math.floor(caixa.x * escala) !== Math.floor(lista[i - 1].x * escala)
  );

  return (
    <section hidden={oculta} className={estilos.fileira} aria-label={nome}
      style={{ "--cor-da-midia": INFO_DAS_MIDIAS[midia].cor } as CSSProperties}>
      <div className={estilos.cabecalho}>
        <h3><IconeDaMidia midia={midia} tamanho={20} />{nome} <small>{obras.length}</small></h3>
        {maximo > 0 && !mapa && (
          <div className={estilos.setas}>
            <button type="button" aria-label={perto ? "Obra anterior" : "Voltar em " + nome}
              disabled={posicao <= 0} onClick={() => ir(posicao - passo)}>‹</button>
            <button type="button" aria-label={perto ? "Próxima obra" : "Avançar em " + nome}
              disabled={posicao >= maximo} onClick={() => ir(posicao + passo)}>›</button>
          </div>
        )}
      </div>
      {/* As palavras das lombadas fazem parte da arte. O botão cobre a fileira
          como no card da lista, com um único nome para os comandos de voz. */}
      <div className={estilos.recorte} style={{ height: Math.max(54, escala * 1.05 + 18) }}>
        <div aria-hidden="true" data-lombadas={midia}>
          {visiveis.map(({ obra, x, largura, altura, i }) => (
            <Lombada key={obra.id} obra={obra} x={8 + x * escala - esquerda}
              largura={largura * escala} altura={altura * escala} selecionada={perto && i === selecionada}
              apontada={sobre === i} mapa={mapa} />
          ))}
        </div>
        <button type="button" ref={faixa} data-fileira={midia} className={estilos.faixa}
          title={sobre === null ? undefined : obras[sobre]?.titulo}
          aria-label={(perto ? "Selecionar em " : "Ampliar ") + nome}
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return;
            apontar(null);
            arrasto.current = { x: e.clientX, base: posicao, moveu: false, id: e.pointerId };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerLeave={() => apontar(null)}
          onPointerMove={(e) => {
            const gesto = arrasto.current;
            if (!gesto || gesto.id !== e.pointerId || !e.currentTarget.hasPointerCapture(e.pointerId)) {
              if (e.pointerType === "mouse") {
                const x = e.clientX - e.currentTarget.getBoundingClientRect().left;
                apontar(x >= 8 && x < total * escala - esquerda + 8 ? indiceEm(x) : null);
              }
              return;
            }
            const delta = gesto.x - e.clientX;
            if (!gesto.moveu && Math.abs(delta) < 6) return;
            gesto.moveu = true;
            if (!mapa) ir(gesto.base + delta / (perto ? escala * total / obras.length : 1));
          }}
          onPointerCancel={() => { arrasto.current = null; }}
          onClick={(e) => {
            if (e.detail && arrasto.current?.moveu) return;
            const x = e.clientX - e.currentTarget.getBoundingClientRect().left;
            const indice = e.detail ? indiceEm(x) : perto ? selecionada : primeiro;
            aoEscolher(indice);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") ir(posicao + passo);
            else if (e.key === "ArrowLeft") ir(posicao - passo);
            else if (e.key === "Home") ir(0);
            else if (e.key === "End") ir(maximo);
            else return;
            e.preventDefault();
          }}
        />
      </div>
      <div className={estilos.base}>
        {!mapa && maximo > 0 && (
          <input type="range" min={0} max={maximo} step={1} value={posicao}
            aria-label={"Percorrer " + nome}
            aria-valuetext={perto ? foco.obra.titulo + ", " + (selecionada + 1) + " de " + obras.length
              : (primeiro + 1) + " a " + (fim + 1) + " de " + obras.length}
            onChange={(e) => ir(e.currentTarget.valueAsNumber)} />
        )}
      </div>
    </section>
  );
}
