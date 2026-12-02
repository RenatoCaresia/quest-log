// O Mailpit é a caixa de entrada falsa do Supabase local: os e-mails chegam nele
// e nunca saem para a internet. A API dele deixa o teste ler o e-mail de confirmação.
const MAILPIT = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";

type Busca = { messages: { ID: string }[] };
type Mensagem = { HTML: string };

const esperar = (ms: number) => new Promise((resolver) => setTimeout(resolver, ms));

/** Espera o e-mail chegar para esse endereço e devolve o link do botão. */
export async function linkDoEmail(para: string): Promise<string> {
  for (let tentativa = 0; tentativa < 20; tentativa++) {
    const busca: Busca = await fetch(
      `${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${para}"`)}`,
    ).then((resposta) => resposta.json());

    const ultima = busca.messages?.[0];
    if (ultima) {
      const mensagem: Mensagem = await fetch(`${MAILPIT}/api/v1/message/${ultima.ID}`).then(
        (resposta) => resposta.json(),
      );
      const href = mensagem.HTML.match(/href="([^"]*token_hash=[^"]*)"/)?.[1];
      if (!href) throw new Error(`O e-mail para ${para} chegou sem o link com token_hash.`);
      return href.replaceAll("&amp;", "&");
    }
    await esperar(500);
  }
  throw new Error(`Nenhum e-mail chegou para ${para} em 10 segundos.`);
}
