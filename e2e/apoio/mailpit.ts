// O Mailpit é a caixa de entrada falsa do Supabase local: os e-mails chegam nele
// e nunca saem para a internet. A API dele deixa o teste ler o e-mail de confirmação.
const MAILPIT = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";

type Busca = { messages: { ID: string }[] };
type Mensagem = { HTML: string };

const esperar = (ms: number) => new Promise((resolver) => setTimeout(resolver, ms));

/**
 * Espera o e-mail chegar para esse endereço e devolve o link do botão. Com um tipo, só serve o e-mail
 * com esse tipo no link: na troca de e-mail (QL-12), o endereço antigo já tem o da confirmação do
 * cadastro na caixa. Vale o link do nosso modelo e o do modelo padrão do Supabase.
 */
export async function linkDoEmail(para: string, tipo?: "email_change"): Promise<string> {
  for (let tentativa = 0; tentativa < 20; tentativa++) {
    const busca: Busca = await fetch(
      `${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${para}"`)}`,
    ).then((resposta) => resposta.json());

    const ultima = busca.messages?.[0];
    if (ultima) {
      const mensagem: Mensagem = await fetch(`${MAILPIT}/api/v1/message/${ultima.ID}`).then(
        (resposta) => resposta.json(),
      );
      const href = mensagem.HTML.match(tipo ? new RegExp(`href="([^"]*type=${tipo}[^"]*)"`) : /href="([^"]*token_hash=[^"]*)"/)?.[1];
      if (href) return href.replaceAll("&amp;", "&");
      if (!tipo) throw new Error(`O e-mail para ${para} chegou sem o link com token_hash.`);
    }
    await esperar(500);
  }
  throw new Error(`Nenhum e-mail chegou para ${para} em 10 segundos.`);
}

/** Apaga os e-mails desse endereço, para um cadastro novo com ele não achar o link do cadastro antigo. */
export async function esvaziarACaixa(para: string) {
  await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${para}"`)}`, { method: "DELETE" });
}
