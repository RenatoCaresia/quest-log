import { icones, type NomeDoIcone } from "@/lib/icones";

type IconeProps = {
  nome: NomeDoIcone;
  tamanho?: number;
  className?: string;
};

/** A espessura do traço de todos os ícones (docs/identidade-visual.md, "Componentes"). */
export const TRACO_DOS_ICONES = 2.75;

/** Ícone decorativo: o leitor de tela o ignora, então o texto ao lado tem que dizer tudo. */
export function Icone({ nome, tamanho = 20, className }: IconeProps) {
  return (
    <svg
      aria-hidden="true"
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={TRACO_DOS_ICONES}
      strokeLinejoin="round"
      strokeLinecap="round"
      className={className}
    >
      <path d={icones[nome]} />
    </svg>
  );
}
