import { useLayoutEffect, useRef, useState } from "react";
import { Icone } from "@/components/Icone";
import { Avatar } from "./Partes";
import { nome, type Alterar, type Grupo } from "./tipos";
import c from "./Conjunto.module.css";

export function Conversa({ q, ocupado, alterar }: { q: Grupo; ocupado: boolean; alterar: Alterar }) {
  const [texto, digitar] = useState("");
  const [spoiler, marcar] = useState(false);
  const [visiveis, revelar] = useState<string[]>([]);
  const fim = useRef<HTMLDivElement>(null);
  const ultima = q.mensagens.at(-1)?.id;
  useLayoutEffect(() => { fim.current?.scrollIntoView({ block: "nearest" }); }, [ultima]);
  return <div className={c.conversa}>
    <div className={c.entre}><strong>{q.nome}</strong>
      <button className={c.link} disabled={ocupado} onClick={() => alterar({ acao: "silenciar", id: q.id, valor: !q.mudo })}>
        <Icone nome="sino" tamanho={16} />{q.mudo ? "Reativar" : "Silenciar"}</button>
    </div>
    <div className={c.falas} role="log">
      {!q.mensagens.length && <p className={c.menor}>Comece a conversa com seu grupo.</p>}
      {q.mensagens.map((m) => {
        const autor = q.equipe.find((p) => p.chave === m.autor);
        const ver = visiveis.includes(m.id);
        return <div className={c.fala} key={m.id}>{autor && <Avatar pessoa={autor} lado={34} />}
          <div><strong>{autor ? nome(autor) : "Participante"}</strong>
            {m.spoiler && <button className={c.link} onClick={() => revelar(ver ? visiveis.filter((id) => id !== m.id) : [...visiveis,m.id])}>
              {ver ? "Ocultar spoiler" : "Mostrar spoiler"}</button>}
            {(!m.spoiler || ver) && <p>{m.texto}</p>}
          </div></div>;
      })}<div ref={fim} />
    </div>
    {q.estado !== "encerrada" && <form onSubmit={async (e) => {
      e.preventDefault();
      if (texto.trim() && !ocupado && await alterar({ acao: "falar", id: q.id, texto, spoiler })) { digitar(""); marcar(false); }
    }}>
      <div className={c.linha}><input aria-label="Mensagem" placeholder="Escreva para o grupo" required maxLength={500} value={texto}
        disabled={ocupado} onChange={(e) => digitar(e.target.value)} />
        <button className="botao botao-principal" aria-label="Enviar mensagem" disabled={!texto.trim() || ocupado}><Icone nome="enviar" tamanho={18} /></button></div>
      <label className={c.check}><input type="checkbox" checked={spoiler} onChange={(e) => marcar(e.target.checked)} />Contém spoiler</label>
    </form>}
  </div>;
}
