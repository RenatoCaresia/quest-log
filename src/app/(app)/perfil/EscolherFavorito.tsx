"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { opcoesDeFavorito } from "@/domain/perfil/favoritos";
import type { ObraDoPerfil } from "@/lib/perfil/favoritos";
import { INFO_DAS_MIDIAS } from "../busca/midias";
import { Janela } from "../quests/Janela";
import { CapaDoFavorito } from "./CapaDoFavorito";
import estilos from "./Favoritos.module.css";
import { SEM_OBRAS_PARA_FAVORITO } from "./mensagens";

/**
 * A janela de escolher um favorito: primeiro as obras com o coração, depois as outras concluídas, sem as que
 * já estão entre os seis, com a procura entre as obras da pessoa. Tocar numa capa escolhe e fecha.
 */
export function EscolherFavorito({
  obras,
  escolhidas,
  aoEscolher,
  aoFechar,
}: {
  obras: ObraDoPerfil[];
  escolhidas: string[];
  aoEscolher: (id: string) => void;
  aoFechar: () => void;
}) {
  const janela = useRef<HTMLDialogElement>(null);
  const [termo, setTermo] = useState("");
  const { comCoracao, concluidas } = opcoesDeFavorito(obras, escolhidas, termo);
  const todas = opcoesDeFavorito(obras, escolhidas, "");
  const nenhumaParaEscolher = todas.comCoracao.length + todas.concluidas.length === 0;
  const grupos = [
    ["Com o coração", comCoracao],
    ["Outras que você concluiu", concluidas],
  ] as const;

  return (
    <Janela ref={janela} titulo="Escolher um favorito" className={estilos.janela} aoFechar={aoFechar}>
      {nenhumaParaEscolher ? (
        <p className="m-0 text-corpo leading-[1.6]">{SEM_OBRAS_PARA_FAVORITO}</p>
      ) : (
        <>
          <label className="campo">
            <span className="sr-only">Procurar entre as suas obras</span>
            <input
              className="campo-input"
              type="search"
              placeholder="Procurar entre as suas obras"
              value={termo}
              onChange={(evento) => setTermo(evento.target.value)}
            />
          </label>
          <div className={estilos.opcoes}>
            {grupos.map(
              ([nome, lista]) =>
                lista.length > 0 && (
                  <section key={nome} aria-label={nome}>
                    <h3>{nome}</h3>
                    <ul>
                      {lista.map((obra) => (
                        <li key={obra.id}>
                          <button
                            type="button"
                            // O nome diz a mídia, que não aparece. Um trecho escondido dentro do botão fazia o
                            // Chromium ler "Duna , Livro".
                            aria-label={`${obra.titulo}, ${INFO_DAS_MIDIAS[obra.midia].nome}`}
                            onClick={() => {
                              aoEscolher(obra.id);
                              janela.current?.close();
                            }}
                          >
                            <CapaDoFavorito obra={obra} />
                            <span className={estilos.tituloDaOpcao}>{obra.titulo}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                ),
            )}
            {comCoracao.length + concluidas.length === 0 && (
              <p className="m-0 text-item text-texto-2" role="status">
                Nenhuma obra sua com “{termo.trim()}”.
              </p>
            )}
          </div>
        </>
      )}
      <div className="flex flex-wrap gap-3">
        {nenhumaParaEscolher && (
          <Link href="/busca" className="botao botao-principal" onClick={() => janela.current?.close()}>
            Buscar uma obra
          </Link>
        )}
        <button type="button" className="botao botao-secundario" onClick={() => janela.current?.close()}>
          Cancelar
        </button>
      </div>
    </Janela>
  );
}
