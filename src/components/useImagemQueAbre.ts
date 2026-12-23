import { useCallback, useState } from "react";

/**
 * Se uma imagem própria abre (QL-13). Quando ela falha, quem usa mostra o desenho comum no lugar, em vez de um
 * quadro quebrado. A falha pode vir antes de a página ganhar vida: por isso a imagem também é conferida ao montar.
 */
export function useImagemQueAbre(url: string | null | undefined) {
  const [quebrada, marcar] = useState<string | null>(null);
  const falhou = useCallback(() => marcar(url ?? null), [url]);
  const conferir = useCallback((imagem: HTMLImageElement | null) => {
    if (imagem?.complete && imagem.naturalWidth === 0) falhou();
  }, [falhou]);
  return { abre: !!url && url !== quebrada, ref: conferir, onError: falhou };
}
