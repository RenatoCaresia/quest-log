import { cacheLife } from "next/cache";
import {
  FONTE_DA_NOTA,
  notaDoPublicoNaFonte,
  textoDaNotaDoPublico,
  type AmbienteDaNota,
  type NotaDoPublicoNaFicha,
} from "@/lib/backlog/nota-do-publico";
import type { Midia } from "@/lib/busca/resultado";

/**
 * A nota do público guardada por algumas horas: ela muda devagar, e a fonte não precisa de um
 * pedido a cada ficha aberta. Uma falha não fica guardada: a próxima ficha pergunta de novo.
 */
async function notaGuardada(id: string, midia: Midia): Promise<number | null> {
  "use cache";
  cacheLife("hours");
  return notaDoPublicoNaFonte({ id, midia }, ambienteDaNota());
}

/** Só as variáveis que a nota do público lê. */
function ambienteDaNota(): AmbienteDaNota {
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
  let nota: NotaDoPublicoNaFicha;
  try {
    nota = await notaGuardada(id, midia);
  } catch (erro) {
    // Só o motivo (host e status, ou a variável que falta): nem o item nem chave nenhuma.
    console.error("[Nota do público] não deu para buscar a nota", {
      mensagem: erro instanceof Error ? erro.message : String(erro),
    });
    nota = "indisponivel";
  }
  return <LinhaDaNotaDoPublico nota={nota} midia={midia} />;
}

/** "Nota do público: ★ 4,1 no TMDB", "sem nota", "indisponível agora" ou, enquanto busca, "buscando…". */
export function LinhaDaNotaDoPublico({ nota, midia }: { nota: NotaDoPublicoNaFicha | "buscando"; midia: Midia }) {
  return (
    <p className="nota-do-publico">
      Nota do público:{" "}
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
