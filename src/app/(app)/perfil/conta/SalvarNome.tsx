"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Botao } from "@/components/Botao";
import { Campo } from "@/components/Campo";
import { salvarNome, type RespostaDoNome } from "./acoes";
import { ERRO_DO_NOME } from "./mensagens";

/** O nome, que é opcional (QL-12). Vazio, o app volta a usar a inicial do e-mail. */
export function SalvarNome({ nome, salvar = salvarNome }: { nome: string | null; salvar?: typeof salvarNome }) {
  const [texto, setTexto] = useState(nome ?? "");
  const [resposta, setResposta] = useState<RespostaDoNome | null>(null);
  const [salvando, iniciar] = useTransition();

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (salvando) return;
    setResposta(null);
    iniciar(async () => {
      const resultado: RespostaDoNome = await salvar(texto).catch(() => ({ erroDoNome: ERRO_DO_NOME }));
      setResposta(resultado);
      if (resultado.erroDoNome === undefined) setTexto(resultado.nome ?? "");
    });
  }

  return (
    <form noValidate onSubmit={enviar} className="flex flex-1 flex-col gap-4">
      <Campo
        rotulo="Seu nome"
        autoComplete="given-name"
        value={texto}
        onChange={(evento) => {
          setTexto(evento.target.value);
          setResposta(null);
        }}
        dica="Opcional. Só você vê."
        erro={resposta?.erroDoNome}
      />
      <div className="mt-auto flex flex-wrap items-center gap-3">
        <Botao type="submit" variante="secundario" disabled={salvando}>
          {salvando ? "Salvando…" : "Salvar nome"}
        </Botao>
        <p role="status" className="m-0 text-item font-bold">
          {resposta && resposta.erroDoNome === undefined && (resposta.nome ? "Nome salvo." : "Pronto: você está sem nome.")}
        </p>
      </div>
    </form>
  );
}
