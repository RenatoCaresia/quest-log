"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Botao } from "@/components/Botao";
import { Campo } from "@/components/Campo";
import { Icone } from "@/components/Icone";
import { TAMANHO_MINIMO_DA_SENHA } from "@/domain/conta/senha";
import { AvisoDeErro } from "../avisos";
import { salvarSenhaNova, type EstadoDaSenhaNova } from "./acoes";

export function FormSenhaNova() {
  const [estado, enviar, enviando] = useActionState<EstadoDaSenhaNova, FormData>(salvarSenhaNova, {});

  return (
    <div className="flex flex-col gap-6">
      <Icone nome="cadeado" tamanho={40} />
      <h1 className="m-0 text-titulo-celular leading-[1.1] font-bold tracking-[-1px]">Crie uma senha nova</h1>
      <p className="m-0 text-base leading-[1.6] text-texto-2">
        Depois de salvar, você já entra no app. A senha antiga deixa de funcionar.
      </p>
      {estado.erro && (
        <AvisoDeErro>
          Não deu para salvar a senha. Se o link venceu,{" "}
          <Link href="/esqueci-a-senha" className="font-bold text-creme underline underline-offset-4">
            peça outro
          </Link>
          .
        </AvisoDeErro>
      )}
      <form action={enviar} noValidate className="flex flex-col gap-6">
        <Campo
          rotulo="Senha nova"
          name="senha"
          type="password"
          autoComplete="new-password"
          dica={`No mínimo ${TAMANHO_MINIMO_DA_SENHA} caracteres.`}
          erro={estado.erroDaSenha}
        />
        <Botao type="submit" disabled={enviando} className="mt-1">
          {enviando ? "Salvando…" : "Salvar e entrar"}
        </Botao>
      </form>
    </div>
  );
}
