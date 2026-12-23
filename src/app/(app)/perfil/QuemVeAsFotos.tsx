import { NOMES_DE_QUEM_VE, QUEM_VE, type QuemVe } from "@/domain/conta/fotos";
import estilos from "./QuemVeAsFotos.module.css";

/**
 * A pergunta para quem importou uma foto quando só a própria pessoa a via (QL-13, 23/12/2026). Até ela escolher,
 * ninguém mais vê.
 */
export function QuemVeAsFotos({ aoEscolher }: { aoEscolher: (quem: QuemVe) => void }) {
  return (
    <section aria-labelledby="quem-pode-ver" className={estilos.pergunta}>
      <div>
        <h2 id="quem-pode-ver">Quem pode ver suas fotos?</h2>
        <p>Até você escolher, só você vê. Todo mundo é quem tem conta no Quest Log, e dá para mudar depois em Privacidade.</p>
      </div>
      <div className={estilos.opcoes}>
        {QUEM_VE.map((quem) => (
          <button key={quem} type="button" className="botao botao-secundario" onClick={() => aoEscolher(quem)}>
            {NOMES_DE_QUEM_VE[quem]}
          </button>
        ))}
      </div>
    </section>
  );
}
