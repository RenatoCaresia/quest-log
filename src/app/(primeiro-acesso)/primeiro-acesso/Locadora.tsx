"use client";

import { useActionState, useRef, useState, type CSSProperties } from "react";
import { Botao } from "@/components/Botao";
import { Campo } from "@/components/Campo";
import { DesenhoDoAvatar } from "@/components/DesenhoDoAvatar";
import { Icone } from "@/components/Icone";
import { Retrato } from "@/components/Retrato";
import { AVATARES, ehAvatar, type Avatar, type AvatarLivre } from "@/domain/conta/avatar";
import { TAMANHO_MAXIMO_DO_USUARIO } from "@/domain/conta/usuario";
import { intercalar } from "@/lib/busca/intercalar";
import { useEmAlta } from "@/lib/busca/useEmAlta";
import { CapaVhs } from "../../(app)/busca/CapaVhs";
import { INFO_DAS_MIDIAS } from "../../(app)/busca/midias";
import { guardarIdentidade, terminarPrimeiroAcesso, type EstadoDoPular } from "./acoes";
import { PrimeiroAcesso, type ItemDaVaga } from "./PrimeiroAcesso";
import c from "./Locadora.module.css";

const nomes: Record<AvatarLivre, string> = {
  claquete: "Claquete", televisao: "Televisão", controle: "Controle", livro: "Livro", coracao: "Coração", estrela: "Estrela",
};

type Props = { oferecerBalconista: boolean; iniciais: ItemDaVaga[]; temUsuario: boolean; avatar: string | null; comConvite: boolean; voltarAObra: boolean };
type Etapa = "entrada" | "cartao" | "estante";

export function Locadora({ oferecerBalconista, iniciais, temUsuario, avatar, comConvite, voltarAObra }: Props) {
  const [guardados, guardar] = useState(iniciais);
  const [usuario, definir] = useState(temUsuario);
  const [etapa, mudar] = useState<Etapa>(iniciais.length || usuario ? "estante" : "entrada");
  const [desenho, escolher] = useState<Avatar>(ehAvatar(avatar) ? avatar : "controle");
  const [nome, digitar] = useState("");
  const [deVolta, voltarPara] = useState<Etapa>("entrada");
  const destino = useRef<HTMLDivElement>(null);
  const alta = useEmAlta(true);
  const capas = intercalar(alta?.fileiras.map(f => f.resultados.filter(r => r.capa)) ?? []);
  const abrir = (tela: Etapa) => {
    mudar(tela);
    requestAnimationFrame(() => {
      window.scrollTo(0, 0);
      destino.current?.focus({ preventScroll: true });
    });
  };
  const [estado, salvar, salvando] = useActionState(async (): Promise<EstadoDoPular> => {
    const resposta = await guardarIdentidade(nome, desenho);
    if (!resposta.erro) {
      definir(true);
      abrir("estante");
    }
    return resposta;
  }, {});
  const [saida, pular, pulando] = useActionState(async (): Promise<EstadoDoPular> => terminarPrimeiroAcesso(true, false), {});
  const verConvite = comConvite && usuario;

  return (
    <div className={c.palco + " primeira-locacao"} tabIndex={-1} ref={destino}>
      {etapa === "entrada" && <div className={c.conteudo}>
        <div className={c.capas} aria-hidden="true">
          {(["serie", "livro", "jogo", "filme", "serie"] as const).map((midia, i) => {
            const item = capas.filter(r => r.midia === midia)[i === 4 ? 1 : 0] ?? { midia, capa: null };
            return <span key={i} style={{ "--i": i - 2, "--d": Math.abs(i - 2), "--cor-da-midia": INFO_DAS_MIDIAS[item.midia].cor } as CSSProperties}>
              <CapaVhs resultado={item} naHora />
            </span>;
          })}
        </div>
        <div className={c.titulo}>
          <p className={c.rotulo}>Primeira locação</p>
          <h1>Sua estante começa aqui.</h1>
          <p>{comConvite ? "Você recebeu um convite de amizade. Escolha um nome de usuário para ver quem te convidou." : "Filmes, séries, jogos e livros. Guarde o que você quer conhecer e retome de onde parou."}</p>
        </div>
        <form className={c.acoes} action={pular}>
          <Botao disabled={pulando} onClick={() => {
            voltarPara("entrada");
            abrir(avatar === "imagem" ? "estante" : "cartao");
          }}>Começar</Botao>
          <button className={c.texto} type="submit" disabled={pulando}>{comConvite ? "Seguir sem convite" : "Agora não"}</button>
          {saida.erro && <p role="alert">{saida.erro}</p>}
        </form>
      </div>}

      {etapa === "cartao" && <form action={salvar} className={c.conteudo}>
        <button className={c.voltar} type="button" disabled={salvando} onClick={() => abrir(deVolta)}><Icone nome="avancar" tamanho={16} />Voltar</button>
        <div className={c.titulo}><p className={c.rotulo}>Primeira locação</p><h1>Como podemos te chamar?</h1></div>
        <div className={c.retrato}><Retrato avatar={desenho} imagem={null} inicial="" moldura="quatro-cores" /></div>
        <div className={c.avatares} role="group" aria-label="Escolha um avatar">
          {AVATARES.map(a => <button type="button" key={a} aria-label={nomes[a]} aria-pressed={desenho === a}
            disabled={salvando} onClick={() => escolher(a)}><DesenhoDoAvatar avatar={a} tamanho={23} /></button>)}
        </div>
        <Campo rotulo="Nome de usuário" className={c.campo} autoCapitalize="none" autoCorrect="off"
          autoComplete="off" maxLength={TAMANHO_MAXIMO_DO_USUARIO + 1} placeholder="@seunome"
          value={nome} onChange={e => digitar(e.target.value)} readOnly={salvando}
          erro={estado.erro} dica="De 3 a 20 letras sem acento, números ou _" />
        <div className={c.acoes}>
          <Botao type="submit" disabled={salvando}>{salvando ? "Salvando…" : "Continuar"}</Botao>
          <button type="button" className={c.texto} disabled={salvando} onClick={() => abrir("estante")}>Agora não</button>
        </div>
      </form>}

      {etapa === "estante" && <PrimeiroAcesso
        voltarAObra={voltarAObra} oferecerBalconista={oferecerBalconista}
        itensIniciais={guardados} alta={alta} convite={verConvite}
        pular={async (_, completo) => {
          // Ao retomar o cadastro, /inicio pode ter um desvio antigo para /primeiro-acesso
          // no cache do roteador. Como no link da estante, carregar o Início do servidor.
          // O Balconista já confirmou a estante. O convite e a ficha ainda precisam ser resolvidos.
          if (completo && !comConvite && !voltarAObra) {
            window.location.replace("/inicio");
            return {};
          }
          return terminarPrimeiroAcesso(!completo, verConvite);
        }}
        voltar={!usuario && avatar !== "imagem" ? itens => { guardar(itens); voltarPara("estante"); abrir("cartao"); } : undefined}
        faltaUsuario={comConvite && !usuario}
      />}
    </div>
  );
}
