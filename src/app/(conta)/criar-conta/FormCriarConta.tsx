"use client";

import { useSearchParams } from "next/navigation";
import { obraDaConta, sufixoDoCadastro } from "@/lib/conta/convite-inicial";
import Link from "next/link";
import { useActionState, useState } from "react";
import { Botao } from "@/components/Botao";
import { Campo } from "@/components/Campo";
import { Icone } from "@/components/Icone";
import { TAMANHO_MINIMO_DA_SENHA } from "@/domain/conta/senha";
import { Abas } from "../Abas";
import { AvisoDeErro, AvisoNeutro } from "../avisos";
import { reenviarConfirmacao, type EstadoDoReenvio } from "../confirmacao";
import { criarConta, type EstadoDoCadastro } from "./acoes";

const estadoInicial: EstadoDoCadastro = { etapa: "formulario", email: "" };

export function FormCriarConta() {
  // Trocar a chave monta o cadastro do zero: é o "Usar outro e-mail".
  const [tentativa, setTentativa] = useState(0);
  return <Cadastro key={tentativa} aoUsarOutroEmail={() => setTentativa((t) => t + 1)} />;
}

function Cadastro({ aoUsarOutroEmail }: { aoUsarOutroEmail: () => void }) {
  const proximo = useSearchParams().get("proximo");
  const sufixo = sufixoDoCadastro(proximo);
  const [estado, enviar, enviando] = useActionState(criarConta, estadoInicial);

  if (estado.etapa === "confirme-o-email") {
    return <ConfirmeOEmail email={estado.email} aoUsarOutroEmail={aoUsarOutroEmail} />;
  }

  return (
    <>
      <Abas atual="criar-conta" />
      {/* noValidate: as mensagens de erro são as nossas, ligadas ao campo, e não as do navegador. */}
      <form action={enviar} noValidate className="flex flex-col gap-6">
        <h1 className="titulo-da-conta">Crie sua conta</h1>
        {sufixo && <>
          <input type="hidden" name="proximo" value={proximo ?? ""} />
          <p className="text-item text-texto-2">
            {obraDaConta(proximo)
              ? "Depois do primeiro acesso, você volta à ficha da obra."
              : "Seu convite de amizade fica guardado até você terminar o primeiro acesso."}
          </p>
        </>}

        {estado.jaTemConta && (
          <AvisoNeutro icone="info">
            <span>Esse e-mail já tem uma conta no Quest Log.</span>
            <Link href={"/entrar" + sufixo} className="py-2 font-bold text-creme underline underline-offset-4">
              Entrar com esse e-mail
            </Link>
          </AvisoNeutro>
        )}

        {estado.erro && <AvisoDeErro>{estado.erro}</AvisoDeErro>}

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
    <div className="flex flex-col gap-6">
      <Icone nome="envelope" tamanho={40} />
      <h1 className="titulo-da-conta">Confirme seu e-mail</h1>
      <p className="m-0 text-base leading-[1.6]">
        Enviamos um link para <strong>{email}</strong>. Abra o e-mail e toque no link: você já entra
        no Quest Log, sem digitar a senha de novo.
      </p>
      <p className="m-0 text-item leading-normal text-texto-2">
        Não chegou em alguns minutos? Olhe a pasta de spam ou peça outro.
      </p>
      <form action={reenviar} className="flex flex-col gap-3">
        <input type="hidden" name="email" value={email} />
        <Botao type="submit" variante="secundario" disabled={reenviando}>
          {reenviando ? "Reenviando…" : "Reenviar e-mail"}
        </Botao>
        <p role="status" className="m-0 min-h-6 text-item text-texto-2">
          {reenvio.mensagem ?? reenvio.erro}
        </p>
      </form>
      <button
        type="button"
        onClick={aoUsarOutroEmail}
        className="min-h-11 cursor-pointer self-center border-0 bg-transparent px-2 text-item text-creme underline underline-offset-4"
      >
        Usar outro e-mail
      </button>
    </div>
  );
}
