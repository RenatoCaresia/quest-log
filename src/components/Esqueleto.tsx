import type { CSSProperties, ReactNode } from "react";

/**
 * O carregamento padrão do app (documento de ajustes de UX, 17/12/2026): a forma da tela que vai
 * chegar, em blocos que respiram. Toda espera de página usa este componente, e o que chega depois
 * entra com a classe `chegou`, no lugar do esqueleto. Uma espera curta não mostra nada: os blocos só
 * aparecem depois de 0,15 s, para a tela não piscar. O leitor de tela ouve o texto, e não os blocos.
 */
export function Esqueleto({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className="esqueleto">
      <p className="sr-only">Rebobinando a fita…</p>
      <div aria-hidden="true" className={className}>
        {children}
      </div>
    </div>
  );
}

/** Um pedaço do que vai chegar, com a medida dele: uma linha de texto, um botão, uma capa. */
export function Bloco({ largura = "100%", altura, className = "" }: { largura?: CSSProperties["width"]; altura?: number; className?: string }) {
  return <span className={`bloco-do-esqueleto ${className}`} style={{ width: largura, height: altura }} />;
}
