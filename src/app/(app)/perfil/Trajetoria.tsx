"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { Icone } from "@/components/Icone";
import { IconeDaMidia } from "@/components/IconeDaMidia";
import {
  ANOS_NA_ESTANTE,
  anosComConclusoes,
  CAPAS_DO_MES,
  contarNotas,
  mesAberto,
  mesesDoAno,
  noRecorte,
  obrasDoMes,
  osPrimeiros,
  progressoDoPeriodo,
  resumoDasObras,
  statusDaMidia,
  type Periodo,
  type StatusPorMidia,
} from "@/domain/perfil/trajetoria";
import type { Midia } from "@/lib/busca/resultado";
import type { ObraDaTrajetoria, TrajetoriaDeQuemEntrou } from "@/lib/perfil/servidor";
import {
  detalheDaMidia,
  feitas,
  linhasDosStatus,
  mesCurto,
  MIDIAS_DO_PERFIL,
  nomeDoMes,
  nomeDoRecorte,
  notaCurta,
  notaMedia,
  numero,
  obrasPorMidia,
  oQueForamConcluidas,
  quantasObras,
  resumoDoMes,
} from "@/lib/perfil/tela";
import { nomeDoLugar } from "@/lib/quests/tela-das-metas";
import { INFO_DAS_MIDIAS } from "../busca/midias";
import { CapaDoFavorito } from "./CapaDoFavorito";
import estilos from "./Trajetoria.module.css";

const daCor = (midia: Midia | null) => ({ "--cor-da-midia": midia === null ? "var(--color-creme)" : INFO_DAS_MIDIAS[midia].cor }) as CSSProperties;

/**
 * "Minha trajetória" (QL-13): o que a pessoa concluiu, desde sempre ou num ano, por mídia, com uma fita por
 * obra no mês em que terminou. O dia é o que ela disse em "Mudar data". Nada aqui grava: o recorte fica
 * guardado enquanto o app está aberto, para a volta da ficha cair no mesmo mês. Critérios em
 * docs/features/ql-13-perfil.feature.
 */
export function Trajetoria({ trajetoria }: { trajetoria: TrajetoriaDeQuemEntrou }) {
  const { obras, hoje, status } = trajetoria;
  const [periodoEscolhido, setPeriodo] = useState<Periodo>("sempre");
  const [midia, setMidia] = useState<Midia | null>(null);
  const [aberto, setAberto] = useState(false);
  const idDoDetalhe = useId();
  const anos = anosComConclusoes(obras);

  if (obras.length === 0) {
    return (
      <section aria-labelledby="minha-trajetoria" className="flex flex-col gap-4">
        <Titulo />
        <p className={estilos.convite}>Cada obra que você concluir vira uma fita nesta estante, no mês em que ela terminou.</p>
      </section>
    );
  }

  // O ano pode sumir com a pessoa longe daqui, se ela desmarcar a última conclusão dele.
  const periodo = periodoEscolhido === "sempre" || anos.includes(periodoEscolhido) ? periodoEscolhido : "sempre";
  const progresso = progressoDoPeriodo(trajetoria.progresso, periodo);
  const anoDeAgora = Number(hoje.slice(0, 4));
  const daMidia = (cada: Midia | null) => ({
    ...resumoDasObras(noRecorte(obras, { periodo, midia: cada })),
    detalhe:
      cada === null
        ? null
        : detalheDaMidia(cada, { periodo, progresso, anoDeAgora, noAnoDeAgora: noRecorte(obras, { periodo: anoDeAgora, midia: cada }).length }),
  });
  const deAgora = daMidia(midia);

  return (
    <section aria-labelledby="minha-trajetoria" className="flex flex-col gap-3">
      <div className={estilos.cabecalho}>
        <Titulo />
        <div role="group" aria-label="Período" className={estilos.periodos}>
          {(["sempre", ...anos] as const).map((cada) => (
            <button key={cada} type="button" aria-pressed={cada === periodo} onClick={() => setPeriodo(cada)}>
              {cada === "sempre" ? "Desde sempre" : cada}
            </button>
          ))}
        </div>
      </div>

      {/* No celular, as mídias só têm o número: o detalhe da escolhida fica aqui em cima. */}
      <p className={estilos.totalDeAgora}>
        <strong>{numero(deAgora.quantas)}</strong>
        <span>
          {oQueForamConcluidas(deAgora.quantas, midia)}
          <small>{[deAgora.detalhe, notaMedia(deAgora.media)].filter(Boolean).join(" · ")}</small>
        </span>
      </p>

      <div role="group" aria-label="Mídia" className={estilos.totais}>
        {([null, ...MIDIAS_DO_PERFIL] as const).map((cada) => {
          const { quantas, media, detalhe } = daMidia(cada);
          return (
            <button
              key={cada ?? "tudo"}
              type="button"
              className={estilos.total}
              style={daCor(cada)}
              aria-pressed={midia === cada}
              onClick={() => setMidia(midia === cada ? null : cada)}
            >
              <span className={estilos.totalNome}>
                {cada && <IconeDaMidia midia={cada} tamanho={18} />}
                {cada ? nomeDoLugar(cada) : "Tudo"}
              </span>{" "}
              <strong>{numero(quantas)}</strong>{" "}
              <span className={estilos.totalLinha}>{detalhe ?? (cada === null ? oQueForamConcluidas(quantas, null) : feitas(quantas, cada))}</span>{" "}
              <span className={estilos.totalLinha}>{notaMedia(media)}</span>
            </button>
          );
        })}
      </div>

      <Estante obras={obras} anos={periodo === "sempre" ? anos : [periodo]} midia={midia} hoje={hoje} />

      <button type="button" className={estilos.verMais} aria-expanded={aberto} aria-controls={idDoDetalhe} onClick={() => setAberto(!aberto)}>
        {aberto ? "Ver menos números" : "Ver mais números"}
        <Icone nome="abrir" tamanho={16} className={aberto ? "rotate-180" : undefined} />
      </button>
      <div id={idDoDetalhe} hidden={!aberto}>
        {aberto && <MaisNumeros obras={noRecorte(obras, { periodo, midia })} status={status} midia={midia} periodo={periodo} />}
      </div>
    </section>
  );
}

const Titulo = () => (
  <h2 id="minha-trajetoria" className="m-0 text-rotulo font-bold tracking-[3px] text-texto-2 uppercase">
    Minha trajetória
  </h2>
);

/** Acima disso, as fitas de um mês ficariam finas demais para se ver: cada mídia vira uma faixa só. */
const FITAS_SEPARADAS = 24;

/** As fitas de um mês, dos filmes, embaixo, aos jogos: uma por obra ou, num mês muito cheio, uma faixa por mídia. */
function fitasDoMes(obras: readonly ObraDaTrajetoria[], maior: number): { midia: Midia; quantas: number }[] {
  return MIDIAS_DO_PERFIL.flatMap((midia) => {
    const quantas = obras.filter((obra) => obra.midia === midia).length;
    if (quantas === 0) return [];
    return maior > FITAS_SEPARADAS ? [{ midia, quantas }] : Array.from({ length: quantas }, () => ({ midia, quantas: 1 }));
  });
}

/** A assinatura da seção: uma fita por obra, empilhada no mês em que terminou. Um mês mostra as capas dele. */
function Estante({ obras, anos, midia, hoje }: { obras: readonly ObraDaTrajetoria[]; anos: readonly number[]; midia: Midia | null; hoje: string }) {
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [todosOsAnos, setTodosOsAnos] = useState(false);
  const { visiveis } = osPrimeiros(anos, ANOS_NA_ESTANTE, todosOsAnos);
  const mes = mesAberto(escolhido, visiveis, obras);
  const estante = visiveis.map((ano) => ({
    ano,
    quantas: noRecorte(obras, { periodo: ano, midia }).length,
    meses: mesesDoAno(ano, hoje).map((cada) => ({ ...cada, obras: obrasDoMes(obras, cada.mes) })),
  }));
  // A altura de cada fita sai do mês mais cheio, para a estante caber igual com 5 ou com 40 obras num mês.
  const maior = Math.max(1, ...estante.flatMap(({ meses }) => meses.map((cada) => cada.obras.length)));

  return (
    <div className={estilos.estante} data-um-ano={anos.length === 1 || undefined} data-cheia={maior > FITAS_SEPARADAS / 2 || undefined} style={{ "--maior": maior } as CSSProperties}>
      <div className={estilos.anos}>
        {estante.map(({ ano, quantas, meses }) => (
          <div key={ano} role="group" aria-label={`Conclusões de ${ano}`} className={estilos.ano}>
            <p aria-hidden="true" className={estilos.nomeDoAno}>
              {ano}
              <small>{quantasObras(quantas)}</small>
            </p>
            <div className={estilos.meses}>
              {meses.map((cada, posicao) => (
                <button
                  key={cada.mes}
                  type="button"
                  className={estilos.mes}
                  disabled={!cada.chegou}
                  aria-pressed={cada.mes === mes}
                  aria-label={`${nomeDoMes(cada.mes)}: ${obrasPorMidia(noRecorte(cada.obras, { periodo: "sempre", midia }))}`}
                  onClick={() => setEscolhido(cada.mes)}
                >
                  <span className={estilos.pilha}>
                    {fitasDoMes(cada.obras, maior).map((fita, altura) => (
                      <i
                        key={altura}
                        data-apagada={(midia !== null && fita.midia !== midia) || undefined}
                        style={{ ...daCor(fita.midia), "--quantas": fita.quantas, "--ordem": altura + posicao * 0.6 } as CSSProperties}
                      />
                    ))}
                  </span>
                  {/* A abreviação é só desenho, pelo CSS: o nome do botão é o mês por extenso. */}
                  <span className={estilos.nomeDoMes} data-curto={mesCurto(cada.mes)} />
                </button>
              ))}
            </div>
          </div>
        ))}
        <ul className={estilos.legenda} aria-label="As cores das fitas">
          {MIDIAS_DO_PERFIL.map((cada) => (
            <li key={cada} style={daCor(cada)}>
              <i aria-hidden="true" />
              {nomeDoLugar(cada)}
            </li>
          ))}
        </ul>
        {anos.length > ANOS_NA_ESTANTE && (
          <button type="button" className={estilos.verMais} aria-expanded={todosOsAnos} onClick={() => setTodosOsAnos(!todosOsAnos)}>
            {todosOsAnos ? `Ver só os ${ANOS_NA_ESTANTE} mais recentes` : "Ver todos os anos"}
            <Icone nome="abrir" tamanho={16} className={todosOsAnos ? "rotate-180" : undefined} />
          </button>
        )}
      </div>
      {mes && <MesAberto mes={mes} obras={noRecorte(obrasDoMes(obras, mes), { periodo: "sempre", midia })} midia={midia} />}
    </div>
  );
}

/** As capas do mês aberto, até 12, e o botão que mostra o resto. */
function MesAberto({ mes, obras, midia }: { mes: string; obras: readonly ObraDaTrajetoria[]; midia: Midia | null }) {
  // O mês que a pessoa pediu inteiro: ao trocar de mês, o novo começa com as 12 primeiras.
  const [inteiro, setInteiro] = useState<string | null>(null);
  const tudo = inteiro === mes;
  const lista = useRef<HTMLUListElement>(null);
  const irParaAProxima = useRef(false);
  const { visiveis, resto } = osPrimeiros(obras, CAPAS_DO_MES, tudo);

  // O botão some depois do toque: o foco segue para a primeira capa que apareceu.
  useEffect(() => {
    if (!irParaAProxima.current) return;
    irParaAProxima.current = false;
    lista.current?.children[CAPAS_DO_MES]?.querySelector("a")?.focus();
  }, [tudo]);

  return (
    <div className={estilos.detalhe}>
      <div aria-live="polite">
        <h3 className={estilos.tituloMenor}>{nomeDoMes(mes)}</h3>
        <p className={estilos.recorte}>{resumoDoMes(obras, midia)}</p>
      </div>
      {obras.length > 0 && (
        <ul ref={lista} aria-label={`Obras de ${nomeDoMes(mes).toLowerCase()}`} className={estilos.capas}>
          {visiveis.map((obra) => (
            <li key={obra.id}>
              <Link href={`/backlog/${encodeURIComponent(obra.id)}?de=perfil`} className={estilos.capa}>
                <CapaDoFavorito obra={obra} />
                <span className={estilos.tituloDaObra}>{obra.titulo}</span>
                {obra.nota !== null && (
                  <span className={estilos.nota}>
                    <span aria-hidden="true">★</span>
                    <span className="sr-only">, nota </span>
                    {notaCurta(obra.nota)}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {resto > 0 && (
        <button
          type="button"
          className={estilos.verMais}
          onClick={() => {
            irParaAProxima.current = true;
            setInteiro(mes);
          }}
        >
          Ver mais {numero(resto)}
        </button>
      )}
    </div>
  );
}

/** As notas do recorte e o backlog de agora. */
function MaisNumeros({ obras, status, midia, periodo }: { obras: readonly ObraDaTrajetoria[]; status: StatusPorMidia; midia: Midia | null; periodo: Periodo }) {
  const { porNota, semNota } = contarNotas(obras);
  const maisDada = Math.max(1, ...porNota.map(({ quantas }) => quantas));
  const linhas = linhasDosStatus(statusDaMidia(status, midia));
  const noBacklog = linhas.reduce((soma, { quantas }) => soma + quantas, 0);
  const maisCheio = Math.max(1, ...linhas.map(({ quantas }) => quantas));

  return (
    <div className={estilos.mais}>
      <section aria-labelledby="suas-notas">
        <h3 id="suas-notas" className={estilos.tituloMenor}>
          Suas notas
        </h3>
        <p className={estilos.recorte}>
          {nomeDoRecorte(midia, periodo)}
          {semNota > 0 && ` · ${numero(semNota)} sem nota`}
        </p>
        <ol className={estilos.notas} aria-label="Quantas obras em cada nota">
          {porNota.map(({ nota, quantas }) => (
            <li key={nota}>
              <p className="sr-only">{`Nota ${notaCurta(nota)}: ${quantasObras(quantas)}`}</p>
              <span aria-hidden="true" className={estilos.notasBarra} style={{ "--parte": quantas / maisDada } as CSSProperties}>
                {quantas > 0 && <b>{numero(quantas)}</b>}
              </span>
              <span aria-hidden="true" className={estilos.notasNome}>
                {notaCurta(nota)}
              </span>
            </li>
          ))}
        </ol>
      </section>
      <section aria-labelledby="backlog-agora">
        <h3 id="backlog-agora" className={estilos.tituloMenor}>
          Seu backlog agora
        </h3>
        <p className={estilos.recorte}>
          {midia === null ? "Todas as mídias" : nomeDoLugar(midia)}, {quantasObras(noBacklog)}
        </p>
        <ul className={estilos.barras}>
          {linhas.map((linha) => (
            <li key={linha.status}>
              <span>{linha.nome}</span> <i aria-hidden="true" style={{ "--parte": linha.quantas / maisCheio } as CSSProperties} /> <strong>{numero(linha.quantas)}</strong>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
