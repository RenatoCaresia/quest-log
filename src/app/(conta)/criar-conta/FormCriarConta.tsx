"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Botao } from "@/components/Botao";
import { Campo } from "@/components/Campo";
import { Icone } from "@/components/Icone";
import { TAMANHO_MINIMO_DA_SENHA } from "@/domain/conta/senha";
import { Abas } from "../Abas";
import {
  criarConta,
  reenviarConfirmacao,
  type EstadoDoCadastro,
  type EstadoDoReenvio,
} from "./acoes";

const estadoInicial: EstadoDoCadastro = { etapa: "formulario", email: "" };

export function FormCriarConta() {
  // Trocar a chave monta o cadastro do zero: é o "Usar outro e-mail".
  const [tentativa, setTentativa] = useState(0);
  return <Cadastro key={tentativa} aoUsarOutroEmail={() => setTentativa((t) => t + 1)} />;
}

function Cadastro({ aoUsarOutroEmail }: { aoUsarOutroEmail: () => void }) {
  const [estado, enviar, enviando] = useActionState(criarConta, estadoInicial);

  if (estado.etapa === "confirme-o-email") {
    return <ConfirmeOEmail email={estado.email} aoUsarOutroEmail={aoUsarOutroEmail} />;
  }

  return (
    <>
      <Abas atual="criar-conta" />
      {/* noValidate: as mensagens de erro são as nossas, ligadas ao campo, e não as do navegador. */}
      <form action={enviar} noValidate className="flex flex-col gap-5">
        <h1 className="m-0 text-[32px] leading-[1.1] font-bold tracking-[-1px]">Crie sua conta</h1>

        {estado.jaTemConta && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[10px] border-2 border-borda-forte bg-superficie-2 px-3.5 py-3 text-[15px] leading-normal"
          >
            <Icone nome="info" className="mt-0.5 shrink-0" />
            <div className="flex flex-col items-start">
              <span>Esse e-mail já tem uma conta no Quest Log.</span>
              <Link href="/entrar" className="py-2 font-bold text-creme underline underline-offset-4">
                Entrar com esse e-mail
              </Link>
            </div>
          </div>
        )}

        {estado.erro && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[10px] border-2 border-filme bg-[#1f0e10] px-3.5 py-3 text-[15px] leading-normal"
          >
            <Icone nome="alerta" className="mt-0.5 shrink-0 text-filme" />
            <span>{estado.erro}</span>
          </div>
        )}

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
          autoComplete="new-password"
          dica={`No mínimo ${TAMANHO_MINIMO_DA_SENHA} caracteres.`}
          erro={estado.erroDaSenha}
        />
        <Botao type="submit" disabled={enviando} className="mt-1">
          {enviando ? "Criando…" : "Criar conta"}
        </Botao>
      </form>
    </>
  );
}

function ConfirmeOEmail({ email, aoUsarOutroEmail }: { email: string; aoUsarOutroEmail: () => void }) {
  const [reenvio, reenviar, reenviando] = useActionState<EstadoDoReenvio, FormData>(
    reenviarConfirmacao,
    {},
  );

  return (
    <div className="flex flex-col gap-5">
      <Icone nome="envelope" tamanho={40} />
      <h1 className="m-0 text-[32px] leading-[1.1] font-bold tracking-[-1px]">Confirme seu e-mail</h1>
      <p className="m-0 text-base leading-[1.6]">
        Enviamos um link para <strong>{email}</strong>. Abra o e-mail e toque no link: você já entra
        no Quest Log, sem digitar a senha de novo.
      </p>
      <p className="m-0 text-sm leading-normal text-texto-2">
        Não chegou em alguns minutos? Olhe a pasta de spam ou peça outro.
      </p>
      <form action={reenviar} className="flex flex-col gap-3">
        <input type="hidden" name="email" value={email} />
        <Botao type="submit" variante="secundario" disabled={reenviando}>
          {reenviando ? "Reenviando…" : "Reenviar e-mail"}
        </Botao>
        <p role="status" className="m-0 min-h-6 text-sm text-texto-2">
          {reenvio.mensagem ?? reenvio.erro}
        </p>
      </form>
      <button
        type="button"
        onClick={aoUsarOutroEmail}
        className="min-h-11 cursor-pointer self-center border-0 bg-transparent px-2 text-[15px] text-creme underline underline-offset-4"
      >
        Usar outro e-mail
      </button>
    </div>
  );
}
