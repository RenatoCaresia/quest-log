// A capa do card de story (QL-09), na maior versão que serve. Só roda no servidor, ao gerar um card: as telas do app
// continuam com a capa leve que está salva no backlog.
import { medidasDaImagem } from "./medidas";

type Ambiente = { GOOGLE_BOOKS_API_KEY?: string };
type Pedido = { buscar: typeof fetch; signal: AbortSignal };

/** Quanto o card espera pela capa maior e, se ela não vier, pela que está salva. */
const ESPERA_MS = 4000;
const PESO_MAXIMO = 5 * 1024 * 1024;
/** Uma fonte responde com uma imagem de 1 px quando não tem a capa. Acima do máximo, ela só pesaria no servidor. */
const [LADO_MINIMO, LADO_MAXIMO] = [40, 4000];
const DESVIOS_MAXIMOS = 3;

/** As fontes das capas e, da Open Library, o Internet Archive, para onde ela desvia as mais antigas. */
const HOSTS = ["images.igdb.com", "image.tmdb.org", "covers.openlibrary.org", "books.google.com", "archive.org"];

function permitido({ protocol, hostname }: URL) {
  return protocol === "https:" && (HOSTS.includes(hostname) || hostname.endsWith(".archive.org"));
}

/** O endereço salvo é sempre o da versão leve: na maioria das fontes, basta trocar a medida. */
const MAIORES: [salva: RegExp, maior: string][] = [
  [/^(https:\/\/images\.igdb\.com\/igdb\/image\/upload\/)t_cover_big(\/\w+\.jpg)$/, "$1t_cover_big_2x$2"],
  [/^(https:\/\/image\.tmdb\.org\/t\/p\/)w342(\/[\w-]+\.\w+)$/, "$1w780$2"],
  [/^(https:\/\/covers\.openlibrary\.org\/b\/id\/\d+)-M(\.jpg)$/, "$1-L$2"],
];
const DO_GOOGLE = /^https:\/\/books\.google\.com\/books\/content\?id=([\w-]+)&/;
/** A large, de 800 px, já passa da área da capa no card: a extraLarge só pesaria mais. */
const TAMANHOS_DO_GOOGLE = ["large", "extraLarge", "medium", "small"] as const;

/**
 * A capa como dados (data URL), para o card não depender da fonte na hora de desenhar: a maior, se ela vier a tempo;
 * senão, a salva; e null se nenhuma das duas servir, para o card sair com o bloco da mídia.
 */
export async function capaDoCard(
  endereco: string | null,
  ambiente: Ambiente = { GOOGLE_BOOKS_API_KEY: process.env.GOOGLE_BOOKS_API_KEY },
  buscar: typeof fetch = fetch,
): Promise<string | null> {
  if (!endereco || !URL.canParse(endereco) || !permitido(new URL(endereco))) return null;
  const pedido = () => ({ buscar, signal: AbortSignal.timeout(ESPERA_MS) });
  try {
    const prazo = pedido();
    const maior = await enderecoDaMaior(endereco, ambiente, prazo);
    if (maior) return await baixar(maior, prazo);
  } catch (erro) {
    // Só o motivo: nem a chave nem o endereço, que tem a obra da pessoa.
    console.error("[Card] a capa maior não veio, e o card usa a salva", { mensagem: erro instanceof Error ? erro.message : String(erro) });
  }
  return baixar(endereco, pedido()).catch(() => null);
}

/** null se a fonte não tem uma maior. */
async function enderecoDaMaior(endereco: string, { GOOGLE_BOOKS_API_KEY: chave }: Ambiente, { buscar, signal }: Pedido): Promise<string | null> {
  for (const [salva, maior] of MAIORES) if (salva.test(endereco)) return endereco.replace(salva, maior);

  // O Google só diz no volume quais tamanhos ele tem: adivinhar traria a imagem de "capa indisponível".
  const volume = endereco.match(DO_GOOGLE)?.[1];
  if (!volume || !chave) return null;
  const resposta = await buscar(`https://www.googleapis.com/books/v1/volumes/${volume}`, { headers: { "X-Goog-Api-Key": chave }, signal });
  if (!resposta.ok) throw new Error(`O Google Books respondeu HTTP ${resposta.status}`);
  const { volumeInfo } = (await resposta.json()) as { volumeInfo?: { imageLinks?: Record<string, string | undefined> } };
  const tamanho = TAMANHOS_DO_GOOGLE.find((nome) => volumeInfo?.imageLinks?.[nome]);
  return tamanho ? volumeInfo!.imageLinks![tamanho]!.replace(/^http:/, "https:") : null;
}

/** Só aceita uma imagem JPEG ou PNG, de uma das fontes, com peso e medidas razoáveis. Senão, falha dizendo por quê. */
async function baixar(endereco: string, { buscar, signal }: Pedido): Promise<string> {
  let destino = new URL(endereco);
  for (let desvios = 0; desvios <= DESVIOS_MAXIMOS; desvios++) {
    if (!permitido(destino)) throw new Error("A capa está fora das fontes");
    // Cada desvio passa pela mesma conferência: seguir sozinho levaria o servidor a qualquer endereço.
    const resposta = await buscar(destino.href, { redirect: "manual", signal });
    const proximo = resposta.headers.get("location");
    if (resposta.status >= 300 && resposta.status < 400 && proximo) {
      destino = new URL(proximo, destino);
      continue;
    }
    if (!resposta.ok) throw new Error(`${destino.host} respondeu HTTP ${resposta.status}`);
    const tipo = resposta.headers.get("content-type")?.split(";")[0].trim();
    if (tipo !== "image/jpeg" && tipo !== "image/png") throw new Error("A capa não é JPEG nem PNG");
    const bytes = await lerAteOLimite(resposta);
    const medidas = medidasDaImagem(bytes);
    if (!medidas || Math.min(...medidas) < LADO_MINIMO || Math.max(...medidas) > LADO_MAXIMO) throw new Error("A capa não tem medidas válidas");
    return `data:${tipo};base64,${bytes.toString("base64")}`;
  }
  throw new Error("A capa desviou vezes demais");
}

/** Para de ler assim que passa do limite, sem confiar no tamanho que a fonte declara. */
async function lerAteOLimite(resposta: Response): Promise<Buffer> {
  const leitor = resposta.body?.getReader();
  const partes: Uint8Array[] = [];
  let peso = 0;
  for (let parte = await leitor?.read(); parte?.value; parte = await leitor?.read()) {
    peso += parte.value.length;
    if (peso > PESO_MAXIMO) {
      await leitor?.cancel();
      throw new Error("A capa é pesada demais");
    }
    partes.push(parte.value);
  }
  return Buffer.concat(partes);
}
