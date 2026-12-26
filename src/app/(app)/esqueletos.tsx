import { Bloco, Esqueleto } from "@/components/Esqueleto";
import atualmente from "./perfil/Atualmente.module.css";
import cartao from "./perfil/Cartao.module.css";
import conta from "./perfil/conta/Conta.module.css";
import dias from "./perfil/DiasDoHistorico.module.css";
import favoritos from "./perfil/Favoritos.module.css";
import historico from "./perfil/historico/Historico.module.css";
import metasEQuests from "./perfil/MetasEQuests.module.css";
import perfil from "./perfil/Perfil.module.css";
import trajetoria from "./perfil/Trajetoria.module.css";

// A forma de cada tela enquanto ela carrega, com as mesmas classes da tela pronta: assim nada pula
// de lugar quando o conteúdo chega. Uma tela nova ganha o seu esqueleto aqui.

const vezes = (quantas: number) => Array.from({ length: quantas }, (_, i) => i);

/** O Início sem quase nada em andamento, que é o arranjo mais curto: dois blocos em cada coluna. */
export function EsqueletoDoInicio() {
  const blocos = [
    { lugar: "inicio-andamento", conteudo: <><Bloco largura="45%" altura={20} /><Bloco largura="80%" altura={16} /><Bloco largura={200} altura={48} /></> },
    { lugar: "inicio-quests", conteudo: <><Bloco largura="45%" altura={20} /><Bloco altura={8} /><Bloco largura="60%" altura={32} /></> },
    { lugar: "inicio-nivel", conteudo: <><ComOSelo /><Bloco altura={8} /><Bloco largura="50%" altura={16} /></> },
    { lugar: "inicio-resumo", conteudo: <><Bloco largura="80%" altura={20} /><Bloco largura="80%" altura={20} /></> },
  ];
  return (
    <Esqueleto className="inicio-em-lista">
      {blocos.map(({ lugar, conteudo }) => (
        <div key={lugar} className={lugar}>
          <div className="secao-do-inicio">
            <div className="cabecalho-do-inicio">
              <Bloco largura={140} altura={20} />
            </div>
            <div className="cartao-do-inicio flex flex-col gap-4">{conteudo}</div>
          </div>
        </div>
      ))}
    </Esqueleto>
  );
}

/** O quadrado do nível, com o nome e o XP ao lado. */
function ComOSelo() {
  return (
    <div className="flex items-center gap-4">
      <Bloco largura={48} altura={48} />
      <div className="flex flex-1 flex-col gap-2">
        <Bloco largura="60%" altura={20} />
        <Bloco largura="30%" altura={16} />
      </div>
    </div>
  );
}

/** O Backlog: a fileira de filtros e a lista, ou a grade de capas no computador. */
export function EsqueletoDoBacklog() {
  return (
    <Esqueleto className="flex flex-col gap-4">
      <Bloco altura={44} className="md:max-w-[560px]" />
      <div className="lista-do-backlog">
        {vezes(8).map((item) => (
          <div key={item} className="item-do-backlog item-do-esqueleto">
            <Bloco className="capa-do-esqueleto" />
            <div className="item-do-backlog-texto">
              <Bloco largura="60%" altura={12} />
              <Bloco largura="90%" altura={16} />
              <Bloco largura="50%" altura={12} />
            </div>
          </div>
        ))}
      </div>
    </Esqueleto>
  );
}

/** Quests e metas: o título com o botão, o lugar das quests e os quatro lugares das metas do ano. */
export function EsqueletoDasQuests() {
  return (
    <Esqueleto className="flex flex-col gap-8">
      <div className="lista-de-quests">
        <div className="flex items-center justify-between gap-4">
          <Bloco largura="40%" altura={12} />
          <Bloco largura={132} altura={48} />
        </div>
        <div className="cartao-da-quest">
          <Bloco largura="40%" altura={20} />
          <Bloco altura={8} />
          <Bloco largura="60%" altura={16} />
        </div>
      </div>
      <div className="flex flex-col gap-4">
        <Bloco largura={200} altura={12} />
        <div className="metas-do-ano">
          {vezes(4).map((meta) => (
            <div key={meta} className="cartao-da-quest">
              <Bloco largura="70%" altura={24} />
              <Bloco altura={8} />
              <Bloco largura="80%" altura={16} />
            </div>
          ))}
        </div>
      </div>
    </Esqueleto>
  );
}

/** O cartão do Perfil: a cena, o retrato, o nome e o nível, nos lugares do cartão pronto. */
export function EsqueletoDoCartao() {
  return (
    <Esqueleto className={cartao.cartao}>
      <span className={cartao.cena} />
      <div className={cartao.dentro}>
        <Bloco largura="var(--retrato)" altura={0} className="aspect-square rounded-full" />
        <div className="flex flex-col gap-3">
          <Bloco largura="60%" altura={36} />
          <Bloco largura="40%" altura={16} />
          <Bloco largura="50%" altura={16} />
        </div>
        <div className={cartao.nivel}>
          <ComOSelo />
          <Bloco altura={12} />
        </div>
      </div>
    </Esqueleto>
  );
}

/** Os favoritos do Perfil: o título e os seis lugares da prateleira. */
export function EsqueletoDosFavoritos() {
  return (
    <Esqueleto className="flex flex-col gap-4">
      <div className={favoritos.cabecalho}>
        <Bloco largura={160} altura={14} />
      </div>
      <div className={favoritos.vitrine}>
        <ul className={favoritos.capas}>
          {vezes(6).map((lugar) => (
            <li key={lugar} className={favoritos.lugarVazio}>
              <span className={favoritos.tracejado} />
              <span className={favoritos.tabua} />
            </li>
          ))}
        </ul>
      </div>
    </Esqueleto>
  );
}

/** "Atualmente" no Perfil: o título e duas obras, com a capa, os textos e o botão. */
export function EsqueletoDoAtualmente() {
  return (
    <Esqueleto className="flex flex-col gap-4">
      <div className={atualmente.cabecalho}>
        <Bloco largura={120} altura={14} />
      </div>
      <div className={atualmente.lista}>
        {vezes(2).map((obra) => (
          <div key={obra} className={atualmente.obra}>
            <Bloco altura={0} className={`${atualmente.capa} aspect-[2/3]`} />
            <div className="flex flex-col gap-3">
              <Bloco largura="40%" altura={16} />
              <Bloco largura="70%" altura={20} />
              <Bloco largura={150} altura={44} />
            </div>
          </div>
        ))}
      </div>
    </Esqueleto>
  );
}

/** "Minha trajetória" no Perfil: o título, os totais das mídias e um ano da estante, com o mês ao lado. */
export function EsqueletoDaTrajetoria() {
  return (
    <Esqueleto className="flex flex-col gap-3">
      <div className={trajetoria.cabecalho}>
        <Bloco largura={160} altura={14} />
      </div>
      <div className={trajetoria.totais}>
        {vezes(5).map((midia) => (
          <div key={midia} className={trajetoria.total}>
            <Bloco largura="70%" altura={16} />
            <Bloco largura="50%" altura={24} />
          </div>
        ))}
      </div>
      <div className={trajetoria.estante}>
        <Bloco altura={160} />
        <Bloco altura={160} />
      </div>
    </Esqueleto>
  );
}

/** "Metas e quests" no Perfil: o título e as duas colunas, cada uma com duas linhas de andamento. */
export function EsqueletoDasMetasEQuests() {
  return (
    <Esqueleto className="flex flex-col gap-4">
      <div className={metasEQuests.cabecalho}>
        <Bloco largura={140} altura={14} />
      </div>
      <div className={metasEQuests.partes}>
        {vezes(2).map((parte) => (
          <div key={parte} className="flex flex-col gap-4">
            <Bloco largura={140} altura={20} />
            <Bloco altura={52} />
            <Bloco altura={52} />
          </div>
        ))}
      </div>
    </Esqueleto>
  );
}

/** Linhas do histórico: a figura e os dois textos, na mesma altura das prontas. */
function LinhasDoHistorico({ quantas }: { quantas: number }) {
  return vezes(quantas).map((linha) => (
    <div key={linha} className={dias.linha}>
      <Bloco largura={36} altura={48} />
      <div className={dias.textos}>
        <Bloco largura="60%" altura={16} />
        <Bloco largura="40%" altura={12} />
      </div>
    </div>
  ));
}

/** A "Atividade recente". As conquistas, ao lado, só aparecem para quem já descobriu alguma: aqui não há sinal delas. */
export function EsqueletoDaAtividade() {
  return (
    <Esqueleto className="flex flex-col gap-4">
      <div className={perfil.cabecalho}>
        <Bloco largura={160} altura={14} />
      </div>
      <div>
        <LinhasDoHistorico quantas={3} />
      </div>
    </Esqueleto>
  );
}

/** O histórico completo: os filtros e as primeiras linhas. */
export function EsqueletoDoHistorico() {
  return (
    <Esqueleto className={historico.historico}>
      <Bloco largura="80%" altura={44} />
      <div>
        <LinhasDoHistorico quantas={8} />
      </div>
    </Esqueleto>
  );
}

/** O fim do Perfil: o caminho para a conta. */
export function EsqueletoDoPerfil() {
  return (
    <Esqueleto className="flex flex-col gap-4">
      <Bloco largura={120} altura={12} />
      <Bloco altura={92} />
    </Esqueleto>
  );
}

/** Minha conta: as quatro partes, cada uma com o título, o texto e o botão. */
export function EsqueletoDaConta() {
  return (
    <Esqueleto className={conta.partes}>
      {vezes(5).map((parte) => (
        // "Quem vê o quê", no meio, ocupa a linha toda.
        <div key={parte} className={conta.parte} data-inteira={parte === 2 || undefined}>
          <Bloco largura={120} altura={20} />
          <div className="cartao-de-numero">
            <Bloco largura="80%" altura={48} />
            <Bloco largura={200} altura={48} />
          </div>
        </div>
      ))}
    </Esqueleto>
  );
}

/** Uma grade de cartões, para a coleção do Perfil. */
export function EsqueletoDeCartoes() {
  return (
    <Esqueleto className="flex flex-col gap-4">
      <Bloco largura={200} altura={32} />
      <div className="numeros-do-perfil">
        {vezes(4).map((cartao) => (
          <Bloco key={cartao} altura={140} />
        ))}
      </div>
    </Esqueleto>
  );
}

/** A ficha: a capa, com o título e os dados ao lado. */
export function EsqueletoDaFicha() {
  return (
    <Esqueleto className="pagina-do-item">
      <div className="pagina-do-item-capa">
        <Bloco className="capa-do-esqueleto" />
      </div>
      <div className="pagina-do-item-topo">
        <Bloco largura={56} altura={12} />
        <Bloco largura="70%" altura={36} />
        <Bloco largura="50%" altura={16} />
        <Bloco largura="40%" altura={16} />
      </div>
      <div className="pagina-do-item-corpo">
        <Bloco largura="45%" altura={16} />
        <Bloco altura={44} className="md:max-w-[380px]" />
      </div>
    </Esqueleto>
  );
}

/** Uma fileira do "Em alta", com as capas. */
export function EsqueletoDoEmAlta() {
  return (
    <Esqueleto className="flex flex-col gap-6">
      {vezes(2).map((fileira) => (
        <div key={fileira} className="flex flex-col gap-3">
          <Bloco largura={80} altura={12} />
          <div className="fileira-em-alta fileira-do-esqueleto">
            {vezes(8).map((card) => (
              <div key={card} className="card-em-alta">
                <Bloco className="capa-do-esqueleto" />
                <Bloco largura="80%" altura={16} />
                <Bloco altura={44} />
              </div>
            ))}
          </div>
        </div>
      ))}
    </Esqueleto>
  );
}

/** O primeiro acesso: o convite, as três vagas e o campo da busca. */
export function EsqueletoDoPrimeiroAcesso() {
  return (
    <Esqueleto className="mx-auto flex w-full max-w-[980px] flex-col gap-8">
      <div className="flex flex-col gap-3">
        <Bloco largura={140} altura={12} />
        <Bloco largura="70%" altura={36} />
        <Bloco largura="50%" altura={16} />
      </div>
      <Bloco altura={72} />
      <Bloco altura={52} />
    </Esqueleto>
  );
}
