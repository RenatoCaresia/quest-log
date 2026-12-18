import type { Avatar } from "@/domain/conta/avatar";
import type { Midia } from "@/lib/busca/resultado";
import { icones } from "@/lib/icones";
import { IconeDaMidia } from "./IconeDaMidia";

const DAS_MIDIAS: Partial<Record<Avatar, Midia>> = { claquete: "filme", televisao: "serie", controle: "jogo", livro: "livro" };

/** O desenho de um avatar (QL-12), na cor dele. É decorativo: o nome fica em quem o usa. */
export function DesenhoDoAvatar({ avatar, tamanho }: { avatar: Avatar; tamanho: number }) {
  const midia = DAS_MIDIAS[avatar];
  if (midia) return <IconeDaMidia midia={midia} tamanho={tamanho} className={`desenho-do-avatar desenho-${avatar}`} />;
  return avatar === "coracao" ? (
    <svg aria-hidden="true" className="desenho-do-avatar desenho-coracao" width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="currentColor">
      <path d={icones.coracao} />
    </svg>
  ) : (
    <svg aria-hidden="true" className="desenho-do-avatar desenho-estrela" width={tamanho} height={tamanho} viewBox="0 0 100 100" fill="currentColor">
      <path d="M50 3C56 33 67 44 97 50C67 56 56 67 50 97C44 67 33 56 3 50C33 44 44 33 50 3Z" />
    </svg>
  );
}
