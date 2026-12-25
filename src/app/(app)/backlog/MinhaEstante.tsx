"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { IconeDaMidia } from "@/components/IconeDaMidia";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import { numeroDaNota } from "@/lib/backlog/nota-na-tela";
import { voltaDaFicha } from "@/lib/backlog/volta-da-ficha";
import type { Midia } from "@/lib/busca/resultado";
import { medirALombada } from "@/lib/quests/estante-do-ano";
import { CapaVhs } from "../busca/CapaVhs";
import { INFO_DAS_MIDIAS } from "../busca/midias";
import { Coracao } from "./Coracao";
import { Estrelas } from "./Estrelas";
import { Prateleira } from "./Prateleira";
import { DataDoStatus, RotuloComData } from "./StatusComData";
import estilos from "./Estante.module.css";

type Props = {
  itens: readonly ItemDoBacklog[];
  consulta: string;
  aoAbrirAFicha: (evento: MouseEvent<HTMLAnchorElement>, id: string, posicao: number) => void;
};

const ORDEM: readonly Midia[] = ["filme", "jogo", "livro", "serie"];
/** Com esta altura, o título na lombada já se lê. O computador a tem em 1×. */
const ALTURA_QUE_SE_LE = 220;

/** Só recebe as conclusões que passaram pelos filtros. Cada fileira guarda a sua posição. */
export function MinhaEstante({ itens, consulta, aoAbrirAFicha }: Props) {
  /** O zoom de quem ainda não abriu uma obra. Sem escolha, a estante decide pelo que cabe. */
  const [descanso, descansar] = useState<0 | 1 | 2 | null>(null);
  const [largura, ajustar] = useState(360);
  const painel = useRef<HTMLDivElement>(null);
  const fileiras = ORDEM.map((midia) => ({
    midia,
    nome: INFO_DAS_MIDIAS[midia].nome + "s",
    obras: itens.filter((item) => item.midia === midia),
  })).filter(({ obras }) => obras.length > 0);
  const [detalhe, mostrar] = useState(() => {
    const id = voltaDaFicha.obraDaVolta();
    const fileira = fileiras.find(({ obras }) => obras.some((obra) => obra.id === id));
    return fileira ? { midia: fileira.midia, indice: fileira.obras.findIndex((obra) => obra.id === id), zoom: 2 } : null;
  });

  useEffect(() => {
    if (!painel.current || typeof ResizeObserver === "undefined") return;
    const observador = new ResizeObserver(([entrada]) => {
      if (entrada.contentRect.width > 0) ajustar(entrada.contentRect.width);
    });
    observador.observe(painel.current);
    return () => observador.disconnect();
  }, []);

  const espaco = largura - 16;
  const base = Math.min(ALTURA_QUE_SE_LE, Math.max(54, espaco / 3.88));
  // Com poucos títulos, no celular, a estante abre no dobro: tudo continua à vista e dá para ler.
  const maisCheia = Math.max(0, ...fileiras.map(({ midia, obras }) => obras.reduce((soma, _, i) => soma + medirALombada(midia, i).largura, 0)));
  const cabeNoDobro = base * 2 <= ALTURA_QUE_SE_LE && maisCheia * base * 2 <= espaco;
  const parada = descanso === 2 && !cabeNoDobro ? 1 : descanso ?? (cabeNoDobro ? 2 : 1);
  const maximo = Math.max(2, Math.ceil(428 / base));
  const atual = fileiras.find((fileira) => fileira.midia === detalhe?.midia);
  const zoom = atual && detalhe ? Math.min(detalhe.zoom, maximo) : parada;
  const indice = atual && detalhe ? Math.min(detalhe.indice, atual.obras.length - 1) : 0;
  const obra = atual?.obras[indice];

  function focar(midia: Midia) {
    requestAnimationFrame(() => painel.current?.querySelector<HTMLElement>('[data-fileira="' + midia + '"]')?.focus());
  }

  function ampliar(midia: Midia, posicao: number, ate = Math.max(2, zoom)) {
    mostrar({ midia, indice: posicao, zoom: ate });
    if (!atual) focar(midia);
  }

  function voltar() {
    mostrar(null);
    if (atual) focar(atual.midia);
  }

  function mudarZoom(delta: number) {
    const novo = zoom + delta;
    if (novo <= 1) {
      if (atual) voltar();
      descansar(novo === 0 ? 0 : 1);
    } else if (atual && detalhe) {
      mostrar({ ...detalhe, zoom: novo });
    } else if (novo === 2 && cabeNoDobro) {
      descansar(2);
    } else {
      ampliar(fileiras[0].midia, 0, novo);
    }
  }

  return (
    <div ref={painel} className={estilos.estante} onKeyDown={(e) => {
      if (e.key === "Escape" && atual) voltar();
    }}>
      <div className={estilos.topo}>
        {atual ? (
          <button type="button" className={estilos.voltar} onClick={voltar}>← Voltar</button>
        ) : (
          <h2>Minha estante</h2>
        )}
        <div role="group" aria-label="Zoom da estante" className={estilos.zoom}>
          <button type="button" aria-label="Diminuir zoom" disabled={zoom === 0} onClick={() => mudarZoom(-1)}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18"><path d="M2 9h14" stroke="currentColor" strokeWidth="2" /></svg>
          </button>
          <span aria-live="polite">{zoom === 0 ? "Mapa" : zoom + "×"}</span>
          <button type="button" aria-label="Aumentar zoom" disabled={zoom === maximo} onClick={() => mudarZoom(1)}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18"><path d="M2 9h14M9 2v14" stroke="currentColor" strokeWidth="2" /></svg>
          </button>
        </div>
      </div>
      {atual && fileiras.length > 1 && (
        <div role="group" aria-label="Prateleiras" className={estilos.midias}>
          {fileiras.map(({ midia, nome }) => (
            <button type="button" key={midia} aria-pressed={atual.midia === midia}
              onClick={() => { if (midia !== atual.midia) ampliar(midia, 0); }}>
              <IconeDaMidia midia={midia} tamanho={18} /> {nome}
            </button>
          ))}
        </div>
      )}
      {fileiras.map(({ midia, nome, obras }) => (
        <Prateleira key={midia} largura={largura} base={base} midia={midia} nome={nome} obras={obras}
          oculta={!!atual && atual.midia !== midia}
          zoom={atual && atual.midia !== midia ? 1 : zoom} perto={!!atual}
          selecionada={indice} aoEscolher={(posicao) => ampliar(midia, posicao)} />
      ))}
      {obra && atual && (
        <Destaque key={obra.id} obra={obra} consulta={consulta} aoAbrirAFicha={aoAbrirAFicha}
          posicao={indice} total={atual.obras.length} />
      )}
    </div>
  );
}

function Destaque({ obra, posicao, total, consulta, aoAbrirAFicha }: Omit<Props, "itens"> & {
  obra: ItemDoBacklog; posicao: number; total: number;
}) {
  const [grande, ampliar] = useState(false);
  return (
    <div className={estilos.destaque} data-grande={grande || undefined}
      style={{ "--cor-da-midia": INFO_DAS_MIDIAS[obra.midia].cor } as CSSProperties}>
      <button type="button" className={estilos.capa} aria-expanded={grande}
        aria-label={grande ? "Reduzir capa" : "Ampliar capa"} onClick={() => ampliar(!grande)}>
        <CapaVhs resultado={obra} />
      </button>
      <div className={estilos.dados}>
        <small>{posicao + 1} de {total}</small>
        <div className={estilos.titulo}>
          <h3>{obra.titulo}</h3>
          <Coracao idNaFonte={obra.id} titulo={obra.titulo} favorito={obra.favorito} />
        </div>
        {(obra.autoria || obra.ano) && <p>{[obra.autoria, obra.ano].filter(Boolean).join(" · ")}</p>}
        <p>Concluído <DataDoStatus item={obra} /></p>
        {obra.nota !== null && (
          <span className="item-do-backlog-nota"><Estrelas nota={obra.nota} />{numeroDaNota(obra.nota)}</span>
        )}
        <Link href={"/backlog/" + obra.id + consulta} className={estilos.link}
          data-card={obra.id} onClick={(evento) => aoAbrirAFicha(evento, obra.id, posicao)}>
          <span className="sr-only"><RotuloComData item={obra} />. </span>Abrir ficha
        </Link>
      </div>
    </div>
  );
}
