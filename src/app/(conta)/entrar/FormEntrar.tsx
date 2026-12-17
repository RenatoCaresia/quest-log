"use client";

import Link from "next/link";
import { useActionState, type ReactNode } from "react";
import { Botao } from "@/components/Botao";
import { Campo } from "@/components/Campo";
import { Abas } from "../Abas";
import { AvisoDeErro, AvisoNeutro } from "../avisos";
import { reenviarConfirmacao, type EstadoDoReenvio } from "../confirmacao";
import { entrar, type EstadoDoLogin } from "./acoes";

const estadoInicial: EstadoDoLogin = { email: "" };

type FormEntrarProps = {
  /** O aviso de link vencido, que chega depois, porque depende do endereço. */
  avisoDoLink: ReactNode;
};

export function FormEntrar({ avisoDoLink }: FormEntrarProps) {
  const [estado, enviar, enviando] = useActionState(entrar, estadoInicial);
  const jaTentou = estado !== estadoInicial;

  // A página que a pessoa tentou abrir antes de entrar (?proximo=, vindo do proxy) é lida
  // do endereço na hora de enviar. Assim ela não se perde se o envio for muito rápido.
  function enviarLembrandoAPagina(dados: FormData) {
    const proximo = new URLSearchParams(window.location.search).get("proximo");
    if (proximo) dados.set("proximo", proximo);
    enviar(dados);
  }

  return (
    <>
      <Abas atual="entrar" />
      <h1 className="titulo-da-conta">Que bom te ver de novo</h1>

      {!jaTentou && avisoDoLink}
      {estado.naoConfirmado && <AvisoNaoConfirmado email={estado.email} />}
      {estado.erro && <AvisoDeErro>{estado.erro}</AvisoDeErro>}

      {/* noValidate: as mensagens de erro são as nossas, ligadas ao campo, e não as do navegador. */}
      <form action={enviarLembrandoAPagina} noValidate className="flex flex-col gap-6">
        <Campo
          rotulo="E-mail"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="voce@email.com"
          defaultValue={estado.email}
          erro={estado.erroDoEmail}
        />
        {/* O link ocupa o lugar da dica da senha em Criar conta: os dois cartões têm a mesma altura. A
            área de toque passa dos 44 px sem empurrar o botão. */}
        <div className="flex flex-col">
          <Campo
            rotulo="Senha"
            name="senha"
            type="password"
            autoComplete="current-password"
            erro={estado.erroDaSenha}
          />
          <Link
            href="/esqueci-a-senha"
            className="-mb-4 self-start pt-2 pb-4 text-item leading-[1.5] text-creme underline underline-offset-4"
          >
            Esqueci minha senha
          </Link>
        </div>
        <Botao type="submit" disabled={enviando} className="mt-1">
          {enviando ? "Entrando…" : "Entrar"}
        </Botao>
      </form>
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
          className="min-h-11 cursor-pointer border-0 bg-transparent p-0 text-left text-item font-bold text-creme underline underline-offset-4"
        >
          {reenviando ? "Reenviando…" : "Reenviar e-mail de confirmação"}
        </button>
      </form>
      <span role="status" className="text-item text-texto-2">
        {reenvio.mensagem ?? reenvio.erro}
      </span>
    </AvisoNeutro>
  );
}
