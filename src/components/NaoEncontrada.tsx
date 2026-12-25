import Link from "next/link";
import { TelaDeErro } from "./TelaDeErro";

/** Um endereço que não leva a nada. Quem não entrou na conta passa pelo "Entrar" antes do Início. */
export function NaoEncontrada() {
  return (
    <TelaDeErro titulo="Fita não encontrada" texto="Este endereço não leva a nenhuma tela do Quest Log.">
      <Link href="/inicio" className="botao botao-principal no-underline">
        Ir para o Início
      </Link>
    </TelaDeErro>
  );
}
