// As letras e a logo das imagens que o servidor desenha: o card de story e a do link de uma obra.
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export async function pecasDaImagem() {
  const [regular, negrito, logo] = await Promise.all([
    readFile(join(process.cwd(), "src/app/fonts/texgyreadventor-regular.woff")),
    readFile(join(process.cwd(), "src/app/fonts/texgyreadventor-bold.woff")),
    readFile(join(process.cwd(), "public/logo.svg"), "base64"),
  ]);
  return {
    logo: `data:image/svg+xml;base64,${logo}`,
    fonts: [
      { name: "Adventor", data: regular, weight: 400 as const, style: "normal" as const },
      { name: "Adventor", data: negrito, weight: 700 as const, style: "normal" as const },
    ],
  };
}
