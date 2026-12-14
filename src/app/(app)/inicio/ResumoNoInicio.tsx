import Link from "next/link";
import type { NumeroDoResumo } from "@/lib/inicio/quests-e-resumo";

/**
 * A faixa de resumo no fim do Início (QL-08): o total no backlog, os concluídos no ano, e as
 * páginas e os episódios do ano. A faixa inteira é um link para o Perfil, que tem o resto.
 */
export function ResumoNoInicio({ numeros }: { numeros: readonly NumeroDoResumo[] }) {
  const falado = numeros.map(({ numero, legenda }) => `${numero} ${legenda}`).join(", ");
  return (
    <section aria-labelledby="seu-resumo" className="flex flex-col gap-4">
      <h2 id="seu-resumo" className="m-0 text-subtitulo font-bold">
        Seu resumo
      </h2>
      <div className="faixa-de-resumo">
        {/* O desenho é só visual; o link cobre a faixa e tem o nome com o que se vê. */}
        <Link href="/perfil" className="card-do-inicio-link">
          <span className="sr-only">{`${falado}. Ver perfil`}</span>
        </Link>
        <ul aria-hidden="true" className="numeros-do-resumo">
          {numeros.map(({ numero, legenda }) => (
            <li key={legenda} className="flex flex-col gap-1">
              <span className="numero-do-resumo">{numero}</span>
              <span className="text-item text-texto-2">{legenda}</span>
            </li>
          ))}
        </ul>
        <span aria-hidden="true" className="text-item font-bold">
          Ver perfil →
        </span>
      </div>
    </section>
  );
}
