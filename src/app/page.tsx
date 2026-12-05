import Image from "next/image";
import Link from "next/link";
import { AssinaturaAstralyze } from "@/components/AssinaturaAstralyze";

// Apresentação pública (S1-02). Quem já entrou nem vê esta página: o proxy manda para o Início.
export default function Apresentacao() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-16 text-center">
      <h1 className="linhas-de-varredura w-full max-w-xl">
        <Image
          src="/logo.svg"
          alt="Quest Log"
          width={1054}
          height={693}
          priority
          className="h-auto w-full"
        />
      </h1>
      <p className="max-w-md text-base leading-[1.6] text-texto-2">
        Filmes, séries, jogos e livros num lugar só, com XP, níveis e conquistas. Em construção.
      </p>
      <div className="flex flex-wrap justify-center gap-4">
        <Link href="/criar-conta" className="botao botao-principal no-underline">
          Criar conta
        </Link>
        <Link href="/entrar" className="botao botao-secundario no-underline">
          Entrar
        </Link>
      </div>
      <AssinaturaAstralyze className="mt-8" />
    </main>
  );
}
