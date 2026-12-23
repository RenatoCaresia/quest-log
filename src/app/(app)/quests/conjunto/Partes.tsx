import type { CSSProperties } from "react";
import { Icone } from "@/components/Icone";
import { IconeDaMidia } from "@/components/IconeDaMidia";
import { Retrato } from "@/components/Retrato";
import { fotoNaTela } from "@/lib/conta/foto-de-outro";
import { CapaVhs } from "../../busca/CapaVhs";
import { midias, nome, type Grupo, type Pessoa } from "./tipos";
import c from "./Conjunto.module.css";

export function Avatar({ pessoa, lado = 40 }: { pessoa: Pessoa; lado?: number }) {
  return <span className={c.avatar} style={{ "--retrato": lado + "px" } as CSSProperties}>
    <Retrato avatar={pessoa.avatar} imagem={fotoNaTela(pessoa.chave, "avatar", pessoa.imagemDoAvatar)} inicial={nome(pessoa).replace(/^@/, "").slice(0, 1).toUpperCase()} moldura="simples" />
  </span>;
}

export function cor(midia: Grupo["midia"]) {
  return { "--cor-da-quest": "var(--color-" + (midia === "todas" ? "creme" : midia) + ")" } as CSSProperties;
}

export function Objetivo({ q }: { q: Grupo }) {
  const titulo = q.obra?.titulo ?? q.meta + " " + (q.meta === 1 ? midias[q.midia].slice(0, -1) : midias[q.midia]).toLowerCase();
  return <div className={c.objetivo}>
    {q.obra ? <span className={c.capa}><CapaVhs resultado={q.obra} naHora /></span>
      : <span className={c.simbolo}>{q.midia === "todas" ? <Icone nome="grupo" tamanho={28} /> : <IconeDaMidia midia={q.midia} tamanho={29} />}</span>}
    <div><div className={c.rotulo}>{q.obra ? "Mesma obra" : "Cooperativa"}</div>
      <h3 className="text-subtitulo font-bold">{q.nome}</h3>
      <span className={c.menor}>{q.obra ? titulo : "Concluir " + titulo} · {q.dias === 1 ? "1 dia" : q.dias + " dias"}</span>
    </div>
  </div>;
}

export function Barra({ q }: { q: Grupo }) {
  return <div className={c.linha}>
    <div className="barra-da-quest"><div style={{ width: Math.min(100, q.feitos * 100 / Math.max(1, q.meta)) + "%" }} /></div>
    <span className="placar-da-quest">{q.feitos} de {q.meta}</span>
  </div>;
}

export function Quando({ q, fuso }: { q: Grupo; fuso: string }) {
  if (q.estado !== "ativa" || !q.prazo) return <span>{({ espera: "Aguardando início", vencida: "Prazo encerrado", encerrada: "Encerrada", concluida: "Concluída", ativa: "Em andamento" })[q.estado]}</span>;
  const final = new Date(Date.parse(q.prazo) - 1);
  return <span>Até {final.toLocaleDateString("pt-BR", { day: "numeric", month: "short", timeZone: fuso })}</span>;
}

export function Participantes({ q }: { q: Grupo }) {
  const nomes = q.equipe.map(nome).join(", ");
  return <span className={c.pilha} title={nomes}><span className="sr-only">{nomes}</span>
    {q.equipe.map((p) => <Avatar pessoa={p} key={p.chave} lado={32} />)}
  </span>;
}
