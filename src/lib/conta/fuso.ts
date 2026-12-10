// O fuso de quem usa, guardado na conta (QL-06): os dias do Maratonista e as datas das
// conquistas seguem ele, e os prazos das quests (QL-07) também vão seguir. O app manda o fuso
// do navegador a cada vez que abre; o banco confere de novo se ele existe.

/** O fuso de quem ainda não tem um guardado, como o banco (fuso_da_conta). */
export const FUSO_PADRAO = "America/Sao_Paulo";

/** Um nome de fuso que o navegador e o servidor conhecem, como "America/Sao_Paulo". */
export function fusoValido(fuso: unknown): fuso is string {
  if (typeof fuso !== "string" || fuso.length === 0 || fuso.length > 64) return false;
  try {
    new Intl.DateTimeFormat("pt-BR", { timeZone: fuso });
    return true;
  } catch {
    return false;
  }
}

export type PedidoDoFuso = {
  logado: boolean;
  /** O corpo do pedido, como veio: { fuso: "America/Sao_Paulo" }. */
  corpo: unknown;
  /** Grava o fuso na conta de quem entrou; false se o banco recusou. */
  gravar: (fuso: string) => Promise<boolean>;
};

export type RespostaDoFuso = { status: number; corpo: { fuso: string } | { erro: string } };

/** A regra da rota /api/fuso: só quem entrou grava, e só um fuso que existe. */
export async function responderFuso(pedido: PedidoDoFuso): Promise<RespostaDoFuso> {
  if (!pedido.logado) return { status: 401, corpo: { erro: "Entre na sua conta para guardar o seu fuso." } };
  const fuso = typeof pedido.corpo === "object" && pedido.corpo !== null ? (pedido.corpo as { fuso?: unknown }).fuso : undefined;
  if (!fusoValido(fuso)) return { status: 400, corpo: { erro: "Esse fuso não existe." } };
  if (!(await pedido.gravar(fuso))) return { status: 500, corpo: { erro: "Não deu para guardar o seu fuso agora." } };
  return { status: 200, corpo: { fuso } };
}
