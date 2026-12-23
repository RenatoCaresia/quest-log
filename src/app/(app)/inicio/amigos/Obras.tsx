"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useContext, type CSSProperties, type ReactNode } from "react";
import { Icone } from "@/components/Icone";
import { IconeDaMidia } from "@/components/IconeDaMidia";
import { Retrato } from "@/components/Retrato";
import { nomeDoStatus } from "@/domain/backlog/status";
import { fotoNaTela } from "@/lib/conta/foto-de-outro";
import { esperarGravarAntesDeIr } from "@/lib/backlog/gravacoes";
import { ACOES_DO_SERVIDOR, useBacklogDaBusca } from "@/lib/backlog/useBacklogDaBusca";
import { CapaVhs } from "../../busca/CapaVhs";
import { AvisoDoBacklog } from "../../busca/AvisoDoBacklog";
import { ComemorarNaBusca } from "../../busca/ComemorarNaBusca";
import { EscolherStatus } from "../../busca/EscolherStatus";
import { INFO_DAS_MIDIAS } from "../../busca/midias";
import { nome, type Obra, type Pessoa, type JanelaSocial } from "./tipos";
import css from "./Social.module.css";

type Contexto = { backlog: ReturnType<typeof useBacklogDaBusca>; abrir: (j: JanelaSocial) => void; origem: "amigos" | "inicio" };
const ContextoDasObras = createContext<Contexto | null>(null);
export function useObras() {
  const contexto = useContext(ContextoDasObras);
  if (!contexto) throw new Error("Falta a lista de obras.");
  return contexto;
}

function ficha(id: string, origem: string) {
  return "/backlog/" + encodeURIComponent(id) + "?de=" + origem;
}

/** O mesmo caminho da Busca, com a fila de gravações, o desfazer e as comemorações do app. */
export function Obras({ children, abrir, origem }: Pick<Contexto, "abrir" | "origem"> & { children: ReactNode }) {
  const router = useRouter();
  const atualizar = () => router.refresh();
  const backlog = useBacklogDaBusca({
    async adicionar(resultado, status) {
      const resposta = await ACOES_DO_SERVIDOR.adicionar(resultado, status);
      atualizar();
      return resposta;
    },
    async mudar(id, status) {
      const resposta = await ACOES_DO_SERVIDOR.mudar(id, status);
      atualizar();
      return resposta;
    },
    async tirar(id) {
      const saiu = await ACOES_DO_SERVIDOR.tirar(id);
      atualizar();
      return saiu;
    },
  });
  const festa = backlog.estado.comemoracoes[0];
  return (
    <ContextoDasObras.Provider value={{ backlog, abrir, origem }}>
      {children}
      <AvisoDoBacklog
        aviso={backlog.estado.aviso} aoDesfazer={backlog.desfazer} aoTentarDeNovo={backlog.adicionar}
        fichaDe={(id) => ficha(id, origem)} aoAbrirFicha={(evento) => esperarGravarAntesDeIr(evento)}
        aoFechar={backlog.fecharAviso} aoSegurar={backlog.segurarAviso} aoSoltar={backlog.soltarAviso}
      />
      {festa && <ComemorarNaBusca key={festa.resultado.id} comemoracao={festa} ficha={ficha(festa.resultado.id, origem)}
        voltar="Voltar ao Início" aoAbrirFicha={(evento) => esperarGravarAntesDeIr(evento)} aoFechar={backlog.fecharComemoracao} />}
    </ContextoDasObras.Provider>
  );
}

export function Foto({ pessoa, tamanho = 44 }: { pessoa: Pessoa; tamanho?: number }) {
  return (
    <span className={css.foto} style={{ "--retrato": tamanho + "px" } as CSSProperties}>
      <Retrato avatar={pessoa.avatar} imagem={fotoNaTela(pessoa.chave, "avatar", pessoa.imagemDoAvatar)} moldura={pessoa.moldura} inicial={nome(pessoa).replace(/^@/, "").charAt(0).toUpperCase()} />
    </span>
  );
}

export function Nome({ pessoa, sub, tamanho, estatico = false }: { pessoa: Pessoa; sub?: string; tamanho?: number; estatico?: boolean }) {
  const { abrir } = useObras();
  const conteudo = (
    <>
      <Foto pessoa={pessoa} tamanho={tamanho} />
      <span><strong>{nome(pessoa)}</strong>{sub && sub !== nome(pessoa) && <small>{sub}</small>}</span>
    </>
  );
  if (estatico) return <span className={css.nome}>{conteudo}</span>;
  return <button type="button" className={css.nome} onClick={() => abrir({ tipo: "perfil", pessoa })}>{conteudo}</button>;
}

export function useStatus(obra: Obra) {
  const { backlog } = useObras();
  const { marcas } = backlog.estado;
  return Object.hasOwn(marcas, obra.id) ? marcas[obra.id] : obra.status;
}

export function LinkDaObra({ obra, capa = false }: { obra: Obra; capa?: boolean }) {
  const { abrir, origem } = useObras();
  const status = useStatus(obra);
  const props = {
    className: capa ? css.capa : css.obraTitulo,
    style: { "--cor-da-midia": INFO_DAS_MIDIAS[obra.midia].cor } as CSSProperties,
    "aria-label": capa ? "Abrir " + obra.titulo : undefined,
  };
  const conteudo = capa ? <CapaVhs resultado={obra} /> : obra.titulo;
  return status
    ? <Link {...props} prefetch={false} href={ficha(obra.id, origem)} onClick={(evento) => esperarGravarAntesDeIr(evento)}>{conteudo}</Link>
    : <button {...props} type="button" onClick={() => abrir({ tipo: "obra", obra })}>{conteudo}</button>;
}

export function Incluir({ obra }: { obra: Obra }) {
  const { backlog, origem } = useObras();
  const status = useStatus(obra);
  return (
    <div className={css.incluir}>
      {status ? (
        <Link className={css.escolha} href={ficha(obra.id, origem)} prefetch={false} onClick={(evento) => esperarGravarAntesDeIr(evento)}>
          <Icone nome="certo" tamanho={16} />{status === "quero" ? "Na lista" : nomeDoStatus(status, obra.midia)}
        </Link>
      ) : (
        <button className={css.enviar} onClick={() => backlog.adicionar(obra)}>
          <Icone nome="mais" tamanho={16} />Adicionar
        </button>
      )}
      <EscolherStatus resultado={obra} status={status} aoEscolher={(o, de, para) => de ? backlog.trocar(o, de, para) : backlog.adicionar(o, para)} />
    </div>
  );
}

export function Linha({ obra, children, detalhe = false }: { obra: Obra; children?: ReactNode; detalhe?: boolean }) {
  const info = INFO_DAS_MIDIAS[obra.midia];
  return (
    <div className={css.linha} style={{ "--cor-da-midia": info.cor } as CSSProperties}>
      {detalhe ? <div className={css.capa}><CapaVhs resultado={obra} /></div> : <LinkDaObra obra={obra} capa />}
      <div className={css.miolo}>
        <span className="card-do-inicio-midia"><IconeDaMidia midia={obra.midia} tamanho={16} />{info.nome}</span>
        {detalhe ? <><strong>{obra.titulo}</strong><span>{[obra.autoria, obra.ano].filter(Boolean).join(" · ")}</span></> : <LinkDaObra obra={obra} />}
        {children}
      </div>
    </div>
  );
}
