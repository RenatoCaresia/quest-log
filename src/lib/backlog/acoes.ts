"use server";

// As Server Actions do backlog, que a tela chama. Cada uma é um endpoint público do app:
// a sessão vem dos cookies, e o banco recusa o que não for da própria pessoa.
import { revalidatePath } from "next/cache";
import { dataVale } from "@/domain/backlog/data-do-status";
import { notaValida } from "@/domain/backlog/nota";
import { podeEntrarComo, STATUS, type StatusDoItem } from "@/domain/backlog/status";
import { diaNoFuso } from "@/domain/datas";
import { paginaValida, totalValido } from "@/domain/progresso/livro";
import type { ProgressoDoItem } from "@/domain/progresso/progresso";
import { episodioValido, maisUmEpisodio } from "@/domain/progresso/serie";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import { verDeNovoMedindoOXp, type MudancaDeXp, type SessaoDeHoje } from "@/lib/progressao/servidor";
import { numerosDaFonte, type AmbienteDosNumeros, type NumerosDoProgresso } from "@/lib/progresso/numeros";
import { camposParaVoltar, episodiosDaSerie, faltamOsNumeros, numerosQueCabem, progressoDeQuemComeca } from "@/lib/progresso/registrar";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import type { RespostaDeAdicionar } from "./adicionar";
import type { ItemDoBacklog } from "./lista";
import { ERRO_DA_DATA } from "./mudar-data";
import { adicionar, buscarItem, darNota, desfazerVerDeNovo, marcarFavorito, mudarData, mudarStatus, registrarProgresso, tirar } from "./servidor";

type Cliente = Awaited<ReturnType<typeof criarClienteDoServidor>>;

/**
 * Adiciona um resultado da busca, como "Quero" ou já com outro status (QL-03). Quem começa um livro ou
 * uma série já entra com os números do progresso, como ao começar pela ficha.
 */
export async function adicionarAoBacklog(resultado: ResultadoDaBusca, status: StatusDoItem = "quero"): Promise<RespostaDeAdicionar> {
  if (!podeEntrarComo(status)) return { resultado: "falhou" };
  const progresso = status === "em_andamento" ? progressoDeQuemComeca(resultado.midia) : null;
  const numeros = progresso && numerosQueCabem(progresso, await numerosDaFonte(resultado, ambienteDosNumeros()));
  return adicionar(await criarClienteDoServidor(), resultado, status, numeros);
}

export async function tirarDoBacklog(idNaFonte: string): Promise<boolean> {
  return tirar(await criarClienteDoServidor(), idNaFonte);
}

/** O que a página do item recebe depois de mudar o item: o erro, ou o XP e as recompensas que a mudança deu. */
export type RespostaDaMudanca = { erro?: string; xp?: MudancaDeXp };

/**
 * Muda o status pela página do item (QL-04) e atualiza a página e o Backlog. Devolve o XP de
 * antes e de depois, para o aviso de concluir e de desmarcar (QL-05).
 */
export async function mudarStatusDoItem(idNaFonte: string, para: StatusDoItem): Promise<RespostaDaMudanca> {
  const resposta = await mudarStatusPelaBusca(idNaFonte, para);
  if (!resposta.erro) revalidatePath("/backlog", "layout");
  return resposta;
}

/**
 * A mesma mudança, pela Busca (QL-03). Sem atualizar as páginas: a tela já mostra o status novo, e
 * atualizar a do primeiro acesso, com um concluído, levaria a pessoa ao Início no meio da busca.
 */
export async function mudarStatusPelaBusca(idNaFonte: string, para: StatusDoItem): Promise<RespostaDaMudanca> {
  // A tela só oferece as transições permitidas; quem chamar a ação por fora ainda passa pelo banco.
  if (!(STATUS as readonly string[]).includes(para)) return { erro: ERRO_DE_STATUS };
  const supabase = await criarClienteDoServidor();
  // Ao começar um livro ou uma série, os números do progresso vêm da fonte (QL-10).
  const numeros = para === "em_andamento" ? await numerosQueFaltam(await itemDeQuemEntrou(supabase, idNaFonte)) : null;
  const xp = await mudarStatus(supabase, idNaFonte, para, numeros);
  return xp === null ? { erro: ERRO_DE_STATUS } : { xp };
}

/** Dá ou troca a nota pela página do item (QL-04), com o XP de antes e de depois (QL-05). */
export async function darNotaAoItem(idNaFonte: string, nota: number): Promise<RespostaDaMudanca> {
  if (!notaValida(nota)) return { erro: ERRO_DA_NOTA };
  const supabase = await criarClienteDoServidor();
  const xp = await darNota(supabase, idNaFonte, nota);
  if (xp === null) return { erro: ERRO_DA_NOTA };
  revalidatePath("/backlog", "layout");
  return { xp };
}

/** O que a página do item recebe depois do "Assisti de novo": o erro, ou a sessão de hoje. */
export type RespostaDeRever = { erro?: string; sessao?: SessaoDeHoje };

/** "Assisti de novo" (QL-06): registra a sessão de hoje, no máximo uma por dia, e devolve o que ela descobriu. */
export async function verDeNovoOItem(idNaFonte: string): Promise<RespostaDeRever> {
  const sessao = await verDeNovoMedindoOXp(await criarClienteDoServidor(), idNaFonte);
  if (sessao === null) return { erro: ERRO_DE_REVER };
  revalidatePath("/backlog", "layout");
  return { sessao };
}

/** O "Desfazer" do "Assisti de novo": tira a sessão daquele dia. Uma descoberta que ela deu fica. */
export async function desfazerVerDeNovoDoItem(idNaFonte: string, dia: string): Promise<{ erro?: string }> {
  const deu = await desfazerVerDeNovo(await criarClienteDoServidor(), idNaFonte, dia);
  if (!deu) return { erro: ERRO_DE_DESFAZER };
  revalidatePath("/backlog", "layout");
  return {};
}

/** Onde o dia começa antes no mundo. Quem sabe o "hoje" de verdade, o do fuso da conta, é o banco. */
const FUSO_MAIS_ADIANTADO = "Pacific/Kiritimati";

/** "Mudar data" (QL-04): o dia que a pessoa diz para o status de agora, sem mexer no que ele já contou. */
export async function mudarDataDoItem(idNaFonte: string, data: string): Promise<{ erro?: string }> {
  if (typeof data !== "string" || !dataVale(data, diaNoFuso(new Date(), FUSO_MAIS_ADIANTADO))) return { erro: ERRO_DA_DATA };
  const deu = await mudarData(await criarClienteDoServidor(), idNaFonte, data);
  if (!deu) return { erro: ERRO_DA_DATA };
  revalidatePath("/backlog", "layout");
  return {};
}

/** Marca ou desmarca o favorito, no card ou na página do item (QL-04). */
export async function marcarFavoritoDoItem(idNaFonte: string, favorito: boolean): Promise<{ erro?: string }> {
  if (typeof favorito !== "boolean") return { erro: ERRO_DO_FAVORITO };
  const deu = await marcarFavorito(await criarClienteDoServidor(), idNaFonte, favorito);
  if (!deu) return { erro: ERRO_DO_FAVORITO };
  revalidatePath("/backlog", "layout");
  return {};
}

/** O que a página do item recebe depois de registrar o progresso: o erro, ou o XP, que só uma descoberta dá (QL-06). */
export type RespostaDoProgresso = RespostaDaMudanca;

/**
 * Registra a página do livro e o total de páginas da edição de quem lê (QL-10). Sem o total,
 * a página vai até 10.000. O banco confere de novo e grava quanto o progresso avançou no ano.
 */
export async function registrarPaginaDoItem(
  idNaFonte: string,
  pagina: number,
  totalDePaginas: number | null,
): Promise<RespostaDoProgresso> {
  if (!paginaValida(pagina, totalDePaginas) || (totalDePaginas !== null && !totalValido(totalDePaginas, pagina))) {
    return { erro: ERRO_DA_PAGINA };
  }
  const supabase = await criarClienteDoServidor();
  const xp = await registrarProgresso(supabase, idNaFonte, { pagina, total_de_paginas: totalDePaginas });
  if (xp === null) return { erro: ERRO_DA_PAGINA };
  mostrarOProgressoNovo();
  return { xp };
}

/** Escolhe a temporada e o episódio da série (QL-10). Sem os episódios do TMDB, busca antes. */
export async function registrarEpisodioDoItem(idNaFonte: string, temporada: number, episodio: number): Promise<RespostaDoProgresso> {
  const supabase = await criarClienteDoServidor();
  const { episodios, numeros } = await episodiosDoItem(supabase, idNaFonte);
  if (!episodioValido({ temporada, episodio }, episodios)) return { erro: ERRO_DO_EPISODIO };
  return gravarEpisodio(supabase, idNaFonte, { temporada, episodio, ...numeros });
}

/** Marca mais um episódio: o seguinte da temporada, ou o primeiro da próxima (QL-10). */
export async function maisUmEpisodioDoItem(idNaFonte: string): Promise<RespostaDoProgresso> {
  const supabase = await criarClienteDoServidor();
  const { item, episodios, numeros } = await episodiosDoItem(supabase, idNaFonte);
  const onde = item?.progresso?.midia === "serie" ? item.progresso.onde : null;
  const proximo = episodios.length > 0 ? maisUmEpisodio(onde, episodios) : null;
  if (proximo === null) return { erro: ERRO_DO_EPISODIO };
  return gravarEpisodio(supabase, idNaFonte, { ...proximo, ...numeros });
}

/**
 * O Desfazer da ficha (decidido em 08/12/2026): volta o item ao progresso de antes do último
 * registro. Voltar desconta do ano, como corrigir para trás, e o banco confere de novo. Uma
 * conquista já descoberta continua.
 */
export async function voltarOProgressoDoItem(idNaFonte: string, antes: ProgressoDoItem): Promise<RespostaDoProgresso> {
  if (typeof antes !== "object" || antes === null) return { erro: ERRO_DE_DESFAZER };
  const supabase = await criarClienteDoServidor();
  const item = await itemDeQuemEntrou(supabase, idNaFonte);
  const campos = camposParaVoltar(item?.progresso ?? null, antes);
  if (campos === null) return { erro: ERRO_DE_DESFAZER };
  const xp = await registrarProgresso(supabase, idNaFonte, campos);
  if (xp === null) return { erro: ERRO_DE_DESFAZER };
  mostrarOProgressoNovo();
  return { xp };
}

async function gravarEpisodio(
  supabase: Cliente,
  idNaFonte: string,
  campos: { temporada: number; episodio: number } & Partial<NumerosDoProgresso>,
): Promise<RespostaDoProgresso> {
  const xp = await registrarProgresso(supabase, idNaFonte, campos);
  if (xp === null) return { erro: ERRO_DO_EPISODIO };
  mostrarOProgressoNovo();
  return { xp };
}

/** O progresso se registra na ficha e no Perfil (QL-13): as duas telas se atualizam onde a pessoa estiver. */
function mostrarOProgressoNovo() {
  revalidatePath("/backlog", "layout");
  revalidatePath("/perfil");
}

/** O item de quem entrou, ou null se não deu para ler (aí o banco recusa a gravação). */
async function itemDeQuemEntrou(supabase: Cliente, idNaFonte: string): Promise<ItemDoBacklog | null> {
  const item = await buscarItem(supabase, idNaFonte);
  return item === "falhou" ? null : item;
}

/** Os números que faltam no item e que cabem nele, buscados na fonte. */
async function numerosQueFaltam(item: ItemDoBacklog | null): Promise<NumerosDoProgresso | null> {
  if (item === null || !faltamOsNumeros(item.progresso)) return null;
  return numerosQueCabem(item.progresso, await numerosDaFonte(item, ambienteDosNumeros()));
}

/** Só as variáveis que a busca dos números lê. */
function ambienteDosNumeros(): AmbienteDosNumeros {
  const { TMDB_READ_ACCESS_TOKEN, OPEN_LIBRARY_CONTACT_EMAIL, TMDB_API_URL, OPEN_LIBRARY_URL } = process.env;
  return { TMDB_READ_ACCESS_TOKEN, OPEN_LIBRARY_CONTACT_EMAIL, TMDB_API_URL, OPEN_LIBRARY_URL };
}

/** Os episódios da série; se faltavam, os do TMDB, que vão para o banco junto com o episódio. */
async function episodiosDoItem(supabase: Cliente, idNaFonte: string) {
  const item = await itemDeQuemEntrou(supabase, idNaFonte);
  const numeros = await numerosQueFaltam(item);
  return { item, numeros, episodios: episodiosDaSerie(item?.progresso ?? null, numeros) };
}

const ERRO_DE_STATUS = "Não deu para mudar o status agora. Tente de novo.";
const ERRO_DA_NOTA = "Não deu para salvar a nota agora. Tente de novo.";
const ERRO_DE_REVER = "Não deu para registrar agora. Tente de novo.";
const ERRO_DO_FAVORITO = "Não deu para mudar o favorito agora. Tente de novo.";
const ERRO_DA_PAGINA = "Não deu para salvar a página agora. Tente de novo.";
const ERRO_DO_EPISODIO = "Não deu para salvar o episódio agora. Tente de novo.";
const ERRO_DE_DESFAZER = "Não deu para desfazer agora. Tente de novo.";
