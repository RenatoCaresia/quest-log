"use client";

import { useRef, useState } from "react";
import { EstrelaDaConquista } from "@/components/EstrelaDaConquista";
import { IconeDaMidia } from "@/components/IconeDaMidia";
import { NOME_DA_RARIDADE, type ConquistaNaTela } from "@/lib/conquistas/tela";
import { INFO_DAS_MIDIAS } from "../busca/midias";
import { Janela } from "../quests/Janela";

/**
 * Uma conquista descoberta, no Perfil e na coleção (QL-06): a estrela, o nome, a raridade escrita, a
 * data e o XP. O cartão inteiro abre o detalhe, por cima da tela: fechar deixa a pessoa no mesmo
 * ponto da lista, com o foco no cartão.
 */
export function CartaoDaConquista({ conquista, rotulo }: { conquista: ConquistaNaTela; /** "Mais recente", no Perfil. */ rotulo?: string }) {
  const [aberta, setAberta] = useState(false);
  const { nome, raridade, xp, data } = conquista;
  return (
    <>
      <button type="button" className="cartao-da-conquista" aria-haspopup="dialog" onClick={() => setAberta(true)}>
        <EstrelaDaConquista raridade={raridade} tamanho={40} />
        <span className="cartao-da-conquista-textos">
          {/* Os espaços separam as partes para o leitor de tela. */}
          {rotulo && (
            <>
              <span className="text-detalhe text-texto-2">{rotulo}</span>{" "}
            </>
          )}
          <span className="text-corpo font-bold">{nome}</span>{" "}
          <span className="text-detalhe text-texto-2">
            {NOME_DA_RARIDADE[raridade].uma} · {data}
          </span>
        </span>{" "}
        <strong className="text-item whitespace-nowrap">{xp}</strong>
      </button>
      {aberta && <DetalheDaConquista conquista={conquista} aoFechar={() => setAberta(false)} />}
    </>
  );
}

/** O detalhe de uma descoberta: a frase, a data, o XP e as obras que a explicam. Sem animação e sem som. */
function DetalheDaConquista({ conquista, aoFechar }: { conquista: ConquistaNaTela; aoFechar: () => void }) {
  const janela = useRef<HTMLDialogElement>(null);
  const { nome, frase, raridade, xp, data, obras } = conquista;
  return (
    <Janela ref={janela} titulo={nome} topo={<EstrelaDaConquista raridade={raridade} tamanho={64} />} aoFechar={aoFechar}>
      <p className="m-0 text-item font-bold">
        {NOME_DA_RARIDADE[raridade].uma} · {xp}
      </p>
      <p className="m-0 text-corpo leading-[1.6]">{frase}</p>
      <div className="flex flex-col gap-2">
        <h3 className="m-0 text-detalhe font-bold text-texto-2">{obras.length === 1 ? "A obra que você concluiu" : "As obras que você concluiu"}</h3>
        <ul className="obras-da-conquista">
          {obras.map(({ midia, titulo }, i) => (
            <li key={i}>
              <span className="obras-da-conquista-icone" style={{ color: INFO_DAS_MIDIAS[midia].cor }}>
                <IconeDaMidia midia={midia} tamanho={20} />
              </span>
              <span className="[overflow-wrap:anywhere]">{titulo}</span>{" "}
              <span className="text-detalhe text-texto-2">{INFO_DAS_MIDIAS[midia].nome}</span>
            </li>
          ))}
        </ul>
      </div>
      <p className="m-0 text-detalhe text-texto-2">Descoberta em {data}</p>
      <button type="button" className="botao botao-secundario self-start" onClick={() => janela.current?.close()}>
        Fechar
      </button>
    </Janela>
  );
}
