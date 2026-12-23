"use client";

import { useEffect, useRef, useState } from "react";
import { Botao } from "@/components/Botao";
import { Icone } from "@/components/Icone";
import type { ItensDoPerfil } from "@/lib/perfil/itens";
import { salvarCartao } from "./acoes";
import { Cartao, type PropsDoCartao } from "./Cartao";
import estilos from "./Cartao.module.css";
import { EditarPerfil } from "./EditarPerfil";
import { CARTAO_SALVO } from "./mensagens";

/** O cartão no Perfil, com a janela "Editar perfil" e o aviso depois de salvar, que fica 5 s. */
export function CartaoDoPerfil({ salvar = salvarCartao, itens, ...dados }: PropsDoCartao & { /** Os itens que a pessoa ganhou. null se o servidor não respondeu. */ itens: ItensDoPerfil | null; salvar?: typeof salvarCartao }) {
  const [editando, editar] = useState<"cartao" | "biografia" | null>(null);
  const [aviso, setAviso] = useState<{ texto: string } | null>(null);
  const botao = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!aviso) return;
    const espera = setTimeout(() => setAviso(null), 5000);
    return () => {
      clearTimeout(espera);
      // Quem saiu da página já viu o aviso: ele não volta com ela.
      setAviso((deAgora) => (deAgora === aviso ? null : deAgora));
    };
  }, [aviso]);

  return (
    <>
      <div className="chegou">
        <Cartao
          {...dados}
          editar={
            <Botao ref={botao} variante="secundario" onClick={() => editar("cartao")}>
              Editar perfil
            </Botao>
          }
          convite={
            <button type="button" className={estilos.convite} onClick={() => editar("biografia")}>
              Escrever uma biografia curta
            </button>
          }
        />
      </div>
      {editando && (
        <EditarPerfil
          {...dados}
          itens={itens}
          comecarPelaBiografia={editando === "biografia"}
          salvar={salvar}
          aoTerminar={(texto) => setAviso({ texto })}
          aoFechar={() => {
            editar(null);
            // O convite da biografia some depois de escrita: o foco vai sempre para o botão, que fica.
            botao.current?.focus();
          }}
        />
      )}
      <div role="status" className="aviso-do-backlog-lugar">
        {aviso && (
          <div className="aviso-do-backlog" data-tipo={aviso.texto === CARTAO_SALVO ? "mudou" : undefined}>
            <Icone nome={aviso.texto === CARTAO_SALVO ? "certo" : "alerta"} tamanho={18} className="shrink-0" />
            <span className={estilos.aviso}>{aviso.texto}</span>
          </div>
        )}
      </div>
    </>
  );
}
