"use client";

import type { FormEvent, ReactNode } from "react";
import { Botao } from "@/components/Botao";

type Props = {
  /** O texto do botão principal, e o dele enquanto o servidor responde. */
  acao: string;
  fazendo: string;
  ocupado: boolean;
  podeEnviar?: boolean;
  erro?: string;
  aoEnviar: () => void;
  aoCancelar: () => void;
  children: ReactNode;
};

/** O formulário das janelas da conta: os campos, o botão da ação, "Cancelar" e o aviso de falha. */
export function Formulario({ acao, fazendo, ocupado, podeEnviar = true, erro, aoEnviar, aoCancelar, children }: Props) {
  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!ocupado && podeEnviar) aoEnviar();
  }
  return (
    <form noValidate onSubmit={enviar} className="flex flex-col gap-6">
      {children}
      <div className="flex flex-wrap items-start gap-3">
        <Botao type="submit" disabled={ocupado || !podeEnviar} data-desligado={!podeEnviar || undefined}>
          {ocupado ? fazendo : acao}
        </Botao>
        <Botao variante="secundario" disabled={ocupado} onClick={aoCancelar}>
          Cancelar
        </Botao>
      </div>
      {erro && (
        <p role="alert" className="m-0 text-item text-filme">
          {erro}
        </p>
      )}
    </form>
  );
}
