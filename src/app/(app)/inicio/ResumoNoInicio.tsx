import Link from "next/link";
import type { NumeroDoResumo } from "@/lib/inicio/quests-e-resumo";

/**
 * "Seu resumo" no Início em lista (14/12/2026): o total no backlog, os concluídos no ano, e as
 * páginas e os episódios do ano, os mesmos números do Perfil. O cartão inteiro leva ao Perfil.
 */
export function ResumoNoInicio({ numeros }: { numeros: readonly NumeroDoResumo[] }) {
  const falado = numeros.map(({ numero, legenda }) => `${numero} ${legenda}`).join(", ");
  return (
    <section aria-labelledby="seu-resumo" className="secao-do-inicio">
      <div className="cabecalho-do-inicio">
        <h2 id="seu-resumo" className="m-0 text-subtitulo font-bold">
          Seu resumo
        </h2>
      </div>
      <div className="cartao-do-inicio resumo-do-inicio">
        {/* O desenho é só visual; o link cobre o cartão e tem o nome com o que se vê. */}
        <Link href="/perfil" className="card-do-inicio-link">
          <span className="sr-only">{`Perfil: ${falado}`}</span>
        </Link>
        <ul aria-hidden="true" className="numeros-do-inicio">
          {numeros.map(({ numero, legenda }) => (
            <li key={legenda}>
              <strong>{numero}</strong> {legenda}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
