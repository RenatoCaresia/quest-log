"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Botao } from "@/components/Botao";
import { Campo } from "@/components/Campo";
import { Abas } from "../Abas";
import { AvisoDeErro, AvisoNeutro } from "../avisos";
import { reenviarConfirmacao, type EstadoDoReenvio } from "../confirmacao";
import { entrar, type EstadoDoLogin } from "./acoes";

const estadoInicial: EstadoDoLogin = { email: "" };

type FormEntrarProps = { linkInvalido: boolean; proximo?: string };

export function FormEntrar({ linkInvalido, proximo }: FormEntrarProps) {
  const [estado, enviar, enviando] = useActionState(entrar, estadoInicial);
  const jaTentou = estado !== estadoInicial;

  return (
    <>
      <Abas atual="entrar" />
      <h1 className="m-0 text-[32px] leading-[1.1] font-bold tracking-[-1px]">Que bom te ver de novo</h1>

      {linkInvalido && !jaTentou && (
        <AvisoNeutro icone="info">
          <span>Esse link expirou ou já foi usado. Entre com seu e-mail e senha.</span>
        </AvisoNeutro>
      )}
      {estado.naoConfirmado && <AvisoNaoConfirmado email={estado.email} />}
      {estado.erro && <AvisoDeErro>{estado.erro}</AvisoDeErro>}

      {/* noValidate: as mensagens de erro são as nossas, ligadas ao campo, e não as do navegador. */}
      <form action={enviar} noValidate className="flex flex-col gap-5">
        {proximo && <input type="hidden" name="proximo" value={proximo} />}
        <Campo
          rotulo="E-mail"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="voce@email.com"
          defaultValue={estado.email}
          erro={estado.erroDoEmail}
        />
        <Campo
          rotulo="Senha"
          name="senha"
          type="password"
          autoComplete="current-password"
          erro={estado.erroDaSenha}
        />
        <Botao type="submit" disabled={enviando} className="mt-1">
          {enviando ? "Entrando…" : "Entrar"}
        </Botao>
      </form>

      <Link
        href="/esqueci-a-senha"
        className="self-center py-2.5 text-[15px] text-creme underline underline-offset-4"
      >
        Esqueci minha senha
      </Link>
    </>
  );
}

/** Fica fora do formulário de login porque tem o próprio formulário (o de reenviar). */
function AvisoNaoConfirmado({ email }: { email: string }) {
  const [reenvio, reenviar, reenviando] = useActionState<EstadoDoReenvio, FormData>(
    reenviarConfirmacao,
    {},
  );

  return (
    <AvisoNeutro icone="envelope">
      <span>
        Falta confirmar seu e-mail. Abra o link que enviamos para <strong>{email}</strong>.
      </span>
      <form action={reenviar}>
        <input type="hidden" name="email" value={email} />
        <button
          type="submit"
          disabled={reenviando}
          className="min-h-11 cursor-pointer border-0 bg-transparent p-0 text-left text-[15px] font-bold text-creme underline underline-offset-4"
        >
          {reenviando ? "Reenviando…" : "Reenviar e-mail de confirmação"}
        </button>
      </form>
      <span role="status" className="text-sm text-texto-2">
        {reenvio.mensagem ?? reenvio.erro}
      </span>
    </AvisoNeutro>
  );
}
