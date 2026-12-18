"use client";

import { useActionState, useState } from "react";
import { IconeDaMidia } from "@/components/IconeDaMidia";
import type { StatusDoItem } from "@/domain/backlog/status";
import { ITENS_DO_PRIMEIRO_ACESSO, precisaDoPrimeiroAcesso } from "@/domain/conta/primeiro-acesso";
import { acoesQueAnotam } from "@/lib/backlog/anotar";
import type { AcoesDoBacklog } from "@/lib/backlog/na-busca";
import { ACOES_DO_SERVIDOR } from "@/lib/backlog/useBacklogDaBusca";
import type { PedirBusca } from "@/lib/busca/espera";
import type { PedirEmAlta } from "@/lib/busca/useEmAlta";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import { textoDoContador } from "@/lib/conta/primeiro-acesso";
import { INFO_DAS_MIDIAS } from "../../(app)/busca/midias";
import { TelaDeBusca } from "../../(app)/busca/TelaDeBusca";
import type { EstadoDoPular } from "./acoes";

/** O que uma vaga mostra de cada item. */
export type ItemDaVaga = Pick<ResultadoDaBusca, "id" | "titulo" | "midia"> & {
  /** Um concluído libera o Início (09/12/2026). Quem já tem um ao abrir nem chega a esta tela. */
  status?: StatusDoItem;
};

type Props = {
  /** O que já estava no backlog ao abrir, do mais antigo para o mais novo. */
  itensIniciais: ItemDaVaga[];
  /** O "Agora não": no app, a Server Action; nos testes, de mentira. */
  pular: (anterior: EstadoDoPular) => Promise<EstadoDoPular>;
  /** Nos testes, uma busca de mentira; no app, a rota /api/busca. */
  pedir?: PedirBusca;
  /** Nos testes, um "Em alta" de mentira; no app, a rota /api/em-alta (QL-11). */
  pedirEmAlta?: PedirEmAlta;
  /** Nos testes, um backlog de mentira; no app, as Server Actions (QL-03). */
  acoes?: AcoesDoBacklog;
};

/**
 * O primeiro acesso (S2-01, wireframe W-02): três vagas, a busca de sempre e o contador.
 * Ao completar os 3, ou com um já concluído, aparece o "Ir para o Início"; a pessoa não é levada sozinha, para
 * não perder a tela no meio de uma busca. Critérios em docs/features/ql-01-conta.feature.
 */
export function PrimeiroAcesso({ itensIniciais, pular, pedir, pedirEmAlta, acoes = ACOES_DO_SERVIDOR }: Props) {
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
  const [estado, acaoDePular, pulando] = useActionState(pular, {});
  // O lugar do aviso de adicionado, na barra de baixo: ele aparece no lugar do contador.
  const [lugarDoAviso, setLugarDoAviso] = useState<HTMLElement | null>(null);
  const concluidos = itens.filter((item) => item.status === "concluido").length;
  const completo = !precisaDoPrimeiroAcesso({ itens: itens.length, concluidos, pulou: false });

  return (
    <div className="primeiro-acesso mx-auto flex w-full max-w-[980px] flex-col gap-8">
      <div className="flex flex-col gap-3">
        <p className="m-0 text-rotulo font-bold tracking-[3px] text-texto-2">PRIMEIRO ACESSO</p>
        <h1 className="m-0 text-titulo-celular leading-[1.15] font-bold tracking-[-0.5px] md:text-titulo md:tracking-[-1px]">
          O que você quer ver, jogar ou ler?
        </h1>
        <p className="m-0 max-w-[560px] text-corpo leading-[1.6] text-texto-2">
          Adicione {ITENS_DO_PRIMEIRO_ACESSO} itens para começar o seu backlog. Depois dá para mudar tudo.
        </p>
      </div>

      <Vagas itens={itens} />

      <TelaDeBusca
        pedir={pedir}
        pedirEmAlta={pedirEmAlta}
        acoes={acoesQueContam}
        dentroDeOutraTela
        lugarDoAviso={lugarDoAviso}
      />

      {/* Fica sempre à vista, embaixo, enquanto a lista da busca rola. O aviso de adicionado
          ocupa o lugar do contador enquanto aparece, sem cobrir a lista (revisão de 08/12/2026). */}
      <div className="barra-do-primeiro-acesso sticky bottom-0 z-20 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-borda bg-fundo pt-4 pb-6">
        <div className="lugar-do-contador">
          <p role="status" className="contador-do-primeiro-acesso m-0 text-corpo text-texto-2">
            {textoDoContador(itens.length, concluidos)}
          </p>
          <div ref={setLugarDoAviso} />
        </div>
        {completo ? (
          // Um <a> comum, e não o Link: o Início é pedido de novo ao servidor, que conta os itens
          // agora. Com o Link, o navegador reaproveitava o /inicio que, na entrada, tinha desviado
          // para cá, e voltava para o primeiro acesso (o teste de ponta a ponta pegou).
          <a href="/inicio" className="botao botao-principal no-underline">
            Ir para o Início
          </a>
        ) : (
          <form action={acaoDePular}>
            <button type="submit" className="botao botao-secundario" disabled={pulando}>
              Agora não
            </button>
          </form>
        )}
        {estado.erro && (
          <p role="alert" className="m-0 w-full text-detalhe text-filme">
            {estado.erro}
          </p>
        )}
      </div>
    </div>
  );
}

/** As três vagas: cada item que entra ocupa a próxima; as livres ficam tracejadas. */
function Vagas({ itens }: { itens: ItemDaVaga[] }) {
  const vagas = Array.from({ length: ITENS_DO_PRIMEIRO_ACESSO }, (_, posicao) => itens[posicao] ?? null);
  return (
    <ol aria-label={`Seus ${ITENS_DO_PRIMEIRO_ACESSO} primeiros itens`} className="m-0 grid list-none grid-cols-3 gap-2 p-0 md:gap-4">
      {vagas.map((item, posicao) => {
        if (!item) {
          return (
            <li
              key={`livre-${posicao}`}
              className="flex min-h-[72px] items-center justify-center rounded-xl border-2 border-dashed border-texto-2 p-3 text-detalhe text-texto-2 md:justify-start md:px-4 md:text-item"
            >
              {posicao + 1}º item<span className="sr-only">, livre</span>
            </li>
          );
        }
        const midia = INFO_DAS_MIDIAS[item.midia];
        return (
          <li
            key={item.id}
            className="flex min-h-[72px] min-w-0 flex-col gap-2 rounded-xl border-2 border-borda-forte bg-superficie p-3 md:flex-row md:items-center md:gap-3 md:px-4"
          >
            {/* A cor nunca vai sozinha: vem com o ícone e o nome da mídia. */}
            <span
              aria-hidden="true"
              className="flex h-10 w-8 shrink-0 items-center justify-center rounded-md text-fundo"
              style={{ background: midia.cor }}
            >
              <IconeDaMidia midia={item.midia} tamanho={16} />
            </span>
            <span className="flex min-w-0 flex-col gap-1">
              <span className="truncate text-detalhe font-bold md:text-item">{item.titulo}</span>
              <span className="text-micro font-bold tracking-[2px] uppercase" style={{ color: midia.cor }}>
                {midia.nome}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
