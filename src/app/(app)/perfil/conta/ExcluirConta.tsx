"use client";

import { useRef, useState, useTransition } from "react";
import { Botao } from "@/components/Botao";
import { Campo } from "@/components/Campo";
import { confirmouAExclusao, PALAVRA_DA_EXCLUSAO } from "@/domain/conta/exclusao";
import { Janela } from "../../quests/Janela";
import { excluirMinhaConta, type RespostaDaExclusao } from "./acoes";
import { BaixarMeusDados } from "./BaixarMeusDados";
import estilos from "./Conta.module.css";
import { Formulario } from "./Formulario";
import { ERRO_DE_EXCLUIR } from "./mensagens";

type Props = {
  /** O que some com a conta, uma linha para cada coisa. */
  perdas: string[];
  excluir?: typeof excluirMinhaConta;
  sair?: () => void;
};

/** Num carregamento completo, para o navegador esquecer as telas da conta que o Next guarda. */
function irParaEntrar() {
  window.location.replace("/entrar?conta=excluida");
}

/**
 * Excluir a conta (QL-12): a janela diz o que se perde, oferece a cópia dos dados e só liga o botão
 * depois da palavra escrita. Dando certo, leva para a tela de entrar.
 */
export function ExcluirConta({ perdas, excluir = excluirMinhaConta, sair = irParaEntrar }: Props) {
  const [aberta, setAberta] = useState(false);
  const janela = useRef<HTMLDialogElement>(null);
  return (
    <>
      <Botao variante="secundario" className="self-start" onClick={() => setAberta(true)}>
        Excluir minha conta
      </Botao>
      {aberta && (
        <Janela ref={janela} titulo="Excluir minha conta" comecarPeloTitulo aoFechar={() => setAberta(false)}>
          <div className="flex flex-col gap-3">
            <p className="m-0 text-corpo font-bold">Isto não tem volta. Somem para sempre:</p>
            <ul className={estilos.perdas}>
              {perdas.map((perda) => (
                <li key={perda}>{perda}</li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-3">
            <p className="m-0 text-corpo text-texto-2">Se quiser guardar uma cópia, baixe antes de excluir.</p>
            <BaixarMeusDados />
          </div>
          <Campos excluir={excluir} aoExcluir={sair} aoCancelar={() => janela.current?.close()} />
        </Janela>
      )}
    </>
  );
}

function Campos({ excluir, aoExcluir, aoCancelar }: { excluir: typeof excluirMinhaConta; aoExcluir: () => void; aoCancelar: () => void }) {
  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [resposta, setResposta] = useState<RespostaDaExclusao>({});
  const [excluindo, iniciar] = useTransition();

  function enviar() {
    setResposta({});
    iniciar(async () => {
      const resultado: RespostaDaExclusao = await excluir(confirmacao, senha).catch(() => ({ erro: ERRO_DE_EXCLUIR }));
      if (resultado.excluida) return aoExcluir();
      setResposta(resultado);
    });
  }

  return (
    <Formulario
      acao="Excluir para sempre"
      fazendo="Excluindo…"
      ocupado={excluindo}
      podeEnviar={confirmouAExclusao(confirmacao)}
      erro={resposta.erro}
      aoEnviar={enviar}
      aoCancelar={aoCancelar}
    >
      <Campo
        rotulo="Senha de agora"
        type="password"
        autoComplete="current-password"
        value={senha}
        onChange={(evento) => setSenha(evento.target.value)}
        erro={resposta.erroDaSenha}
      />
      <Campo
        rotulo={`Escreva ${PALAVRA_DA_EXCLUSAO} para confirmar`}
        autoComplete="off"
        autoCapitalize="characters"
        value={confirmacao}
        onChange={(evento) => setConfirmacao(evento.target.value)}
      />
    </Formulario>
  );
}
