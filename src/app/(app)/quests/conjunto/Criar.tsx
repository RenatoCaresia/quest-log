import { useEffect, useMemo, useState } from "react";
import { Icone } from "@/components/Icone";
import { IconeDaMidia } from "@/components/IconeDaMidia";
import { Calendario, type Navegacao } from "../Calendario";
import { CapaVhs } from "../../busca/CapaVhs";
import { Avatar, cor } from "./Partes";
import { midias, nome, type Alterar, type Buscar, type Grupo, type Obra, type Painel } from "./tipos";
import c from "./Conjunto.module.css";

type Props = { dados: Painel; alterar: Alterar; buscar: Buscar; obra?: Obra; ocupado: boolean };

export function Criar({ dados, alterar, buscar, obra: inicial, ocupado }: Props) {
  const [mesma, modo] = useState(!!inicial);
  const [midia, escolher] = useState<Grupo["midia"]>("filme");
  const [obra, selecionar] = useState(inicial);
  const [texto, digitar] = useState("");
  const [lista, listar] = useState<{ termo: string; itens: Obra[] | null }>();
  const [titulo, chamar] = useState("");
  const [meta, quantidade] = useState("5");
  const [dias, prazo] = useState("30");
  const [nav, navegar] = useState<Navegacao | null>(null);
  const [amigos, convidar] = useState<string[]>([]);
  const relogio = useMemo(() => ({ agora: new Date(dados.agora), fuso: dados.fuso }), [dados.agora, dados.fuso]);
  const sugerido = mesma ? obra?.titulo ?? "Jornada em conjunto" : "Maratona de " + midias[midia].toLowerCase();
  const termo = texto.trim();
  useEffect(() => {
    if (!mesma || obra) return;
    let atual = true;
    const id = setTimeout(() => {
      buscar(termo).then((itens) => { if (atual) listar({ termo, itens }); })
        .catch(() => { if (atual) listar({ termo, itens: null }); });
    }, termo ? 240 : 0);
    return () => { atual = false; clearTimeout(id); };
  }, [buscar, mesma, obra, termo]);
  const pronto = amigos.length > 0 && (!mesma || !!obra);
  return <form className={c.painel} onSubmit={(e) => {
    e.preventDefault();
    if (!pronto || ocupado) return;
    void alterar({ acao: "criar", nome: titulo.trim() || sugerido.slice(0,60), dias: Number(dias), amigos,
      midia: mesma && obra ? obra.midia : midia, obra: mesma ? obra?.id : undefined, meta: mesma ? 1 : Number(meta) });
  }}>
    <div className={c.opcoes}>
      <button type="button" aria-pressed={!mesma} onClick={() => modo(false)}><Icone nome="grupo" tamanho={19} /> Cooperativa</button>
      <button type="button" aria-pressed={mesma} onClick={() => modo(true)}><Icone nome="backlog" tamanho={19} /> Mesma obra</button>
    </div>
    <p className={c.menor}>{mesma ? "Todos precisam concluir a mesma obra pela primeira vez." : "Cada conclusão do grupo ajuda a atingir a meta."}</p>
    {mesma ? obra ? <button type="button" className={c.pessoa} onClick={() => selecionar(undefined)}>
      <span className={c.mini}><CapaVhs resultado={obra} /></span><strong>{obra.titulo}</strong><span>Trocar</span>
    </button> : <div className={c.coluna}>
      <input type="search" aria-label="Buscar no backlog" placeholder="Buscar no meu backlog" value={texto} onChange={(e) => digitar(e.target.value)} />
      <div className={c.seletor}>
        {lista?.termo !== termo ? "Buscando…" : !lista.itens ? "Não foi possível buscar." : lista.itens.length === 0 ? "Nenhuma obra disponível no seu backlog." :
          lista.itens.map((o) => <button className={c.pessoa} type="button" key={o.id} onClick={() => selecionar(o)}>
            <span className={c.mini}><CapaVhs resultado={o} /></span><strong>{o.titulo}</strong><Icone nome="mais" tamanho={16} />
          </button>)}
      </div>
    </div> : <div className={c.coluna}>
      <div className={c.chips}>{(Object.keys(midias) as Grupo["midia"][]).map((m) =>
        <button type="button" key={m} style={cor(m)} aria-pressed={midia === m} onClick={() => escolher(m)}>
          {m !== "todas" && <IconeDaMidia midia={m} tamanho={17} />}{m === "todas" ? "Qualquer mídia" : midias[m]}
        </button>)}</div>
      <label>Quantidade<input required type="number" inputMode="numeric" min={1} max={99} value={meta} onChange={(e) => quantidade(e.target.value)} /></label>
    </div>}
    <label>Nome da quest<input placeholder={sugerido} maxLength={60} value={titulo} onChange={(e) => chamar(e.target.value)} /></label>
    <section><div className={c.entre}><strong>Convidar amigos</strong><span className={c.menor}>{amigos.length} de 5</span></div>
      <div className={c.seletor}>{dados.amigos.map((p) => {
        const ativo = amigos.includes(p.chave);
        return <button type="button" key={p.chave} aria-label={"Convidar " + nome(p) + (p.nome ? ", @" + p.usuario : "")} className={c.pessoa} aria-pressed={ativo} disabled={!ativo && amigos.length === 5}
          onClick={() => convidar(ativo ? amigos.filter((k) => k !== p.chave) : [...amigos,p.chave])}>
          <Avatar pessoa={p} /><strong>{nome(p)}</strong><Icone nome={ativo ? "certo" : "mais"} tamanho={18} />
        </button>;
      })}</div>
    </section>
    <label>Prazo em dias<input required type="number" inputMode="numeric" min={1} max={90} value={dias} onChange={(e) => { prazo(e.target.value); navegar(null); }} /></label>
    <details><summary>Ver no calendário se começar hoje</summary>
      <Calendario relogio={relogio} prazo={Number(dias) >= 1 && Number(dias) <= 90 ? Number(dias) : null}
        navegacao={nav} navegar={navegar} escolher={(v) => prazo(String(v))} />
    </details>
    <p className={c.menor}>O prazo começa quando você iniciar com pelo menos um amigo confirmado. Itens privados ficam de fora.</p>
    <button className="botao botao-principal" disabled={!pronto || ocupado}>Enviar convites</button>
  </form>;
}
