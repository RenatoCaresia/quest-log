"use client";

import { useActionState, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Botao } from "@/components/Botao";
import { Icone } from "@/components/Icone";
import { IconeDaMidia } from "@/components/IconeDaMidia";
import { CapaVhs } from "../../(app)/busca/CapaVhs";
import { INFO_DAS_MIDIAS, MIDIAS } from "../../(app)/busca/midias";
import { comecarIndicacao, type EstadoDoPular } from "./acoes";
import { climas, combina, duracao, livres, sortear, tempos, type Obra, type Preferencias } from "./indicacoes";
import c from "./Balconista.module.css";
import locadora from "./Locadora.module.css";

type Props = { obras: Obra[]; convite?: boolean; sair: () => Promise<EstadoDoPular> };
const plurais = { filme: "Filmes", serie: "Séries", jogo: "Jogos", livro: "Livros" };
const cor = (obra: Obra) => ({ "--cor-da-midia": INFO_DAS_MIDIAS[obra.midia].cor } as CSSProperties);

export function Balconista({ obras, convite, sair }: Props) {
  const [filtros, filtrar] = useState(livres);
  const [vistas, guardar] = useState<Obra[]>([]);
  const [mostrar, revelar] = useState(false);
  const titulo = useRef<HTMLHeadingElement>(null);
  const selecao = obras.filter(o => combina(o, filtros));
  const obra = mostrar ? vistas.at(-1) : undefined;
  const [estado, enviar, ocupado] = useActionState<EstadoDoPular & { id?: string }, FormData>(async (_, dados) => {
    if (obra && dados.get("acao") === "comecar") {
      const resposta = await comecarIndicacao(obra.id);
      if (resposta.erro) return { erro: resposta.erro, id: obra.id };
    }
    return { ...await sair(), id: obra?.id };
  }, {});
  useLayoutEffect(() => {
    titulo.current?.focus({ preventScroll: true });
    document.documentElement.scrollTop = 0;
  }, [obra]);

  function mudar(parte: Partial<Preferencias>) {
    filtrar({ ...filtros, ...parte });
    guardar([]);
  }
  function escolher() {
    guardar(sortear(selecao, vistas));
    revelar(true);
  }
  const pular = <button className={locadora.texto} type="submit" disabled={ocupado}>
    {convite ? "Pular e ver convite" : "Pular"}
  </button>;
  const erro = estado.erro && estado.id === obra?.id && <p className={c.erro} role="alert">{estado.erro}</p>;
  if (obra) {
    const midia = INFO_DAS_MIDIAS[obra.midia];
    const motivo = [filtros.clima !== livres.clima && filtros.clima, filtros.tempo !== livres.tempo && filtros.tempo].filter(Boolean).join(" · ");
    return (
      <form action={enviar} className={c.resultado} style={cor(obra)}>
        <div key={obra.id} className={c.destaque}><CapaVhs resultado={obra} naHora /></div>
        <div className={c.ficha}>
          <p className={locadora.rotulo}>Indicação do balconista</p>
          <h1 tabIndex={-1} ref={titulo}>{obra.titulo}</h1>
          <div className={c.detalhes}>
            <span><IconeDaMidia midia={obra.midia} tamanho={18} />{midia.nome}</span>
            {[obra.ano, obra.generos || obra.autoria, duracao(obra, filtros.tempo)].map((d, i) => d && <span key={i}>{d}</span>)}
          </div>
          {obra.resumo && <p className={c.sinopse}>{obra.resumo}</p>}
          {motivo && <p className={c.motivo}><Icone nome="certo" tamanho={16} />{motivo}</p>}
          <div className={c.acoes}>
            <Botao type="submit" name="acao" value="comecar" disabled={ocupado}>{ocupado ? "Aguarde…" : "Começar"}</Botao>
            {selecao.length > 1 && <Botao variante="secundario" disabled={ocupado} onClick={escolher}>Outra fita</Botao>}
          </div>
          {erro}
          <div className={c.links}>
            <button className={locadora.texto} disabled={ocupado} type="button" onClick={() => revelar(false)}>
              <Icone nome="avancar" tamanho={16} />Ajustar preferências
            </button>
            {pular}
          </div>
        </div>
      </form>
    );
  }

  const capas = (selecao.length ? selecao : obras).slice(0, 5);
  const total = selecao.length;
  return (
    <form action={enviar} className={c.consulta}>
      <div className={c.mostruario}>
        <div className={locadora.capas} aria-hidden="true">
          {capas.map((item, i) => {
            const posicao = i - (capas.length - 1) / 2;
            return <span key={item.id} style={{ ...cor(item), "--i": posicao, "--d": Math.abs(posicao) } as CSSProperties}>
              <CapaVhs resultado={item} naHora />
            </span>;
          })}
        </div>
        <p className={locadora.rotulo}>O balconista</p>
        <h1 tabIndex={-1} ref={titulo}>O que combina<br /> com hoje?</h1>
      </div>
      <div className={c.perguntas}>
        <fieldset disabled={ocupado}>
          <legend>Qual mídia?</legend>
          <div className={c.midias}>
            <button type="button" aria-pressed={!filtros.midia} onClick={() => mudar({ midia: null })}>Tudo</button>
            {MIDIAS.map(m => <button key={m} type="button" aria-label={plurais[m]} title={plurais[m]}
              disabled={!obras.some(o => o.midia === m)} aria-pressed={filtros.midia === m}
              style={{ "--tom": INFO_DAS_MIDIAS[m].cor } as CSSProperties} onClick={() => mudar({ midia: m })}>
              <IconeDaMidia midia={m} tamanho={20} /><span>{plurais[m]}</span>
            </button>)}
          </div>
        </fieldset>
        <fieldset disabled={ocupado}>
          <legend>Quanto tempo você tem?</legend>
          <div className={c.tempos}>
            {tempos.map(tempo => <button key={tempo} type="button" aria-pressed={filtros.tempo === tempo} onClick={() => mudar({ tempo })}>{tempo}</button>)}
          </div>
          <p className={c.nota}>Um filme, um episódio ou uma sessão de leitura ou jogo.</p>
        </fieldset>
        <fieldset disabled={ocupado}>
          <legend>Qual é o clima?</legend>
          <div>
            {climas.map(clima => <button key={clima} type="button" aria-pressed={filtros.clima === clima} onClick={() => mudar({ clima })}>{clima}</button>)}
          </div>
        </fieldset>
        <div className={c.resposta}>
          <p role="status">{total === 1 ? "1 obra combina com você." : total ? total + " obras combinam com você." : "Nenhuma obra combina com esses filtros."}</p>
          {total ? <Botao disabled={ocupado} onClick={escolher}>Escolher pra mim</Botao>
            : <Botao disabled={ocupado} onClick={() => mudar(livres)}>Limpar filtros</Botao>}
        </div>
        {erro}
        <div className={c.pular}>{pular}</div>
      </div>
    </form>
  );
}
