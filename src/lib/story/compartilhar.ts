import { gravacoesDoBacklog } from "@/lib/backlog/gravacoes";
import { nomeDoArquivo } from "./arquivo";
import { normalizarFrase } from "./frase";

export const ERRO_DO_CARD = "Não foi possível preparar a imagem.";

export type Ambiente = {
  navegador: Pick<Partial<Navigator>, "share" | "canShare">;
  buscar: typeof fetch;
  esperarGravacoes: () => Promise<boolean>;
  copiar?: (arquivo: File) => Promise<void>;
  copiarTexto?: (texto: string) => Promise<void>;
  /** Com o dedo, o link vai pelo menu do aparelho; com o mouse, é copiado. */
  noToque?: boolean;
};

/** A nota vem do banco. A frase nunca vai na URL nem nas anotações do item. */
export async function prepararCard(idNaFonte: string, titulo: string, frase: string, ambiente: Ambiente, signal: AbortSignal): Promise<File> {
  if (!(await ambiente.esperarGravacoes())) throw new Error(ERRO_DO_CARD);
  signal.throwIfAborted();

  const texto = normalizarFrase(frase);
  const opcoes: RequestInit = { signal, cache: "no-store" };
  if (texto) {
    opcoes.method = "POST";
    opcoes.headers = { "Content-Type": "application/json" };
    opcoes.body = JSON.stringify({ frase: texto });
  }
  const resposta = await ambiente.buscar(`/api/story/${encodeURIComponent(idNaFonte)}`, opcoes);
  if (!resposta.ok) throw new Error(ERRO_DO_CARD);
  const imagem = await resposta.blob();
  if (!imagem.size || imagem.type !== "image/png") throw new Error(ERRO_DO_CARD);
  return new File([imagem], nomeDoArquivo(titulo), { type: "image/png" });
}

export function podeCompartilhar(arquivo: File, { navegador }: Ambiente): boolean {
  try {
    return typeof navegador.share === "function" && navegador.canShare?.({ files: [arquivo] }) === true;
  } catch {
    return false;
  }
}

export function ambienteDoNavegador(): Ambiente {
  const ambiente: Ambiente = {
    navegador: navigator,
    buscar: (...args) => fetch(...args),
    esperarGravacoes: () => gravacoesDoBacklog.esperar(),
    copiarTexto: (texto) => navigator.clipboard.writeText(texto),
    noToque: window.matchMedia("(pointer: coarse)").matches,
  };
  if (navigator.clipboard?.write && typeof ClipboardItem !== "undefined" && ClipboardItem.supports?.("image/png")) {
    ambiente.copiar = (arquivo) => navigator.clipboard.write([new ClipboardItem({ "image/png": arquivo })]);
  }
  return ambiente;
}
