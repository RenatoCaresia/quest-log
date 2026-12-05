import Image from "next/image";

/**
 * A assinatura da Astralyze, a empresa do Renato por trás do Quest Log: o selo simplificado
 * da logo (sem o anel, que fica ilegível pequeno) e o "Um projeto Astralyze". O selo é
 * decorativo; o nome já está no texto.
 */
export function AssinaturaAstralyze({ className = "" }: { className?: string }) {
  return (
    <p className={`m-0 flex items-center gap-3 text-detalhe text-texto-2 ${className}`}>
      <Image src="/astralyze.png" alt="" width={40} height={40} className="size-10 shrink-0" />
      <span>
        Um projeto <strong className="font-bold text-creme">Astralyze</strong>
      </span>
    </p>
  );
}
