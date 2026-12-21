import { cacheLife } from "next/cache";
import {
  FONTE_DA_NOTA,
  notaDoPublicoNaFonte,
  textoDaNotaDoPublico,
  type AmbienteDaNota,
  type NotaDoPublicoNaFicha,
} from "@/lib/backlog/nota-do-publico";
import type { Midia } from "@/lib/busca/resultado";

/** A nota que veio da fonte, ou o motivo da falha (host e status, ou a variável que falta). */
type NotaGuardada = { nota: number | null } | { falhou: string };

/**
 * A nota do público guardada por algumas horas: ela muda devagar, e a fonte não precisa de um
 * pedido a cada ficha aberta. A falha volta como valor, e não como erro, que o Next registraria
 * sem o motivo; ela fica guardada só por um segundo, e a próxima ficha pergunta de novo.
 */
async function notaGuardada(id: string, midia: Midia): Promise<NotaGuardada> {
  "use cache";
  try {
    const nota = await notaDoPublicoNaFonte({ id, midia }, ambienteDaNota());
    cacheLife("hours");
    return { nota };
  } catch (erro) {
    cacheLife("seconds");
    return { falhou: erro instanceof Error ? erro.message : String(erro) };
  }
}

/** Só as variáveis que a nota do público lê. */
export function ambienteDaNota(): AmbienteDaNota {
  const { TMDB_READ_ACCESS_TOKEN, TWITCH_CLIENT_ID, TWITCH_CLIENT_SECRET, OPEN_LIBRARY_CONTACT_EMAIL } = process.env;
  const { TMDB_API_URL, IGDB_API_URL, TWITCH_TOKEN_URL, OPEN_LIBRARY_URL } = process.env;
  return {
    TMDB_READ_ACCESS_TOKEN,
    TWITCH_CLIENT_ID,
    TWITCH_CLIENT_SECRET,
    OPEN_LIBRARY_CONTACT_EMAIL,
    TMDB_API_URL,
    IGDB_API_URL,
    TWITCH_TOKEN_URL,
    OPEN_LIBRARY_URL,
  };
}

/**
 * A nota do público na ficha, buscada na fonte quando ela abre, à parte da "Sua nota"
 * (docs/features/ql-04-concluir-e-avaliar.feature). Sem resposta da fonte, "indisponível agora".
 */
export async function NotaDoPublico({ id, midia }: { id: string; midia: Midia }) {
  const guardada = await notaGuardada(id, midia);
  if ("falhou" in guardada) {
    // Só o motivo (host e status, ou a variável que falta): nem o item nem chave nenhuma.
    console.error("[Nota do público] não deu para buscar a nota", { mensagem: guardada.falhou });
  }
  const nota: NotaDoPublicoNaFicha = "falhou" in guardada ? "indisponivel" : guardada.nota;
  return <LinhaDaNotaDoPublico nota={nota} midia={midia} />;
}

/** "Nota do público: ★ 4,1 no TMDB", "sem nota", "indisponível agora" ou, enquanto busca, "buscando…". */
export function LinhaDaNotaDoPublico({ nota, midia }: { nota: NotaDoPublicoNaFicha | "buscando"; midia: Midia }) {
  return (
    <p className="nota-do-publico">
      {typeof nota === "number" ? <span className="sr-only">Nota do público:{" "}</span> : "Nota do público: "}
      {nota === "buscando" ? (
        "buscando…"
      ) : typeof nota === "number" ? (
        <>
          {/* A estrela é desenho: o leitor ouve "Nota do público: 4,1 no TMDB". */}
          <strong className="nota-do-publico-numero">
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" className="nota-do-publico-estrela">
              <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" />
            </svg>
            {textoDaNotaDoPublico(nota)}
          </strong>{" "}
          {FONTE_DA_NOTA[midia]}
        </>
      ) : (
        textoDaNotaDoPublico(nota)
      )}
    </p>
  );
}
