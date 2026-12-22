import Link from "next/link";
import { connection } from "next/server";
import { Bloco } from "@/components/Esqueleto";
import { Retrato } from "@/components/Retrato";
import { inicialDaConta } from "@/domain/conta/nome";
import { calcularNivel } from "@/domain/progressao/nivel";
import { contaDeQuemEntrou } from "@/lib/conta/servidor";
import { xpTotal } from "@/lib/progressao/servidor";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";

const foco = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-jogo";

/** Nível, XP e o avatar de quem entrou, com a moldura (QL-13), levando ao Perfil. Lê a sessão, por isso chega depois. */
export async function ChipDoPerfil() {
  // Só na hora do pedido: a leitura da sessão usa o relógio, e o Next não deixa isso
  // acontecer enquanto pré-renderiza (nem no pré-carregamento dos links).
  await connection();
  const supabase = await criarClienteDoServidor();
  // O XP é a soma do que concluir e avaliar deram (QL-05). Se o banco não respondeu, o chip
  // leva ao Perfil sem os números, em vez de mostrar um XP que não é o da pessoa.
  const [xp, { cartao, inicialDoEmail }] = await Promise.all([xpTotal(supabase), contaDeQuemEntrou()]);
  const quemEntrou = (
    <Retrato
      avatar={cartao?.avatar ?? null}
      imagem={cartao?.imagemDoAvatar}
      inicial={inicialDaConta({ nome: cartao?.nome ?? null, email: inicialDoEmail })}
      moldura={cartao?.moldura ?? "simples"}
      className="-m-1 [--retrato:48px]"
    />
  );
  if (xp === null) {
    return (
      <Link href="/perfil" className={`flex h-12 items-center gap-3 rounded-[10px] text-creme no-underline ${foco}`}>
        <span className="sr-only">Seu perfil</span>
        {quemEntrou}
      </Link>
    );
  }
  const nivel = calcularNivel(xp);
  const xpFormatado = xp.toLocaleString("pt-BR");

  return (
    // O nome do link vem do próprio texto, e não de um aria-label: quem usa comando de voz
    // fala o que vê ("nível"), então o texto visível precisa estar no nome (WCAG 2.5.3).
    // Fica "Seu perfil: Nível 1, 0 XP"; o número no quadrado e o avatar são só visuais.
    <Link
      href="/perfil"
      className={`flex h-12 items-center gap-3 rounded-[10px] text-creme no-underline ${foco}`}
    >
      <span className="sr-only">Seu perfil: </span>
      <span className="flex flex-col items-end gap-1">
        <span className="text-xs font-bold tracking-[3px] text-texto-2">
          NÍVEL<span className="sr-only"> {nivel},</span>
        </span>
        <span className="text-item font-bold">{xpFormatado} XP</span>
      </span>
      <span aria-hidden="true" className="mb-2 flex size-10 items-center justify-center rounded-[10px] border-2 border-creme bg-superficie text-corpo font-bold shadow-[0_2px_0_var(--color-filme),0_4px_0_var(--color-serie),0_6px_0_var(--color-jogo),0_8px_0_var(--color-livro)]">
        {nivel}
      </span>
      {quemEntrou}
    </Link>
  );
}

/** O espaço do chip enquanto a sessão é lida, com a forma dele, para a barra não pular. */
export function ChipDoPerfilCarregando() {
  return (
    <span aria-hidden="true" className="esqueleto flex h-12 w-[152px] items-center justify-end gap-3">
      <Bloco largura={48} altura={32} />
      <Bloco largura={40} altura={40} />
      <Bloco largura={40} altura={40} className="rounded-full" />
    </span>
  );
}
