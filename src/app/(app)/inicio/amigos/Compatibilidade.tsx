"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Bloco, Esqueleto } from "@/components/Esqueleto";
import { Icone } from "@/components/Icone";
import { IconeDaMidia } from "@/components/IconeDaMidia";
import { textoDaNota } from "@/domain/backlog/nota";
import { MINIMO_EM_COMUM, type Comparacao } from "@/domain/social/compatibilidade";
import type { Midia } from "@/lib/busca/resultado";
import type { Compatibilidade as Resposta, TituloEmComum } from "@/lib/social/compatibilidade";
import { Estrelas } from "../../backlog/Estrelas";
import { INFO_DAS_MIDIAS, MIDIAS } from "../../busca/midias";
import { compararCom } from "./acoes";
import { LinkDaObra, useObras } from "./Obras";
import { nome, type Pessoa } from "./tipos";
import css from "./Social.module.css";
import estilos from "./Compatibilidade.module.css";

const POR_VEZ = 20;

/** undefined enquanto a resposta não chega; null se ela não veio. */
function useComparacao(chave: string) {
  const [resposta, receber] = useState<{ tentativa: number; valor: Resposta | null }>();
  const [tentativa, repetir] = useState(0);
  useEffect(() => {
    let ativa = true;
    compararCom(chave).catch(() => null).then((valor) => {
      if (ativa) receber({ tentativa, valor });
    });
    return () => { ativa = false; };
  }, [chave, tentativa]);
  return { dados: resposta?.tentativa === tentativa ? resposta.valor : undefined, tentar: () => repetir((n) => n + 1) };
}

/** Quanto o meu gosto combina com o de um amigo (QL-14): a geral, cada mídia e as duas notas lado a lado. */
export function Compatibilidade({ pessoa }: { pessoa: Pessoa }) {
  const { abrir } = useObras();
  const { dados, tentar } = useComparacao(pessoa.chave);
  if (dados === undefined) return <Espera />;
  if (!dados) {
    return (
      <div className={estilos.recado}>
        <p role="alert">Não deu para comparar agora.</p>
        <button type="button" className="botao botao-secundario" onClick={tentar}>Tentar de novo</button>
      </div>
    );
  }
  if (dados.situacao === "comparacao") return <Resultado dados={dados} pessoa={pessoa} />;
  return (
    <div className={estilos.recado}>
      {dados.situacao === "eu" ? <>
        <p role="status">Para comparar, você precisa mostrar as obras e as notas aos seus amigos.</p>
        <button type="button" className="botao botao-secundario" onClick={() => abrir({ tipo: "privacidade" })}>Abrir Privacidade</button>
      </> : <p role="status">Não dá para comparar com {nome(pessoa)} agora</p>}
    </div>
  );
}

function Resultado({ dados, pessoa }: { dados: Extract<Resposta, { situacao: "comparacao" }>; pessoa: Pessoa }) {
  const [midia, escolher] = useState<Midia | null>(null);
  const titulos = midia ? dados.titulos.filter((titulo) => titulo.midia === midia) : dados.titulos;
  return (
    <div className={`chegou ${estilos.tela}`}>
      <Geral geral={dados.geral} />
      <ul className={estilos.midias} aria-label="Em cada mídia">
        {MIDIAS.map((m) => (
          <li key={m}>
            <LinhaDaMidia midia={m} comparacao={dados.porMidia[m]} escolhida={m === midia} aoEscolher={() => escolher(m === midia ? null : m)} />
          </li>
        ))}
      </ul>
      {dados.titulos.length > 0 && (
        <section className={estilos.lista}>
          <div className={estilos.cabecalho}>
            <h3 className={css.etiqueta} aria-live="polite">{midia ? INFO_DAS_MIDIAS[midia].plural : "Títulos"} em comum · {titulos.length}</h3>
            {midia && <button type="button" className={css.texto} onClick={() => escolher(null)}>Ver todos</button>}
          </div>
          {/* A chave faz cada escolha recomeçar nos 20 primeiros. */}
          <Titulos key={midia ?? "todos"} titulos={titulos} pessoa={pessoa} />
        </section>
      )}
    </div>
  );
}

function Geral({ geral: { emComum, parecidas, resultado } }: { geral: Comparacao }) {
  return (
    <div className={estilos.geral} role="status">
      {resultado.tipo === "combinam" && <p className={estilos.combinam}>Vocês combinam <strong>{resultado.porcentagem}%</strong></p>}
      {resultado.tipo === "opostos" && <p className={estilos.frase}>Gostos opostos</p>}
      {resultado.tipo === "mesma-nota" && <>
        <p className={estilos.frase}>Ainda sem porcentagem</p>
        <p>Um de vocês deu a mesma nota a todos os títulos.</p>
      </>}
      {resultado.tipo === "faltam" && <p className={estilos.frase}>{emComum === 0 ? "Nenhum título em comum ainda" : textoDoQueFalta(resultado.quantos)}</p>}
      {emComum === 0
        ? <p>Contam as obras que vocês dois concluíram e avaliaram.</p>
        : <>
          {resultado.tipo !== "faltam" && <p>{emComum} títulos em comum</p>}
          <p>Notas parecidas em {parecidas} de {emComum}</p>
        </>}
    </div>
  );
}

function textoDoQueFalta(quantos: number) {
  return quantos === 1 ? "Falta 1 título em comum para calcular" : `Faltam ${quantos} títulos em comum para calcular`;
}

function LinhaDaMidia({ midia, comparacao: { emComum, resultado }, escolhida, aoEscolher }: {
  midia: Midia;
  comparacao: Comparacao;
  escolhida: boolean;
  aoEscolher: () => void;
}) {
  const info = INFO_DAS_MIDIAS[midia];
  const valor = resultado.tipo === "combinam" ? `${resultado.porcentagem}%`
    : { opostos: "Gostos opostos", "mesma-nota": "Sem porcentagem", faltam: null }[resultado.tipo];
  const conteudo = (
    <>
      <IconeDaMidia midia={midia} tamanho={20} />
      <span className={estilos.nomeDaMidia}>{info.plural}</span>{" "}
      <span className={css.detalhe}>
        {emComum === 0 ? "Nenhum em comum ainda" : resultado.tipo === "faltam" ? `${emComum} de ${MINIMO_EM_COMUM} para calcular` : `${emComum} em comum`}
      </span>{" "}
      {valor && <strong>{valor}</strong>}
    </>
  );
  const props = { className: estilos.midia, style: { "--cor-da-midia": info.cor } as CSSProperties };
  // Sem título em comum, não há lista para mostrar.
  return emComum === 0
    ? <div {...props}>{conteudo}</div>
    : <button {...props} type="button" aria-pressed={escolhida} onClick={aoEscolher}>{conteudo}</button>;
}

function Titulos({ titulos, pessoa }: { titulos: TituloEmComum[]; pessoa: Pessoa }) {
  const [quantos, mostrar] = useState(POR_VEZ);
  const lista = useRef<HTMLUListElement>(null);
  // O "Ver mais" pode sumir: o foco vai para o primeiro título que chegou.
  useEffect(() => {
    if (quantos > POR_VEZ) lista.current?.children[quantos - POR_VEZ]?.querySelector("a")?.focus();
  }, [quantos]);
  return (
    <>
      <ul ref={lista} className={estilos.titulos}>
        {titulos.slice(0, quantos).map((titulo) => {
          const info = INFO_DAS_MIDIAS[titulo.midia];
          return (
            <li key={titulo.id} style={{ "--cor-da-midia": info.cor } as CSSProperties}>
              <LinkDaObra obra={titulo} capa />
              <div className={css.miolo}>
                <span className="card-do-inicio-midia"><IconeDaMidia midia={titulo.midia} tamanho={16} />{info.nome}</span>
                <LinkDaObra obra={titulo} />
                <dl className={estilos.notas}>
                  <Nota de="Você" nota={titulo.minha} />
                  <Nota de={nome(pessoa)} nota={titulo.dele} />
                </dl>
              </div>
            </li>
          );
        })}
      </ul>
      {titulos.length > quantos && (
        <button type="button" className={css.linhaLink} onClick={() => mostrar(quantos + POR_VEZ)}>Ver mais <Icone nome="avancar" tamanho={16} className="rotate-90" /></button>
      )}
    </>
  );
}

function Nota({ de, nota }: { de: string; nota: number }) {
  return (
    <div>
      <dt>{de}</dt>
      <dd>
        <Estrelas nota={nota} tamanho={16} />
        <span aria-hidden="true">{(nota / 2).toLocaleString("pt-BR")}</span>
        <span className="sr-only">{textoDaNota(nota)}</span>
      </dd>
    </div>
  );
}

/** Nas medidas do que vai chegar, para nada pular de lugar. */
function Espera() {
  return (
    <Esqueleto className={estilos.tela}>
      <div className={estilos.geral}><Bloco largura="60%" altura={56} /><Bloco largura="45%" altura={40} /></div>
      <Bloco altura={208} />
      <Bloco altura={92} />
      <Bloco altura={92} />
    </Esqueleto>
  );
}
