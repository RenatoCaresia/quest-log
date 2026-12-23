"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Botao } from "@/components/Botao";
import { Icone } from "@/components/Icone";
import { precisaEscolher, type QuemVe } from "@/domain/conta/fotos";
import { parteDoEndereco } from "@/domain/conta/itens";
import type { EscolhaDasFotos } from "@/lib/perfil/fotos";
import type { ItensDoPerfil } from "@/lib/perfil/itens";
import { marcarItens } from "@/lib/perfil/marcar-itens";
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
  marcar?: typeof marcarItens;
};

/** O cartão no Perfil, com a janela "Editar perfil", a pergunta de quem vê as fotos e o aviso depois de salvar, que fica 5 s. */
export function CartaoDoPerfil({ salvar = salvarCartao, escolher = escolherQuemVeAsFotos, marcar = marcarItens, itens, fotos, ...dados }: Props) {
  const [aberta, editar] = useState<"cartao" | "biografia" | null>(null);
  // O aviso de um item leva a "/perfil?editar=fundo": a janela abre naquela parte, até a pessoa fechar.
  const pedida = parteDoEndereco(useSearchParams()?.get("editar"));
  const editando = aberta ?? pedida;
  // Os novos que ela já viu nesta visita: ao abrir a janela de novo, eles não são mais novos.
  const [vistos, setVistos] = useState<readonly string[]>([]);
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

  function verItens(novos: string[]) {
    setVistos((deAgora) => [...deAgora, ...novos]);
    void marcar(novos, true).catch(() => {});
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
          // O endereço muda um instante depois de fechar: quem reabre antes disso recebe uma janela nova, e não a fechada.
          key={editando}
          {...dados}
          itens={itens && { ...itens, novos: itens.novos.filter((item) => !vistos.includes(item)) }}
          fotos={escolha}
          comecarPor={editando}
          aoVerItens={verItens}
          salvar={salvar}
          aoTerminar={(texto) => setAviso({ texto })}
          aoFechar={() => {
            editar(null);
            if (pedida) window.history.replaceState(null, "", window.location.pathname);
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
