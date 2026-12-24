import { NaoEncontrada } from "@/components/NaoEncontrada";

/** Fora do app, a página inteira. Dentro dele, (app)/not-found.tsx mantém a barra. */
export default function NaoEncontrado() {
  return (
    <main className="flex flex-1">
      <NaoEncontrada />
    </main>
  );
}
