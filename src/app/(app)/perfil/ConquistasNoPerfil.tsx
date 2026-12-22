import Link from "next/link";
import { Icone } from "@/components/Icone";
import { RARIDADES, type Raridade } from "@/domain/conquistas/descobertas";
import { enderecoDaColecao, textoDaQuantidade, type ConquistaNaTela } from "@/lib/conquistas/tela";
import { CartaoDaConquista } from "./CartaoDaConquista";
import { Fixadas } from "./Fixadas";
import estilos from "./Fixadas.module.css";
import { MarcaDaRaridade } from "./MarcaDaRaridade";

/** Quantas aparecem em "Mais recentes". As outras ficam na sala de troféus. */
const RECENTES = 3;

/**
 * As conquistas no Perfil (QL-06 e QL-13): as que a pessoa deixou à vista, quantas ela descobriu, as quatro
 * raridades, que abrem a sala de troféus já filtrada, e as mais recentes. Quem ainda não descobriu nenhuma não vê a
 * seção, nem um vazio no lugar: a página nem a desenha. Critérios em docs/features/ql-13-perfil.feature, fatia 7.
 */
export function ConquistasNoPerfil({
  conquistas,
  porRaridade,
  doAno,
  fixadas,
}: {
  /** As descobertas, da mais recente à mais antiga. */
  conquistas: readonly ConquistaNaTela[];
  porRaridade: Record<Raridade, number>;
  /** "3 delas em 2026", ou null sem nenhuma neste ano. */
  doAno: string | null;
  fixadas: string[] | null;
}) {
  return (
    <section aria-labelledby="titulo-das-conquistas" className="flex flex-col gap-4">
      <div className={estilos.cabecalho}>
        <h2 id="titulo-das-conquistas" className="m-0 text-rotulo font-bold tracking-[3px] text-texto-2 uppercase">
          Conquistas
        </h2>
        <Link href={enderecoDaColecao()} className={estilos.sala}>
          Sala de troféus
          <Icone nome="avancar" tamanho={14} />
        </Link>
      </div>
      <div className={estilos.partes}>
        {/* A chave refaz a prateleira quando o servidor manda outra lista. */}
        <Fixadas key={fixadas?.join(",")} conquistas={conquistas} fixadas={fixadas} />
        <div className={estilos.resumo}>
          <p className={estilos.quantidade}>
            <strong>{textoDaQuantidade(conquistas.length)}</strong>
            {doAno && `, ${doAno}`}
          </p>
          <ul className="raridades" aria-label="Por raridade">
            {RARIDADES.map((raridade) => (
              <li key={raridade}>
                <Link href={enderecoDaColecao(raridade)} className="raridade" data-raridade={raridade} data-vazia={porRaridade[raridade] === 0 || undefined}>
                  <MarcaDaRaridade raridade={raridade} quantas={porRaridade[raridade]} />
                </Link>
              </li>
            ))}
          </ul>
          <h3 id="conquistas-recentes" className="mt-4 mb-0 text-corpo font-bold">
            Mais recentes
          </h3>
          <ul aria-labelledby="conquistas-recentes" className={estilos.recentes}>
            {conquistas.slice(0, RECENTES).map((conquista) => (
              <li key={conquista.id}>
                <CartaoDaConquista conquista={conquista} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
