"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Icone } from "@/components/Icone";

type Props = { ano: number | null; anos: readonly number[]; aoEscolher: (ano: number | null) => void; className?: string };

const ROTULO = "Concluídos em";

const textoDoAno = (ano: number | null) => (ano === null ? "Qualquer ano" : String(ano));

/** Qualquer ano e os anos com conclusões (e o do endereço, se for outro), do mais novo ao mais antigo. */
function opcoesDeAno(ano: number | null, anos: readonly number[]): (number | null)[] {
  return [null, ...(ano === null || anos.includes(ano) ? anos : [...anos, ano].sort((a, b) => b - a))];
}

/**
 * "Concluídos em" no computador: um botão que abre a lista de anos, com o desenho do app (o
 * <select> do navegador destoava, 15/12/2026). Pelo teclado, como um <select>: as setas andam, Enter
 * escolhe, Esc fecha, e o foco volta ao botão.
 */
export function MenuDoAno({ ano, anos, aoEscolher, className = "" }: Props) {
  const [aberto, setAberto] = useState(false);
  const idDaLista = useId();
  const tudo = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const lista = useRef<HTMLUListElement>(null);
  const opcoes = opcoesDeAno(ano, anos);

  // Ao abrir, o foco vai para o ano escolhido.
  useEffect(() => {
    if (aberto) lista.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus();
  }, [aberto]);

  useEffect(() => {
    if (!aberto) return;
    function aoApertarFora(evento: PointerEvent) {
      if (!tudo.current?.contains(evento.target as Node)) setAberto(false);
    }
    document.addEventListener("pointerdown", aoApertarFora);
    return () => document.removeEventListener("pointerdown", aoApertarFora);
  }, [aberto]);

  function fechar() {
    setAberto(false);
    botao.current?.focus();
  }

  function escolher(opcao: number | null) {
    aoEscolher(opcao);
    fechar();
  }

  function naLista(evento: KeyboardEvent<HTMLUListElement>) {
    const itens = [...evento.currentTarget.querySelectorAll<HTMLElement>('[role="option"]')];
    const atual = itens.indexOf(document.activeElement as HTMLElement);
    const destinos: Record<string, number> = {
      ArrowDown: Math.min(atual + 1, itens.length - 1),
      ArrowUp: Math.max(atual - 1, 0),
      Home: 0,
      End: itens.length - 1,
    };
    if (evento.key in destinos) itens[destinos[evento.key]].focus();
    else if (evento.key === "Enter" || evento.key === " ") escolher(opcoes[atual]);
    else if (evento.key === "Escape") fechar();
    else {
      // O Tab sai da lista e segue o caminho dele.
      if (evento.key === "Tab") setAberto(false);
      return;
    }
    evento.preventDefault();
  }

  return (
    <div ref={tudo} className={`menu-do-ano ${className}`}>
      <button
        ref={botao}
        type="button"
        className="menu-do-ano-botao"
        aria-haspopup="listbox"
        aria-expanded={aberto}
        aria-controls={aberto ? idDaLista : undefined}
        data-escolhido={ano !== null || undefined}
        onClick={() => setAberto((antes) => !antes)}
        onKeyDown={(evento) => {
          if (evento.key !== "ArrowDown" && evento.key !== "ArrowUp") return;
          evento.preventDefault();
          setAberto(true);
        }}
      >
        {ROTULO} <strong>{textoDoAno(ano)}</strong>
        <Icone nome="abrir" tamanho={16} />
      </button>
      {aberto && (
        <ul ref={lista} id={idDaLista} role="listbox" aria-label={ROTULO} className="menu-do-ano-lista" onKeyDown={naLista}>
          {opcoes.map((opcao) => (
            <li
              key={opcao ?? "qualquer"}
              role="option"
              aria-selected={opcao === ano}
              tabIndex={-1}
              className="menu-do-ano-opcao"
              onClick={() => escolher(opcao)}
            >
              {textoDoAno(opcao)}
              <Icone nome="certo" tamanho={16} className={opcao === ano ? "" : "invisible"} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** "Concluídos em" na folha "Mostrar" do celular: um botão por ano, sem abrir outra lista. */
export function AnosDaFolha({ ano, anos, aoEscolher }: Props) {
  const idDoTitulo = useId();
  return (
    <div role="group" aria-labelledby={idDoTitulo} className="anos-da-folha">
      <span id={idDoTitulo} className="folha-mostrar-titulo">
        {ROTULO}
      </span>
      <div className="anos-da-folha-opcoes">
        {opcoesDeAno(ano, anos).map((opcao) => (
          <button key={opcao ?? "qualquer"} type="button" className="ano-da-folha" aria-pressed={opcao === ano} onClick={() => aoEscolher(opcao)}>
            {opcao === ano && <Icone nome="certo" tamanho={16} />}
            {textoDoAno(opcao)}
          </button>
        ))}
      </div>
    </div>
  );
}
