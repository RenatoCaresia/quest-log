import Image from "next/image";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-20 text-center">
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
      <p className="text-xs font-bold uppercase tracking-[3px] text-texto-2">
        Seu backlog vira campanha
      </p>
      <p className="max-w-md text-base leading-[1.6] text-texto-2">
        Filmes, séries, jogos e livros num lugar só, com XP, níveis e conquistas. Em construção.
      </p>
    </main>
  );
}
