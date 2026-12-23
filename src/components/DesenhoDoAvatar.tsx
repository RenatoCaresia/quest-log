import type { Avatar } from "@/domain/conta/avatar";
import type { ItemAGanhar } from "@/domain/conta/itens";
import type { Midia } from "@/lib/busca/resultado";
import { icones } from "@/lib/icones";
import { IconeDaMidia } from "./IconeDaMidia";

const DAS_MIDIAS: Partial<Record<Avatar, Midia>> = { claquete: "filme", televisao: "serie", controle: "jogo", livro: "livro" };

/** Os que se ganham (QL-13), num quadro de 24. */
const A_GANHAR: Record<ItemAGanhar<"avatar">, string> = {
  fita: "M3 5h18a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 21 19h-3l-1.5-2h-9L6 19H3a1.5 1.5 0 0 1-1.5-1.5v-11A1.5 1.5 0 0 1 3 5ZM5 8v6h14V8ZM8 9.3a1.7 1.7 0 1 0 0 3.4a1.7 1.7 0 1 0 0-3.4ZM16 9.3a1.7 1.7 0 1 0 0 3.4a1.7 1.7 0 1 0 0-3.4Z",
  projetor: "M7 2.5a3.5 3.5 0 1 0 .01 0ZM7 5a1 1 0 1 1-.01 0ZM15 4a3 3 0 1 0 .01 0ZM15 6a1 1 0 1 1-.01 0ZM2.5 11h14.5a1 1 0 0 1 1 1v1.5l4-2v7l-4-2V18a1 1 0 0 1-1 1h-2l1 3h-2.5l-1-3H7l-1 3H3.5l1-3h-2a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1Z",
  fantasma: "M12 2a8 8 0 0 1 8 8v12l-2.7-2.2L14.7 22 12 19.8 9.3 22l-2.6-2.2L4 22V10a8 8 0 0 1 8-8ZM9 8.5a1.5 1.9 0 1 0 .01 0ZM15 8.5a1.5 1.9 0 1 0 .01 0Z",
  foguete: "M12 1.5q5 4 4.5 11l3 3.5-.5 4-3.5-2.5h-7L5 20l-.5-4 3-3.5Q7 5.5 12 1.5ZM12 7a2 2 0 1 0 .01 0ZM9.5 18.5h5L12 23Z",
};

/** O desenho de um avatar (QL-12), na cor dele. É decorativo: o nome fica em quem o usa. */
export function DesenhoDoAvatar({ avatar, tamanho }: { avatar: Avatar; tamanho: number }) {
  const midia = DAS_MIDIAS[avatar];
  if (midia) return <IconeDaMidia midia={midia} tamanho={tamanho} className={`desenho-do-avatar desenho-${avatar}`} />;
  if (avatar in A_GANHAR) {
    return (
      <svg aria-hidden="true" className={`desenho-do-avatar desenho-${avatar}`} width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd">
        <path d={A_GANHAR[avatar as ItemAGanhar<"avatar">]} />
      </svg>
    );
  }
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
