"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Botao } from "@/components/Botao";
import { Campo } from "@/components/Campo";
import { Icone } from "@/components/Icone";
import { AvisoDeErro } from "../avisos";
import { pedirLinkDeSenha, type EstadoDoPedido } from "./acoes";

const estadoInicial: EstadoDoPedido = { etapa: "formulario", email: "" };

export function FormEsqueciASenha() {
  const [estado, enviar, enviando] = useActionState(pedirLinkDeSenha, estadoInicial);

  if (estado.etapa === "enviado") {
    return (
      <div className="flex flex-col gap-6">
        <Icone nome="envelope" tamanho={40} />
        <h1 className="m-0 text-titulo-celular leading-[1.1] font-bold tracking-[-1px]">Confira seu e-mail</h1>
        <p className="m-0 text-base leading-[1.6]">
          Se existir uma conta com <strong>{estado.email}</strong>, enviamos um link para você criar
          uma senha nova.
        </p>
        <p className="m-0 text-item leading-normal text-texto-2">
          Não chegou em alguns minutos? Olhe a pasta de spam ou peça outro.
        </p>
        <form action={enviar} className="flex flex-col">
          <input type="hidden" name="email" value={estado.email} />
          <Botao type="submit" variante="secundario" disabled={enviando}>
            {enviando ? "Reenviando…" : "Reenviar link"}
          </Botao>
        </form>
        <VoltarParaEntrar />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="m-0 text-titulo-celular leading-[1.1] font-bold tracking-[-1px]">Esqueceu a senha?</h1>
      <p className="m-0 text-base leading-[1.6] text-texto-2">
        Digite o e-mail da sua conta. Enviamos um link para você criar uma senha nova.
      </p>
      {estado.erro && <AvisoDeErro>{estado.erro}</AvisoDeErro>}
      <form action={enviar} noValidate className="flex flex-col gap-6">
        <Campo
          rotulo="E-mail"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="voce@email.com"
          defaultValue={estado.email}
          erro={estado.erroDoEmail}
        />
        <Botao type="submit" disabled={enviando} className="mt-1">
          {enviando ? "Enviando…" : "Enviar link"}
        </Botao>
      </form>
      <VoltarParaEntrar />
    </div>
  );
}

function VoltarParaEntrar() {
  return (
    <Link href="/entrar" className="self-center py-3 text-item text-creme underline underline-offset-4">
      Voltar para entrar
    </Link>
  );
}
