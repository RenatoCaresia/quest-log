import { intercalar } from "./intercalar";
import { POR_FONTE, type ResultadoDaBusca } from "./resultado";
import { semAcento } from "./texto";

function normalizar(texto: string) {
  return semAcento(texto).trim().replace(/\s+/g, " ");
}

function mesmoTexto(um: ResultadoDaBusca, outro: ResultadoDaBusca) {
  if (!um.autoria?.trim() || !outro.autoria?.trim()) return false;
  return normalizar(um.autoria) === normalizar(outro.autoria) && normalizar(um.titulo) === normalizar(outro.titulo);
}

/** O texto só desempata um par inequívoco. Nunca vira uma associação gravada no banco. */
export function juntarLivros(obras: ResultadoDaBusca[], volumes: ResultadoDaBusca[]): ResultadoDaBusca[] {
  const porId = new Map(obras.map((livro) => [livro.id, livro]));
  const doGoogle = new Map<string, ResultadoDaBusca>();
  for (const volume of volumes) {
    let livro = volume;
    if (volume.id.startsWith("gb-")) {
      const candidatas = obras.filter((obra) => mesmoTexto(obra, volume));
      if (candidatas.length === 1 && volumes.filter((outro) => mesmoTexto(outro, volume)).length === 1) {
        livro = { ...candidatas[0], volumeGoogle: volume.volumeGoogle };
      }
    }
    porId.delete(livro.id);
    if (!doGoogle.has(livro.id)) doGoogle.set(livro.id, livro);
  }
  return intercalar([[...doGoogle.values()], [...porId.values()]]).slice(0, POR_FONTE);
}
