import { PlacaDeConquista } from "@/components/PlacaDeConquista";
import { CONQUISTAS_NA_TELA, type ConquistaNoPerfil } from "@/lib/conquistas/tela";

/**
 * As dez conquistas no Perfil (QL-06, docs/features/ql-06-conquistas.feature): a placa, o nome,
 * a regra e, embaixo, a data da desbloqueada ou o placar da trancada. O leitor de tela ouve,
 * para cada uma, o nome, se está desbloqueada ou trancada, e a data ou o placar.
 */
export function ConquistasNoPerfil({ conquistas }: { conquistas: ConquistaNoPerfil[] }) {
  const desbloqueadas = conquistas.filter((conquista) => conquista.data !== null).length;
  return (
    <section aria-labelledby="titulo-das-conquistas" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline gap-3">
        <h2 id="titulo-das-conquistas" className="m-0 text-rotulo font-bold tracking-[3px] text-texto-2 uppercase">
          Conquistas
        </h2>
        <p className="m-0 text-item font-bold">
          {desbloqueadas} de {conquistas.length}
          <span className="sr-only"> desbloqueadas</span>
        </p>
      </div>
      <ul className="conquistas-no-perfil">
        {conquistas.map((conquista) => (
          <CartaoDaConquista key={conquista.conquista} {...conquista} />
        ))}
      </ul>
    </section>
  );
}

function CartaoDaConquista({ conquista, data, placar }: ConquistaNoPerfil) {
  const { nome, nivel, regra, cor } = CONQUISTAS_NA_TELA[conquista];
  return (
    <li className="conquista-no-perfil" data-cor={cor}>
      <PlacaDeConquista conquista={conquista} desbloqueada={data !== null} />
      <h3 className="m-0 text-corpo font-bold">
        {nome}
        {/* O nível aparece no canto da placa desbloqueada; o leitor de tela o ouve no nome. */}
        {nivel && (
          <>
            {" "}
            <span className="sr-only">{nivel}</span>
          </>
        )}
      </h3>
      <p className="m-0 text-detalhe leading-[1.4] text-texto-2">{regra}</p>
      {data !== null ? (
        <p className="m-0 text-detalhe text-texto-2">
          <span className="sr-only">Desbloqueada em </span>
          {data}
        </p>
      ) : (
        placar && (
          <>
            <span aria-hidden="true" className="conquista-no-perfil-barra">
              <span style={{ width: `${(placar.atual / placar.meta) * 100}%` }} />
            </span>
            <p className="m-0 text-detalhe font-bold text-texto-2">
              <span className="sr-only">Trancada, {placar.atual} de {placar.meta}</span>
              <span aria-hidden="true">
                {placar.atual} / {placar.meta}
              </span>
            </p>
          </>
        )
      )}
    </li>
  );
}
