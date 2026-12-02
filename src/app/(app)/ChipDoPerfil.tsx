import Link from "next/link";
import { calcularNivel } from "@/domain/progressao/nivel";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";

const foco = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-jogo";

/** Nível, XP e a inicial de quem entrou, levando ao Perfil. Lê a sessão, por isso chega depois. */
export async function ChipDoPerfil() {
  const supabase = await criarClienteDoServidor();
  const { data } = await supabase.auth.getClaims();
  const email = typeof data?.claims.email === "string" ? data.claims.email : "";

  // Por enquanto todo mundo tem 0 XP: o XP passa a ser guardado quando der para
  // concluir itens do backlog. Até lá, todo mundo está no nível 1.
  const xp = 0;
  const nivel = calcularNivel(xp);
  const xpFormatado = xp.toLocaleString("pt-BR");

  return (
    <Link
      href="/perfil"
      aria-label={`Seu perfil: nível ${nivel}, ${xpFormatado} XP`}
      className={`flex h-12 items-center gap-3 rounded-[10px] text-creme no-underline ${foco}`}
    >
      <span className="flex flex-col items-end gap-0.5">
        <span className="text-xs font-bold tracking-[3px] text-texto-2">NÍVEL</span>
        <span className="text-[15px] font-bold">{xpFormatado} XP</span>
      </span>
      <span className="mb-2 flex size-10 items-center justify-center rounded-[10px] border-2 border-creme bg-superficie text-[17px] font-bold shadow-[0_2px_0_var(--color-filme),0_4px_0_var(--color-serie),0_6px_0_var(--color-jogo),0_8px_0_var(--color-livro)]">
        {nivel}
      </span>
      <span className="flex size-10 items-center justify-center rounded-full border-2 border-borda-forte bg-superficie-2 text-[15px] font-bold">
        {email.charAt(0).toUpperCase() || "?"}
      </span>
    </Link>
  );
}

/** O espaço do chip enquanto a sessão é lida, para a barra não pular. */
export function ChipDoPerfilCarregando() {
  return <span aria-hidden="true" className="h-12 w-[164px] rounded-[10px] bg-superficie" />;
}
