"use client";

import { useEffect, useId, useOptimistic, useState, useTransition } from "react";
import { DesenhoDoAvatar } from "@/components/DesenhoDoAvatar";
import { Icone } from "@/components/Icone";
import { AVATARES, type Avatar } from "@/domain/conta/avatar";
import { mostrarPrevia } from "@/lib/conta/previa-do-avatar";
import { escolherAvatar } from "./acoes";
import { ERRO_DO_AVATAR } from "./mensagens";

const NOMES: Record<Avatar, string> = {
  claquete: "Claquete",
  televisao: "Televisão",
  controle: "Controle",
  livro: "Livro",
  coracao: "Coração",
  estrela: "Estrela",
};

type Props = { avatar: Avatar | null; inicial: string; escolher?: typeof escolherAvatar };

/**
 * A escolha do avatar (QL-12): a inicial ou um dos desenhos do app. O toque já vale, sem botão de
 * salvar, e a barra muda junto. Se o servidor recusar, tudo volta, com o aviso.
 */
export function EscolherAvatar({ avatar, inicial, escolher = escolherAvatar }: Props) {
  const grupo = useId();
  const [marcado, marcar] = useOptimistic(avatar);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();

  // A prévia sai quando a resposta chega: daí em diante, vale o que o servidor mandou.
  useEffect(() => {
    if (!salvando) mostrarPrevia(null);
  }, [salvando]);
  useEffect(() => () => mostrarPrevia(null), []);

  function aoEscolher(novo: Avatar | null) {
    setErro(null);
    mostrarPrevia({ avatar: novo });
    iniciar(async () => {
      marcar(novo);
      const resposta = await escolher(novo).catch(() => ({ erro: ERRO_DO_AVATAR }));
      // Na mesma transição da volta da marca: o aviso e o desenho de antes aparecem juntos.
      iniciar(() => setErro(resposta.erro ?? null));
    });
  }

  return (
    <>
      <p className="m-0 text-corpo leading-[1.6] text-texto-2">Um desenho do app ou a sua inicial.</p>
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="sr-only">Avatar</legend>
        <div className="escolher-avatar">
          {[null, ...AVATARES].map((opcao) => (
            <label key={opcao ?? "inicial"} className="opcao-de-avatar" title={opcao ? NOMES[opcao] : "Usar a inicial"}>
              <input type="radio" name={grupo} checked={marcado === opcao} onChange={() => aoEscolher(opcao)} />
              <span aria-hidden="true" className="avatar-da-conta">
                {opcao ? <DesenhoDoAvatar avatar={opcao} tamanho={24} /> : inicial}
              </span>
              {marcado === opcao && (
                <span aria-hidden="true" className="marca-do-avatar">
                  <Icone nome="certo" tamanho={14} />
                </span>
              )}
              <span className="sr-only">{opcao ? NOMES[opcao] : "Usar a inicial"}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {erro && (
        <p role="alert" className="m-0 text-item text-filme">
          {erro}
        </p>
      )}
    </>
  );
}
