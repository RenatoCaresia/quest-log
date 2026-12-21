import Link from "next/link";
import { progressoNoNivel, tituloDoNivel } from "@/domain/progressao/nivel";

const numero = (valor: number) => valor.toLocaleString("pt-BR");

/**
 * "Seu nível" no Início em lista (14/12/2026): o número no quadrado das fitas, o título do nível,
 * o XP total, a barra e quanto falta para o próximo. O cartão inteiro leva ao Perfil.
 */
export function SeuNivel({ xp }: { xp: number }) {
  const { nivel, xpNoNivel, xpDoNivel } = progressoNoNivel(xp);
  const titulo = tituloDoNivel(nivel);
  const faltam = xpDoNivel - xpNoNivel;
  const falta = `${faltam === 1 ? "Falta" : "Faltam"} ${numero(faltam)} XP para o nível ${nivel + 1}`;
  return (
    <section aria-labelledby="seu-nivel" className="secao-do-inicio">
      <div className="cabecalho-do-inicio">
        <h2 id="seu-nivel" className="m-0 text-subtitulo font-bold">
          Seu nível
        </h2>
      </div>
      <div className="cartao-do-inicio nivel-do-inicio">
        {/* O desenho é só visual; o link cobre o cartão e tem o nome com o que se vê. */}
        <Link href="/perfil" className="card-do-inicio-link">
          <span className="sr-only">
            {`Perfil: nível ${nivel}, ${titulo}, ${numero(xp)} XP no total. ${falta}`}
          </span>
        </Link>
        <div aria-hidden="true" className="flex items-center gap-4">
          <span className="nivel-do-inicio-numero">{nivel}</span>
          <span className="flex flex-col gap-1">
            <span className="text-subtitulo leading-tight font-bold">{titulo}</span>
            <span className="text-detalhe text-texto-2">{numero(xp)} XP no total</span>
          </span>
        </div>
        <div aria-hidden="true" className="flex flex-col gap-2">
          <span className="barra-do-inicio barra-do-nivel">
            <span style={{ width: `${Math.floor((xpNoNivel * 100) / xpDoNivel)}%` }} />
          </span>
          <span className="text-detalhe text-texto-2">
            {faltam === 1 ? "Falta" : "Faltam"} <strong className="text-creme">{numero(faltam)} XP</strong> para o nível {nivel + 1}
          </span>
        </div>
      </div>
    </section>
  );
}
