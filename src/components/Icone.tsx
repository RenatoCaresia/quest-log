import { icones, type NomeDoIcone } from "@/lib/icones";

type IconeProps = {
  nome: NomeDoIcone;
  tamanho?: number;
  className?: string;
};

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
      strokeWidth={2}
      strokeLinejoin="round"
      strokeLinecap="round"
      className={className}
    >
      <path d={icones[nome]} />
    </svg>
  );
}
