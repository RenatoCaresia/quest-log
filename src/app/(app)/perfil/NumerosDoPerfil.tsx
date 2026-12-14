import type { NumerosDeQuemEntrou } from "@/lib/perfil/servidor";
import { cartoesDasMidias, cartoesDoProgresso, linhasDosStatus } from "@/lib/perfil/tela";

/** O rótulo de cada grupo, em maiúsculas pequenas, como o "Conquistas" logo abaixo. */
const ROTULO = "m-0 text-rotulo font-bold tracking-[3px] text-texto-2 uppercase";

/**
 * Os números do Perfil (QL-08): cada mídia, com o total no backlog, os concluídos, os do ano e
 * a média das notas; cada status; e as páginas lidas e os episódios vistos, desde sempre e no
 * ano. Critérios em docs/features/ql-08-inicio-e-perfil.feature.
 */
export function NumerosDoPerfil({ numeros }: { numeros: NumerosDeQuemEntrou }) {
  return (
    <section aria-labelledby="seus-numeros" className="flex flex-col gap-4">
      <h2 id="seus-numeros" className={ROTULO}>
        Seus números
      </h2>

      <ul className="numeros-do-perfil">
        {cartoesDasMidias(numeros).map((cartao) => (
          <li key={cartao.midia} className="cartao-de-numero cartao-da-midia" data-midia={cartao.midia}>
            {/* O leitor de tela ouve a frase inteira; os pedaços abaixo são o mesmo, para quem vê. */}
            <p className="sr-only">{cartao.falado}</p>
            <span aria-hidden="true" className="nome-do-lugar">
              {cartao.nome}
            </span>
            <span aria-hidden="true" className="flex flex-wrap items-baseline gap-2">
              <span className="numero-do-perfil">{cartao.total}</span>
              <span className="text-item font-bold">no backlog</span>
            </span>
            <span aria-hidden="true" className="text-item text-texto-2">
              {cartao.legenda}
            </span>
            <span aria-hidden="true" className="nota-do-perfil">
              {cartao.media === null ? (
                "sem nota"
              ) : (
                <>
                  <svg width="14" height="14" viewBox="0 0 24 24" className="nota-do-publico-estrela">
                    <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" />
                  </svg>
                  nota {cartao.media}
                </>
              )}
            </span>
          </li>
        ))}
      </ul>

      <div className="cartao-de-numero">
        <h3 className={ROTULO}>Por status</h3>
        <ul className="status-do-perfil">
          {linhasDosStatus(numeros.status).map((linha) => (
            <li key={linha.nome}>
              <strong className="text-subtitulo">{linha.total}</strong> <span className="text-texto-2">{linha.nome}</span>
            </li>
          ))}
        </ul>
      </div>

      <ul className="numeros-do-perfil">
        {cartoesDoProgresso(numeros).map((cartao) => (
          <li key={cartao.nome} className="cartao-de-numero">
            <p className="m-0 flex flex-col gap-1">
              <span className="numero-do-perfil">{cartao.total}</span>
              <span className="text-item font-bold">{cartao.nome}</span>
            </p>
            <span className="text-item text-texto-2">{cartao.noAno}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
