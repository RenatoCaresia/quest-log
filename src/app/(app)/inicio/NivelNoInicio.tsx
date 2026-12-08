import { progressoNoNivel, tituloDoNivel } from "@/domain/progressao/nivel";

const numero = (valor: number) => valor.toLocaleString("pt-BR");

/**
 * O nível de quem entrou e a barra até o próximo (QL-08): "Nível 12 · Veterano", o XP total e
 * "5.500 / 12.000 XP até o nível 13". Os títulos são os provisórios de docs/regras-do-jogo.md.
 */
export function NivelNoInicio({ xp }: { xp: number }) {
  const { nivel, xpNoNivel, xpDoNivel } = progressoNoNivel(xp);
  const falta = `${numero(xpNoNivel)} / ${numero(xpDoNivel)} XP até o nível ${nivel + 1}`;
  return (
    <section aria-labelledby="seu-nivel" className="nivel-no-inicio">
      <div className="flex items-center gap-4">
        <span aria-hidden="true" className="nivel-no-inicio-numero">
          {nivel}
        </span>
        <div className="flex flex-col gap-1">
          <h2 id="seu-nivel" className="m-0 text-subtitulo font-bold">
            Nível {nivel} · {tituloDoNivel(nivel)}
          </h2>
          <p className="m-0 text-item text-texto-2">{numero(xp)} XP</p>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <div
          role="progressbar"
          aria-label={`XP até o nível ${nivel + 1}`}
          aria-valuemin={0}
          aria-valuemax={xpDoNivel}
          aria-valuenow={xpNoNivel}
          aria-valuetext={falta}
          className="progresso-barra"
        >
          <div className="progresso-barra-cheia" style={{ width: `${Math.floor((xpNoNivel * 100) / xpDoNivel)}%` }} />
        </div>
        <span aria-hidden="true" className="text-detalhe text-texto-2">
          {falta}
        </span>
      </div>
    </section>
  );
}
