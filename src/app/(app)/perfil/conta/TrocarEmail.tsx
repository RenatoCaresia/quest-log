"use client";

import { useRef, useState, useTransition } from "react";
import { Botao } from "@/components/Botao";
import { Campo } from "@/components/Campo";
import { Janela } from "../../quests/Janela";
import { trocarEmail, type RespostaDoEmail } from "./acoes";
import { Formulario } from "./Formulario";
import { ERRO_DE_TROCAR_EMAIL } from "./mensagens";

type Props = {
  email: string;
  /** O e-mail novo de uma troca já pedida, que ainda espera os links. Depois de pedir, a página traz o novo. */
  esperando: string | null;
  trocar?: typeof trocarEmail;
};

/**
 * Trocar o e-mail (QL-12): a janela pede o novo e a senha de agora. A troca só vale depois de abrir os
 * dois links, então o cartão diz o que falta enquanto ela espera, também numa visita seguinte.
 */
export function TrocarEmail({ email, esperando, trocar = trocarEmail }: Props) {
  const [aberta, setAberta] = useState(false);
  const janela = useRef<HTMLDialogElement>(null);
  const fechar = () => janela.current?.close();

  return (
    <>
      {/* A região de status existe sempre, para o leitor de tela anunciar o pedido. */}
      <p role="status" className="m-0 text-corpo leading-[1.6] text-texto-2 [overflow-wrap:anywhere]">
        {esperando ? (
          <>
            Falta confirmar: mandamos um link para <strong className="text-creme">{esperando}</strong> e outro para{" "}
            <strong className="text-creme">{email}</strong>. Abra os dois em até 1 hora. Até lá, você entra com o de agora.
          </>
        ) : (
          "É com ele que você entra no app."
        )}
      </p>
      <Botao variante="secundario" className="self-start" onClick={() => setAberta(true)}>
        {esperando ? "Pedir de novo" : "Trocar e-mail"}
      </Botao>
      {aberta && (
        <Janela ref={janela} titulo="Trocar e-mail" aoFechar={() => setAberta(false)}>
          <Campos trocar={trocar} aoPedir={fechar} aoCancelar={fechar} />
        </Janela>
      )}
    </>
  );
}

function Campos({ trocar, aoPedir, aoCancelar }: { trocar: typeof trocarEmail; aoPedir: () => void; aoCancelar: () => void }) {
  const [novo, setNovo] = useState("");
  const [senha, setSenha] = useState("");
  const [resposta, setResposta] = useState<RespostaDoEmail>({});
  const [pedindo, iniciar] = useTransition();

  function enviar() {
    setResposta({});
    iniciar(async () => {
      // Sem rede, a Server Action lança o erro em vez de responder: para a tela, é a mesma falha.
      const resultado: RespostaDoEmail = await trocar(novo, senha).catch(() => ({ erro: ERRO_DE_TROCAR_EMAIL }));
      if (resultado.pedida) return aoPedir();
      setResposta(resultado);
    });
  }

  return (
    <Formulario acao="Mandar os links" fazendo="Mandando…" ocupado={pedindo} erro={resposta.erro} aoEnviar={enviar} aoCancelar={aoCancelar}>
      <Campo
        rotulo="E-mail novo"
        type="email"
        autoComplete="off"
        value={novo}
        onChange={(evento) => setNovo(evento.target.value)}
        dica="Mandamos um link para ele e outro para o de agora. A troca acontece quando você abrir os dois."
        erro={resposta.erroDoEmail}
      />
      <Campo
        rotulo="Senha de agora"
        type="password"
        autoComplete="current-password"
        value={senha}
        onChange={(evento) => setSenha(evento.target.value)}
        erro={resposta.erroDaSenha}
      />
    </Formulario>
  );
}
