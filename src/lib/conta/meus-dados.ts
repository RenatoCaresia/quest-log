// O arquivo com tudo o que o app guarda de uma pessoa (QL-12). As linhas vêm da função meus_dados, no
// banco; aqui elas viram um arquivo que se lê sem conhecer as tabelas: a nota em estrelas, o título ao
// lado do id, e sem as partes vazias.
import { NOMES_DE_QUEM_VE, type QuemVe } from "@/domain/conta/fotos";
import { lerItem } from "@/domain/conta/itens";
import { calcularNivel } from "@/domain/progressao/nivel";

type Linha = Record<string, unknown>;

/** O que a função meus_dados devolve: uma lista por tabela. */
export type DadosDoBanco = {
  conta: {
    nome: string | null;
    usuario: string | null;
    biografia: string | null;
    avatar: string | null;
    fundo: string | null;
    moldura: string | null;
    /** O título escolhido no lugar do título do nível (QL-13). */
    titulo: string | null;
    fuso: string | null;
    /** As imagens próprias do cartão: o caminho no balde e o enquadramento (QL-13). */
    imagem_do_avatar?: { caminho: string; x: number; y: number; zoom: number } | null;
    imagem_do_fundo?: { caminho: string; x: number; y: number; zoom: number } | null;
    /** Quem vê as fotos. null para quem já tinha uma e ainda não escolheu: só a pessoa vê. */
    fotos: QuemVe | null;
  };
  titulos: Linha[];
  sessoes: Linha[];
  temporadas_terminadas: Linha[];
  progresso: Linha[];
  xp: Linha[];
  side_quests: Linha[];
  metas_anuais: Linha[];
  conquistas: Linha[];
  conquistas_antigas: Linha[];
  /** Os seis do Perfil, na ordem, com o título e a mídia (QL-13). */
  favoritos: Linha[];
  /** As conquistas à vista no Perfil, na ordem (QL-13). */
  conquistas_fixadas: Linha[];
  /** Os itens que a pessoa ganhou para o Perfil, com o dia (QL-13). */
  itens_do_perfil: Linha[];
};

export type Dono = { email: string; criadaEm: string };

/** As imagens próprias, já em texto, pelo caminho delas no balde. */
export type ImagensEmTexto = Map<string, string>;
type Relogio = { agora: Date; fuso: string };

/** O nome do arquivo, com o dia de hoje no fuso da conta. */
export function nomeDoArquivo({ agora, fuso }: Relogio): string {
  // O formato do Canadá em inglês é o AAAA-MM-DD, que põe os arquivos em ordem numa pasta.
  const dia = new Intl.DateTimeFormat("en-CA", { timeZone: fuso, dateStyle: "short" }).format(agora);
  return `quest-log-meus-dados-${dia}.json`;
}

/** Os ids de uma obra nas fontes (TMDB, IGDB, Open Library e Google Books). Os outros são internos do app. */
const ID_DE_OBRA = /^(tmdb|igdb|ol|gb)-/;

/** O conteúdo do arquivo. */
export function montarMeusDados(dono: Dono, banco: DadosDoBanco, { agora }: Relogio, imagens: ImagensEmTexto = new Map()): Linha {
  const tituloDe = new Map(banco.titulos.map((item) => [item.id_na_fonte, item.titulo]));
  /** Um evento com o nome da obra, se ela ainda está no backlog; sem obra, sem o id interno. */
  const comOTitulo = ({ id_na_fonte: id, ...evento }: Linha): Linha =>
    ID_DE_OBRA.test(String(id)) ? { titulo: tituloDe.get(id), id_na_fonte: id, ...evento } : evento;
  const semOId = (linha: Linha): Linha => ({ ...linha, id: undefined });

  const xpTotal = banco.xp.reduce((soma, evento) => soma + Number(evento.xp), 0);
  const partes: Record<string, Linha[]> = {
    titulos: banco.titulos.map(({ nota, ...item }) => ({ ...item, nota_em_estrelas: nota === null ? null : Number(nota) / 2 })),
    sessoes: banco.sessoes.map(comOTitulo),
    temporadas_terminadas: banco.temporadas_terminadas.map(comOTitulo),
    progresso: banco.progresso.map(comOTitulo),
    xp: banco.xp.map(comOTitulo),
    side_quests: banco.side_quests.map(semOId),
    metas_anuais: banco.metas_anuais.map(semOId),
    conquistas: banco.conquistas.map(semOId),
    conquistas_antigas: banco.conquistas_antigas,
    favoritos: banco.favoritos,
    conquistas_fixadas: banco.conquistas_fixadas,
    itens_do_perfil: banco.itens_do_perfil.map(({ item, ganho_em }) => ({ ...lerItem(String(item)), ganho_em })),
  };

  return {
    app: "Quest Log",
    gerado_em: agora.toISOString(),
    conta: semVazios({
      email: dono.email,
      criada_em: dono.criadaEm,
      ...banco.conta,
      imagem_do_avatar: comAImagem(banco.conta.imagem_do_avatar, imagens),
      imagem_do_fundo: comAImagem(banco.conta.imagem_do_fundo, imagens),
      fotos: undefined,
      quem_ve_as_fotos: NOMES_DE_QUEM_VE[banco.conta.fotos ?? "eu"],
    }),
    xp_total: xpTotal,
    nivel: calcularNivel(xpTotal),
    // Uma parte vazia sai do arquivo: quem não descobriu nenhuma conquista não fica sabendo delas por aqui.
    ...Object.fromEntries(
      Object.entries(partes)
        .filter(([, linhas]) => linhas.length > 0)
        .map(([parte, linhas]) => [parte, linhas.map(semVazios)]),
    ),
  };
}

function semVazios(linha: Linha): Linha {
  return Object.fromEntries(Object.entries(linha).filter(([, valor]) => valor !== null && valor !== undefined));
}

/**
 * Uma imagem própria no arquivo: o enquadramento e a própria imagem, em texto. Sem o caminho no balde, que
 * começa pelo id interno da conta. null na imagem se ela não abriu.
 */
function comAImagem(imagem: DadosDoBanco["conta"]["imagem_do_avatar"], imagens: ImagensEmTexto): Linha | null {
  if (!imagem) return null;
  const { caminho, ...enquadramento } = imagem;
  return { ...enquadramento, imagem: imagens.get(caminho) ?? null };
}
