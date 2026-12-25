import Link from "next/link";
import { PrateleiraVazia } from "../../busca/PecasDaBusca";

/** Um item que não existe, ou que é de outra pessoa: para quem pede, dá no mesmo (QL-04). */
export default function ItemNaoEncontrado() {
  return (
    <div className="flex flex-col items-center gap-2">
      <PrateleiraVazia titulo="Item não encontrado" texto="Esse item não está no seu backlog." ehATela />
      <Link href="/backlog" className="aviso-da-busca-botao">
        Ir para o Backlog
      </Link>
    </div>
  );
}
