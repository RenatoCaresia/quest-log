import type { CSSProperties } from "react";
import type { Midia } from "@/lib/busca/resultado";
import { idDoTituloDoAno, nomeDoLugar, type AnoDasMetas, type CartaoDaMeta } from "@/lib/quests/tela-das-metas";
import { ApagarMeta } from "./ApagarMeta";
import { CriarMeta } from "./CriarMeta";

const COR_DA_MIDIA: Record<Midia, string> = {
  filme: "var(--color-filme)",
  serie: "var(--color-serie)",
  livro: "var(--color-livro)",
  jogo: "var(--color-jogo)",
};

// A cor da barra, como nas side quests: a da mídia na ativa, o verde de Quests na completada e o
// cinza na que falhou. O nome do lugar fica sempre na cor da mídia.
function corDaBarra({ estado, midia }: CartaoDaMeta): string {
  if (estado === "completada") return "var(--color-livro)";
  if (estado === "falhou") return "var(--color-texto-2)";
  return COR_DA_MIDIA[midia];
}

/**
 * As metas anuais (docs/features/ql-07-quests-e-metas.feature, "Uma meta por mídia em cada ano"):
 * um ano embaixo do outro, cada um com os seus lugares, na ordem filmes, séries, livros e jogos.
 * No ano de hoje e, em dezembro, no seguinte, o lugar sem meta tem o "Criar meta"; os anos
 * passados mostram só as metas que tiveram.
 */
export function MetasAnuais({ anos, fuso, agora }: { anos: AnoDasMetas[]; fuso: string; agora: string }) {
  return (
    <div className="metas-anuais">
      {anos.map((ano, indice) => (
        <section key={ano.ano} aria-labelledby={idDoTituloDoAno(ano.ano)} className="flex flex-col gap-4">
          <div className="flex flex-wrap items-baseline gap-3">
            <h2 id={idDoTituloDoAno(ano.ano)} tabIndex={-1} className="m-0 text-rotulo font-bold tracking-[3px] text-texto-2 uppercase">
              {ano.titulo}
            </h2>
            {indice === 0 && <p className="m-0 text-item text-texto-2">Uma por mídia, até 31 de dezembro. Não contam no limite de quests.</p>}
          </div>
          <ul className="metas-do-ano">
            {ano.lugares.map((lugar) =>
              lugar.meta ? (
                <Cartao key={lugar.midia} meta={lugar.meta} ano={ano.ano} />
              ) : (
                <li key={lugar.midia} className="lugar-vazio-da-meta" style={{ "--cor-do-lugar": COR_DA_MIDIA[lugar.midia] } as CSSProperties}>
                  <span className="nome-do-lugar">{nomeDoLugar(lugar.midia)}</span>
                  <CriarMeta midia={lugar.midia} ano={ano.ano} concluidos={lugar.concluidos} dica={lugar.dica} fuso={fuso} agora={agora} />
                </li>
              ),
            )}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** Uma meta: o leitor de tela ouve o título e, depois, o andamento numa frase só. */
function Cartao({ meta, ano }: { meta: CartaoDaMeta; ano: number }) {
  return (
    <li
      className="cartao-da-quest cartao-da-meta"
      data-estado={meta.estado}
      style={{ "--cor-da-quest": corDaBarra(meta), "--cor-do-lugar": COR_DA_MIDIA[meta.midia] } as CSSProperties}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span aria-hidden="true" className="nome-do-lugar">
          {nomeDoLugar(meta.midia)}
        </span>
        <h3 className="m-0 text-subtitulo font-bold">{meta.titulo}</h3>
        {meta.estado !== "ativa" && (
          <span aria-hidden="true" className="selo-da-quest">
            {meta.selo}
          </span>
        )}
      </div>
      <p className="sr-only">{meta.andamentoFalado}</p>
      <div aria-hidden="true" className="flex items-center gap-4">
        <div className="barra-da-quest">
          <div style={{ width: `${Math.round(meta.fracao * 100)}%` }} />
        </div>
        <span className="placar-da-quest">{meta.placar}</span>
      </div>
      <div aria-hidden="true" className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-item text-texto-2">
        <span>{meta.prazo}</span>
        <span className="recompensa-da-quest">{meta.recompensa}</span>
        {meta.ate && <span className="basis-full">{meta.ate}</span>}
      </div>
      {(meta.paginas || meta.estado === "ativa") && (
        <div className="acoes-da-quest">
          {meta.paginas && (
            <span aria-hidden="true" className="text-item text-texto-2">
              {meta.paginas}
            </span>
          )}
          {meta.estado === "ativa" && <ApagarMeta id={meta.id} titulo={meta.titulo} ano={ano} />}
        </div>
      )}
    </li>
  );
}
