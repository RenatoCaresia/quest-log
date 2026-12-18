"use client";

import { useRef, useState, useTransition } from "react";
import { Botao } from "@/components/Botao";
import { Campo } from "@/components/Campo";
import { TAMANHO_MINIMO_DA_SENHA } from "@/domain/conta/senha";
import { Janela } from "../../quests/Janela";
import { trocarSenha, type RespostaDaSenha } from "./acoes";
import { Formulario } from "./Formulario";
import { ERRO_DE_TROCAR_SENHA } from "./mensagens";

/** Trocar a senha (QL-12): pede a de agora, e os outros aparelhos saem da conta. */
export function TrocarSenha({ trocar = trocarSenha }: { trocar?: typeof trocarSenha }) {
  const [aberta, setAberta] = useState(false);
  const [trocada, setTrocada] = useState(false);
  const janela = useRef<HTMLDialogElement>(null);

  function aoTrocar() {
    setTrocada(true);
    janela.current?.close();
  }

  return (
    <>
      <p role="status" className="m-0 text-corpo font-bold empty:hidden">
        {trocada && "Senha trocada. Nos outros aparelhos, entre de novo."}
      </p>
      <Botao
        variante="secundario"
        className="self-start"
        onClick={() => {
          setTrocada(false);
          setAberta(true);
        }}
      >
        Trocar senha
      </Botao>
      {aberta && (
        <Janela ref={janela} titulo="Trocar senha" aoFechar={() => setAberta(false)}>
          <Campos trocar={trocar} aoTrocar={aoTrocar} aoCancelar={() => janela.current?.close()} />
        </Janela>
      )}
    </>
  );
}

function Campos({ trocar, aoTrocar, aoCancelar }: { trocar: typeof trocarSenha; aoTrocar: () => void; aoCancelar: () => void }) {
  const [deAgora, setDeAgora] = useState("");
  const [nova, setNova] = useState("");
  const [resposta, setResposta] = useState<RespostaDaSenha>({});
  const [trocando, iniciar] = useTransition();

  function enviar() {
    setResposta({});
    iniciar(async () => {
      const resultado: RespostaDaSenha = await trocar(deAgora, nova).catch(() => ({ erro: ERRO_DE_TROCAR_SENHA }));
      if (resultado.trocada) return aoTrocar();
      setResposta(resultado);
    });
  }

  return (
    <Formulario acao="Trocar senha" fazendo="Trocando…" ocupado={trocando} erro={resposta.erro} aoEnviar={enviar} aoCancelar={aoCancelar}>
      <Campo
        rotulo="Senha de agora"
        type="password"
        autoComplete="current-password"
        value={deAgora}
        onChange={(evento) => setDeAgora(evento.target.value)}
        erro={resposta.erroDaSenha}
      />
      <Campo
        rotulo="Senha nova"
        type="password"
        autoComplete="new-password"
        value={nova}
        onChange={(evento) => setNova(evento.target.value)}
        dica={`No mínimo ${TAMANHO_MINIMO_DA_SENHA} caracteres.`}
        erro={resposta.erroDaSenhaNova}
      />
    </Formulario>
  );
}
