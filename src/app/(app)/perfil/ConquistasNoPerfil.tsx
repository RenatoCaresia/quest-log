import Link from "next/link";
import { RARIDADES, type Raridade } from "@/domain/conquistas/descobertas";
import { enderecoDaColecao, textoDaQuantidade, type ConquistaNaTela } from "@/lib/conquistas/tela";
import { CartaoDaConquista } from "./CartaoDaConquista";
import { MarcaDaRaridade } from "./MarcaDaRaridade";

/**
 * As conquistas no Perfil, logo abaixo do nível (QL-06, docs/features/ql-06-conquistas.feature): quantas
 * a pessoa descobriu, as quatro raridades, que abrem a coleção já filtrada, e a mais recente. Quem
 * ainda não descobriu nenhuma não vê a seção, nem um vazio no lugar: a página nem a desenha.
 */
export function ConquistasNoPerfil({ quantas, porRaridade, maisRecente }: { quantas: number; porRaridade: Record<Raridade, number>; maisRecente: ConquistaNaTela }) {
  return (
    <section aria-labelledby="titulo-das-conquistas" className="flex flex-col gap-4">
      <div className="topo-das-conquistas">
        <h2 id="titulo-das-conquistas" className="m-0 text-rotulo font-bold tracking-[3px] text-texto-2 uppercase">
          Conquistas
        </h2>
        <p className="m-0 text-item font-bold">{textoDaQuantidade(quantas)}</p>
        <Link href={enderecoDaColecao()} className="link-solto">
          Ver todas <span className="sr-only">as conquistas que você descobriu</span>
        </Link>
      </div>
      <div className="conquistas-no-perfil">
        <ul className="raridades" aria-label="Por raridade">
          {RARIDADES.map((raridade) => (
            <li key={raridade}>
              <Link href={enderecoDaColecao(raridade)} className="raridade" data-raridade={raridade} data-vazia={porRaridade[raridade] === 0 || undefined}>
                <MarcaDaRaridade raridade={raridade} quantas={porRaridade[raridade]} />
              </Link>
            </li>
          ))}
        </ul>
        <CartaoDaConquista conquista={maisRecente} rotulo="Mais recente" />
      </div>
    </section>
  );
}
