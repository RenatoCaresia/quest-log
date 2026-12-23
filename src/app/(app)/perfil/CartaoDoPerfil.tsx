"use client";

import { useEffect, useRef, useState } from "react";
import { Botao } from "@/components/Botao";
import { Icone } from "@/components/Icone";
import { precisaEscolher, type QuemVe } from "@/domain/conta/fotos";
import type { EscolhaDasFotos } from "@/lib/perfil/fotos";
import type { ItensDoPerfil } from "@/lib/perfil/itens";
import { escolherQuemVeAsFotos, salvarCartao } from "./acoes";
import { Cartao, type PropsDoCartao } from "./Cartao";
import estilos from "./Cartao.module.css";
import { EditarPerfil } from "./EditarPerfil";
import { CARTAO_SALVO, ERRO_DE_QUEM_VE, FOTOS_SALVAS } from "./mensagens";
import { QuemVeAsFotos } from "./QuemVeAsFotos";

type Props = PropsDoCartao & {
  /** Os itens que a pessoa ganhou. null se o servidor não respondeu. */
  itens: ItensDoPerfil | null;
  /** Quem vê as fotos do cartão. null se o servidor não respondeu. */
  fotos: EscolhaDasFotos | null;
  salvar?: typeof salvarCartao;
  escolher?: typeof escolherQuemVeAsFotos;
};

/** O cartão no Perfil, com a janela "Editar perfil", a pergunta de quem vê as fotos e o aviso depois de salvar, que fica 5 s. */
export function CartaoDoPerfil({ salvar = salvarCartao, escolher = escolherQuemVeAsFotos, itens, fotos, ...dados }: Props) {
  const [editando, editar] = useState<"cartao" | "biografia" | null>(null);
  const [aviso, setAviso] = useState<{ texto: string } | null>(null);
  const botao = useRef<HTMLButtonElement>(null);
  // A resposta vale na hora; quando o servidor manda a escolha de verdade, é ela que vale.
  const [resposta, responder] = useState<{ antes: EscolhaDasFotos; quem: QuemVe } | null>(null);
  const escolha = fotos && resposta?.antes === fotos ? { quem: resposta.quem } : fotos;
  const temFoto = !!(dados.cartao.imagemDoAvatar || dados.cartao.imagemDoFundo);

  async function escolherQuemVe(quem: QuemVe) {
    if (!fotos) return;
    responder({ antes: fotos, quem });
    // A pergunta some: o foco vai para o botão que fica.
    botao.current?.focus();
    const gravou = await escolher(quem).catch(() => false);
    if (!gravou) responder(null);
    setAviso({ texto: gravou ? FOTOS_SALVAS : ERRO_DE_QUEM_VE });
  }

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
        {escolha && precisaEscolher(escolha.quem, temFoto) && <QuemVeAsFotos aoEscolher={(quem) => void escolherQuemVe(quem)} />}
      </div>
      {editando && (
        <EditarPerfil
          {...dados}
          itens={itens}
          fotos={escolha}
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
          <div className="aviso-do-backlog" data-tipo={deuCerto(aviso.texto) ? "mudou" : undefined}>
            <Icone nome={deuCerto(aviso.texto) ? "certo" : "alerta"} tamanho={18} className="shrink-0" />
            <span className={estilos.aviso}>{aviso.texto}</span>
          </div>
        )}
      </div>
    </>
  );
}

const deuCerto = (texto: string) => texto === CARTAO_SALVO || texto === FOTOS_SALVAS;
