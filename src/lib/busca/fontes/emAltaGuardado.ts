// O "Em alta" guardado no servidor (QL-11). As tendências são as mesmas para todo mundo e mudam
// devagar: as fontes não precisam de um pedido a cada busca aberta.
import { cacheLife } from "next/cache";
import type { FontesDoEmAlta } from "../emAlta";
import type { ResultadoDaBusca } from "../resultado";
import { criarFontesDoEmAlta } from "./servidor";

/** Os títulos de uma mídia, ou o motivo da falha (host e status, ou a variável que falta). */
type EmAltaGuardado = { resultados: ResultadoDaBusca[] } | { falhou: string };

let fontesDoServidor: FontesDoEmAlta | null = null;

/** Montadas uma vez por servidor: assim o token da Twitch fica guardado entre os pedidos. */
function fontes(): FontesDoEmAlta {
  fontesDoServidor ??= criarFontesDoEmAlta({
    TMDB_READ_ACCESS_TOKEN: process.env.TMDB_READ_ACCESS_TOKEN,
    TWITCH_CLIENT_ID: process.env.TWITCH_CLIENT_ID,
    TWITCH_CLIENT_SECRET: process.env.TWITCH_CLIENT_SECRET,
    OPEN_LIBRARY_CONTACT_EMAIL: process.env.OPEN_LIBRARY_CONTACT_EMAIL,
    // Só no ponta a ponta, para pedir às fontes falsas (playwright.config.ts).
    TMDB_API_URL: process.env.TMDB_API_URL,
    IGDB_API_URL: process.env.IGDB_API_URL,
    TWITCH_TOKEN_URL: process.env.TWITCH_TOKEN_URL,
    OPEN_LIBRARY_URL: process.env.OPEN_LIBRARY_URL,
  });
  return fontesDoServidor;
}

/**
 * Cada mídia guardada à parte, por algumas horas: uma fonte fora do ar não apaga as outras.
 * A falha volta como valor, e não como erro, que o Next registraria sem o motivo; ela fica
 * guardada só por um segundo, e o próximo pedido pergunta de novo.
 */
async function emAltaGuardado(midia: keyof FontesDoEmAlta): Promise<EmAltaGuardado> {
  "use cache";
  try {
    const resultados = await fontes()[midia]();
    cacheLife("hours");
    return { resultados };
  } catch (erro) {
    cacheLife("seconds");
    return { falhou: erro instanceof Error ? erro.message : String(erro) };
  }
}

/** As fontes do "Em alta" para a rota: leem o que está guardado e registram as falhas no log. */
export function fontesDoEmAlta(): FontesDoEmAlta {
  const guardada = (midia: keyof FontesDoEmAlta) => async () => {
    const guardado = await emAltaGuardado(midia);
    if ("resultados" in guardado) return guardado.resultados;
    // Só o motivo: chave nenhuma. A tela mostra o aviso no lugar da fileira.
    console.error(`[Em alta] ${midia} fora do ar`, { mensagem: guardado.falhou });
    throw new Error(guardado.falhou);
  };
  return { filmes: guardada("filmes"), series: guardada("series"), jogos: guardada("jogos"), livros: guardada("livros") };
}
