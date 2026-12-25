"use client";

import { useActionState, useState, type CSSProperties } from "react";
import { IconeDaMidia } from "@/components/IconeDaMidia";
import type { StatusDoItem } from "@/domain/backlog/status";
import { precisaDoPrimeiroAcesso } from "@/domain/conta/primeiro-acesso";
import { acoesQueAnotam } from "@/lib/backlog/anotar";
import { statusNaTela, type AcoesDoBacklog } from "@/lib/backlog/na-busca";
import { ACOES_DO_SERVIDOR, useBacklogDaBusca } from "@/lib/backlog/useBacklogDaBusca";
import type { PedirBusca } from "@/lib/busca/espera";
import { useEmAlta, type PedirEmAlta } from "@/lib/busca/useEmAlta";
import type { Midia, ResultadoDaBusca } from "@/lib/busca/resultado";
import { textoDoContador } from "@/lib/conta/primeiro-acesso";
import { INFO_DAS_MIDIAS, MIDIAS } from "../../(app)/busca/midias";
import { Botao } from "@/components/Botao";
import { Icone } from "@/components/Icone";
import { esperarGravarAntesDeIr, gravacoesDoBacklog } from "@/lib/backlog/gravacoes";
import { useBusca } from "@/lib/busca/useBusca";
import type { RespostaDoEmAlta } from "@/lib/busca/emAlta";
import { intercalar } from "@/lib/busca/intercalar";
import { avisoForaDoAr, rotuloDoAdicionar, rotuloDoSelo } from "@/lib/busca/tela";
import { CapaVhs } from "../../(app)/busca/CapaVhs";
import { CreditoDoLivro } from "../../(app)/busca/CreditoDoLivro";
import { EscolherStatus } from "../../(app)/busca/EscolherStatus";
import { AvisoDoBacklog } from "../../(app)/busca/AvisoDoBacklog";
import { ComemorarNaBusca } from "../../(app)/busca/ComemorarNaBusca";
import c from "./Locadora.module.css";
import { prepararBalconista, type EstadoDoPular } from "./acoes";
import { Balconista } from "./Balconista";
import type { Obra } from "./indicacoes";

/** O que uma vaga mostra de cada item. */
export type ItemDaVaga = Pick<ResultadoDaBusca, "id" | "titulo" | "midia"> & {
  /** Um concluído libera o Início (09/12/2026). Quem já tem um ao abrir nem chega a esta tela. */
  status?: StatusDoItem;
};

type Props = {
  /** O que já estava no backlog ao abrir, do mais antigo para o mais novo. */
  itensIniciais: ItemDaVaga[];
  /** Na Locadora, a abertura já carregou o Em alta. */
  alta?: RespostaDoEmAlta | null;
  convite?: boolean;
  voltarAObra?: boolean;
  oferecerBalconista?: boolean;
  faltaUsuario?: boolean;
  voltar?: (itens: ItemDaVaga[]) => void;
  pular: (anterior: EstadoDoPular, completo: boolean) => Promise<EstadoDoPular>;
  /** Nos testes, uma busca de mentira; no app, a rota /api/busca. */
  pedir?: PedirBusca;
  /** Nos testes, um "Em alta" de mentira; no app, a rota /api/em-alta (QL-11). */
  pedirEmAlta?: PedirEmAlta;
  /** Nos testes, um backlog de mentira; no app, as Server Actions (QL-03). */
  acoes?: AcoesDoBacklog;
};

const plurais = { filme: "Filmes", serie: "Séries", jogo: "Jogos", livro: "Livros" };
const fichaDe = (id: string) => "/backlog/" + encodeURIComponent(id);

export function PrimeiroAcesso({ oferecerBalconista = true, itensIniciais, pular, pedir, pedirEmAlta, alta, convite, voltarAObra, voltar, faltaUsuario, acoes = ACOES_DO_SERVIDOR }: Props) {
  const [itens, setItens] = useState(itensIniciais);
  // Criadas uma vez: a busca guarda as ações que recebe ao abrir (useBacklogDaBusca).
  const [acoesQueContam] = useState(() =>
    acoesQueAnotam(acoes, {
      aoEntrar: ({ id, titulo, midia }, status) =>
        setItens((lista) => (lista.some((item) => item.id === id) ? lista : [...lista, { id, titulo, midia, status }])),
      aoMudar: (id, status) => setItens((lista) => lista.map((item) => (item.id === id ? { ...item, status } : item))),
      aoSair: (id) => setItens((lista) => lista.filter((item) => item.id !== id)),
    }),
  );
  const backlog = useBacklogDaBusca(acoesQueContam);
  const [filtro, filtrar] = useState<Midia | null>(null);
  const busca = useBusca({ pedir });
  const curta = busca.estado.fase === "curta";
  const local = useEmAlta(alta === undefined && curta, pedirEmAlta);
  const emAlta = alta === undefined ? local : alta;
  const fonte = curta ? emAlta : busca.resposta;
  const resultados = curta ? intercalar(emAlta?.fileiras.map(f => f.resultados) ?? []) : busca.resposta?.resultados ?? [];
  const visiveis = filtro ? resultados.filter(r => r.midia === filtro) : resultados;
  const aviso = avisoForaDoAr(fonte?.foraDoAr ?? []);
  const comemoracao = backlog.estado.comemoracoes[0];
  const concluidos = itens.filter(item => item.status === "concluido").length;
  const completo = !precisaDoPrimeiroAcesso({ itens: itens.length, concluidos, pulou: false });
  const indicar = oferecerBalconista && itens.some(item => item.status === "quero");
  const [estado, acaoDePular, pulando] = useActionState(async (anterior: EstadoDoPular): Promise<EstadoDoPular & { obras?: Obra[] }> => {
    const gravacaoPendente = gravacoesDoBacklog.pendente();
    if (!await gravacoesDoBacklog.esperar()) return { erro: "Uma obra não foi salva. Confira sua seleção." };
    if (oferecerBalconista && (indicar || gravacaoPendente)) {
      const resposta = await prepararBalconista();
      if (resposta.erro || resposta.obras?.length) return resposta;
    }
    return pular(anterior, completo);
  }, {});
  const abrirFicha = (evento: React.MouseEvent<HTMLAnchorElement>) => esperarGravarAntesDeIr(evento);

  if (estado.obras?.length) {
    return <Balconista obras={estado.obras} convite={convite} sair={() => pular({}, true)} />;
  }

  return (
    <div className={c.estante} inert={pulando} aria-busy={pulando}>
      {voltar && <button className={c.voltar} disabled={pulando} onClick={evento => {
        const botao = evento.currentTarget;
        if (!gravacoesDoBacklog.pendente()) return voltar(itens);
        void gravacoesDoBacklog.esperar().then(ok => {
          if (ok) requestAnimationFrame(() => botao.click());
        });
      }}><Icone nome="avancar" tamanho={16} />
        {faltaUsuario ? "Escolher nome para ver o convite" : "Voltar"}</button>}
      <div className={c.titulo}>
        <p className={c.rotulo}>Minha estante</p>
        <h1>O que vai na sua estante?</h1>
        <p>Toque nas capas para guardar na lista. Escolha quantas quiser.</p>
      </div>
      <div className={c.filtros}>
        <label className={c.busca}>
          <Icone nome="busca" tamanho={19} />
          <input type="search" placeholder="Buscar uma obra" aria-label="Filme, série, jogo ou livro"
            onChange={evento => busca.digitar(evento.target.value)}
            onKeyDown={evento => { if (evento.key === "Enter") busca.confirmar(); }} />
        </label>
        <div className={c.midias} role="group" aria-label="Filtrar por mídia">
          <button aria-pressed={!filtro} onClick={() => filtrar(null)}>Tudo</button>
          {MIDIAS.map(m => <button key={m} aria-pressed={filtro === m} aria-label={plurais[m]}
            style={{ "--tom": INFO_DAS_MIDIAS[m].cor } as CSSProperties}
            onClick={() => filtrar(filtro === m ? null : m)}>
            <IconeDaMidia midia={m} tamanho={20} /><span>{plurais[m]}</span>
          </button>)}
        </div>
      </div>
      {aviso && <p className={c.recado} role="status">{aviso}</p>}
      {busca.estado.fase === "falhou" ? (
        <div role="alert" className={c.recado}>Não deu para buscar agora. <button className={c.texto} onClick={busca.tentarDeNovo}>Tentar de novo</button></div>
      ) : !fonte ? (
        <p role="status" className={c.recado}>{curta ? "Carregando as capas…" : "Buscando…"}</p>
      ) : !visiveis.length ? (
        <p role="status" className={c.recado}>{filtro ? "Nenhuma obra neste filtro." : curta ? "Busque uma obra para começar." : "Não encontramos esse título."}</p>
      ) : (
        <ul className={c.grade} aria-label={curta ? "Em alta" : "Fitas encontradas"}>
          {visiveis.map(r => {
            const status = statusNaTela(r.id, fonte.noBacklog, backlog.estado.marcas)
              ?? (r.id in backlog.estado.marcas ? null : itens.find(i => i.id === r.id)?.status ?? null);
            const conteudo = <>
              <CapaVhs resultado={r} />
              {status && <span className={c.marca}><Icone nome="certo" tamanho={16} /></span>}
              <span className={c.nome}><IconeDaMidia midia={r.midia} tamanho={16} /><span>{r.titulo}</span></span>
            </>;
            return (
              <li key={r.id} style={{ "--cor-da-midia": INFO_DAS_MIDIAS[r.midia].cor } as CSSProperties}>
                {status ? (
                  <a className={c.obra} href={fichaDe(r.id)} onClick={abrirFicha} aria-label={rotuloDoSelo(r, status)}>{conteudo}</a>
                ) : (
                  <button className={c.obra} aria-label={rotuloDoAdicionar(r)} onClick={() => backlog.adicionar(r)}>{conteudo}</button>
                )}
                <EscolherStatus resultado={r} status={status} className={c.seta}
                  aoEscolher={(item, de, para) => de ? backlog.trocar(item, de, para) : backlog.adicionar(item, para)} />
                <CreditoDoLivro resultado={r} />
              </li>
            );
          })}
        </ul>
      )}

      <ol aria-label="Obras na estante" className="sr-only">
        {itens.map(item => <li key={item.id}>{item.titulo}<span>{INFO_DAS_MIDIAS[item.midia].nome}</span></li>)}
      </ol>
      <div className={c.rodape}>
        <div className={c.contagem}>
          <p role="status" className="contador-do-primeiro-acesso">{textoDoContador(itens.length)}</p>
          <AvisoDoBacklog aviso={backlog.estado.aviso} aoDesfazer={backlog.desfazer}
            aoTentarDeNovo={backlog.adicionar} fichaDe={fichaDe} aoAbrirFicha={abrirFicha}
            aoFechar={backlog.fecharAviso} aoSegurar={backlog.segurarAviso} aoSoltar={backlog.soltarAviso} naBarra />
        </div>
        {completo && !indicar && !convite && !faltaUsuario && !voltarAObra ? (
          <a href="/inicio" className="botao botao-principal no-underline" onClick={abrirFicha}>Ir para o Início</a>
        ) : (
          <form action={acaoDePular}>
            <Botao type="submit" disabled={pulando}>{pulando ? "Preparando…" : indicar ? "Continuar" : convite ? "Ver convite" : faltaUsuario ? "Seguir sem convite" : voltarAObra ? "Voltar à obra" : itens.length ? "Continuar" : "Agora não"}</Botao>
          </form>
        )}
        {estado.erro && <p role="alert" className="w-full text-detalhe text-filme">{estado.erro}</p>}
      </div>
      {comemoracao && <ComemorarNaBusca key={comemoracao.resultado.id} comemoracao={comemoracao}
        ficha={fichaDe(comemoracao.resultado.id)} aoAbrirFicha={abrirFicha} aoFechar={backlog.fecharComemoracao} />}
    </div>
  );
}
