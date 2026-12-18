import { useId, type CSSProperties } from "react";
import { IconeDaMidia } from "@/components/IconeDaMidia";
import type { StatusDoItem } from "@/domain/backlog/status";
import type { RespostaDoEmAlta } from "@/lib/busca/emAlta";
import type { Midia, ResultadoDaBusca } from "@/lib/busca/resultado";
import { blocosDoEmAlta, detalheDaCapa, nomeDaMidia, nomesDaFileira } from "@/lib/busca/tela";
import { EsqueletoDoEmAlta } from "../esqueletos";
import { CapaVhs } from "./CapaVhs";
import type { AoEscolherStatus } from "./EscolherStatus";
import { AcaoDaLinha } from "./LinhaDaFita";
import { vibrarAoAdicionar } from "./ListaDeFitas";
import { INFO_DAS_MIDIAS } from "./midias";
import { AvisoDaBusca } from "./PecasDaBusca";

type Props = {
  /** Null enquanto o "Em alta" não chega. */
  resposta: RespostaDoEmAlta | null;
  /** O status de cada título no backlog, ou null (QL-03). */
  statusDe: (id: string) => StatusDoItem | null;
  aoAdicionar: (resultado: ResultadoDaBusca) => void;
  aoEscolherStatus: AoEscolherStatus;
};

/**
 * O que está em alta na semana, na busca vazia (QL-11): uma fileira por mídia, que rola para
 * o lado, e um aviso no lugar das que não deu para ver. Critérios em
 * docs/features/ql-11-em-alta.feature.
 */
export function EmAlta({ resposta, statusDe, aoAdicionar, aoEscolherStatus }: Props) {
  const idDoTitulo = useId();
  return (
    <section aria-labelledby={idDoTitulo} className="flex flex-col gap-6">
      <h2 id={idDoTitulo} className="m-0 text-subtitulo font-bold">
        Em alta
      </h2>
      {resposta === null ? (
        <EsqueletoDoEmAlta />
      ) : (
        <div className="chegou flex flex-col gap-6">
          {blocosDoEmAlta(resposta).map((bloco) =>
            bloco.tipo === "aviso" ? (
              <AvisoDaBusca key={bloco.texto} texto={bloco.texto} />
            ) : (
              <FileiraDoEmAlta
                key={bloco.midia}
                midia={bloco.midia}
                resultados={bloco.resultados}
                statusDe={statusDe}
                aoAdicionar={aoAdicionar}
                aoEscolherStatus={aoEscolherStatus}
              />
            ),
          )}
        </div>
      )}
    </section>
  );
}

type PropsDaFileira = Omit<Props, "resposta"> & { midia: Midia; resultados: readonly ResultadoDaBusca[] };

/** Uma fileira: o nome da mídia e os títulos, numa lista que rola para o lado. */
function FileiraDoEmAlta({ midia, resultados, statusDe, aoAdicionar, aoEscolherStatus }: PropsDaFileira) {
  const nomes = nomesDaFileira(midia);
  return (
    <div className="flex flex-col gap-3">
      <h3 className="m-0 text-xs font-bold tracking-[3px] text-texto-2 uppercase">{nomes.titulo}</h3>
      <ul
        aria-label={nomes.lista}
        className="fileira-em-alta"
        // O Chrome não rola até um card que já aparece em parte: o foco ficaria num botão
        // quase todo escondido. Com o Tab, a fileira rola até o card inteiro. Com o mouse, não: a
        // página andaria entre apertar e soltar o botão, e o navegador perderia o clique (17/12/2026).
        onFocus={(evento) => {
          if (!evento.target.matches(":focus-visible")) return;
          evento.target.closest("li")?.scrollIntoView({ block: "nearest", inline: "nearest" });
        }}
      >
        {resultados.map((resultado) => (
          <CardDoEmAlta
            key={resultado.id}
            resultado={resultado}
            status={statusDe(resultado.id)}
            aoAdicionar={(alvo) => {
              vibrarAoAdicionar();
              aoAdicionar(alvo);
            }}
            aoEscolherStatus={(...escolha) => {
              vibrarAoAdicionar();
              aoEscolherStatus(...escolha);
            }}
          />
        ))}
      </ul>
    </div>
  );
}

type PropsDoCard = { resultado: ResultadoDaBusca; status: StatusDoItem | null; aoAdicionar: Props["aoAdicionar"]; aoEscolherStatus: AoEscolherStatus };

/**
 * Um título em alta: a capa de fita, o título, a autoria e o ano, e o "Adicionar" ou o selo do
 * backlog. A capa é só desenho; o leitor de tela ouve o título, a mídia, a autoria e o ano.
 */
function CardDoEmAlta({ resultado, status, aoAdicionar, aoEscolherStatus }: PropsDoCard) {
  const info = INFO_DAS_MIDIAS[resultado.midia];
  const detalhe = detalheDaCapa(resultado);
  return (
    <li className="card-em-alta" style={{ "--cor-da-midia": info.cor } as CSSProperties}>
      <CapaVhs resultado={resultado} />
      <span className="card-em-alta-titulo">{resultado.titulo}</span>
      <span className="card-em-alta-meta">
        <IconeDaMidia midia={resultado.midia} tamanho={14} className="shrink-0" />
        <span className="sr-only">{nomeDaMidia(resultado.midia)}</span>
        {detalhe && <span className="card-em-alta-detalhe">{detalhe}</span>}
      </span>
      <AcaoDaLinha resultado={resultado} status={status} aoAdicionar={aoAdicionar} aoEscolherStatus={aoEscolherStatus} naFileira />
    </li>
  );
}
