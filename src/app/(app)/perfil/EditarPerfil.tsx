"use client";

import { useEffect, useId, useRef, useState, useTransition, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { Botao } from "@/components/Botao";
import { DesenhoDoAvatar } from "@/components/DesenhoDoAvatar";
import { Icone } from "@/components/Icone";
import { Retrato } from "@/components/Retrato";
import { AVATARES, type Avatar } from "@/domain/conta/avatar";
import { biografiaDigitada } from "@/domain/conta/biografia";
import { cartaoParaGuardar, type Rascunho } from "@/domain/conta/cartao";
import { inicialDaConta, TAMANHO_MAXIMO_DO_NOME } from "@/domain/conta/nome";
import { TAMANHO_MAXIMO_DO_USUARIO } from "@/domain/conta/usuario";
import { FUNDOS, MOLDURAS, type Fundo, type Moldura } from "@/domain/conta/vestir";
import { Janela } from "../quests/Janela";
import type { RespostaDoCartao, salvarCartao } from "./acoes";
import { Cartao, type PropsDoCartao } from "./Cartao";
import estilos from "./EditarPerfil.module.css";
import { CARTAO_SALVO, ERRO_DO_CARTAO, errosDoCartao, FORMATO_DO_USUARIO, type ErrosDoCartao } from "./mensagens";

const PARTES = ["Sobre", "Avatar", "Fundo", "Moldura"] as const;
type Parte = (typeof PARTES)[number];

const NOMES_DOS_AVATARES: Record<Avatar, string> = {
  claquete: "Claquete",
  televisao: "Televisão",
  controle: "Controle",
  livro: "Livro",
  coracao: "Coração",
  estrela: "Estrela",
};
const NOMES_DOS_FUNDOS: Record<Fundo, string> = { fita: "Fita virgem", telhados: "Telhados" };
const NOMES_DAS_MOLDURAS: Record<Moldura, string> = { simples: "Simples", "quatro-cores": "Quatro cores" };

type Props = PropsDoCartao & {
  /** Quem tocou em "Escrever uma biografia curta" já começa no campo dela. */
  comecarPelaBiografia: boolean;
  salvar: typeof salvarCartao;
  /** O aviso para mostrar fora da janela, com ela já fechada. */
  aoTerminar: (aviso: string) => void;
  aoFechar: () => void;
};

/**
 * A janela "Editar perfil" (QL-13): a prévia muda a cada escolha, e o cartão de verdade só muda ao salvar,
 * tudo de uma vez. Só aparecem os itens livres; os que se desbloqueiam entram na parte 4.
 */
export function EditarPerfil({ cartao, inicialDoEmail, desde, xp, comecarPelaBiografia, salvar, aoTerminar, aoFechar }: Props) {
  const janela = useRef<HTMLDialogElement>(null);
  const abas = useRef<HTMLDivElement>(null);
  const campos = useRef<HTMLDivElement>(null);
  const [rascunho, setRascunho] = useState<Rascunho>({
    ...cartao,
    nome: cartao.nome ?? "",
    usuario: cartao.usuario ?? "",
    biografia: cartao.biografia ?? "",
  });
  const [parte, setParte] = useState<Parte>("Sobre");
  const [erros, setErros] = useState<ErrosDoCartao>({});
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, iniciar] = useTransition();
  const id = useId();
  const inicial = inicialDaConta({ nome: rascunho.nome.trim() || null, email: inicialDoEmail });

  // Depois de a janela abrir: ela põe o foco no título.
  useEffect(() => {
    if (comecarPelaBiografia) campos.current?.querySelector("textarea")?.focus();
  }, [comecarPelaBiografia]);
  // Com um erro, a pessoa vai direto para o primeiro campo dele, mesmo que esteja em outra parte.
  useEffect(() => {
    campos.current?.querySelector<HTMLElement>("[aria-invalid]")?.focus();
  }, [erros]);

  function mudar(novo: Partial<Rascunho>) {
    setRascunho((deAgora) => ({ ...deAgora, ...novo }));
    setErro(null);
  }

  function escrever(campo: keyof ErrosDoCartao, texto: string) {
    mudar({ [campo]: texto });
    // O aviso daquele campo sai assim que ela mexe nele; sem aviso, nada muda, e o foco fica onde está.
    setErros((deAgora) => (deAgora[campo] ? { ...deAgora, [campo]: undefined } : deAgora));
  }

  function mostrarErros(novos: ErrosDoCartao) {
    setParte("Sobre");
    setErros(novos);
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (salvando) return;
    setErro(null);
    const { problemas } = cartaoParaGuardar(rascunho);
    if (problemas) return mostrarErros(errosDoCartao(problemas));
    iniciar(async () => {
      const resposta: RespostaDoCartao = await salvar(rascunho).catch(() => ({ erro: ERRO_DO_CARTAO }));
      if (resposta.salvo) {
        aoTerminar(CARTAO_SALVO);
        janela.current?.close();
      } else if (!janela.current) {
        // A pessoa fechou a janela enquanto salvava: ela precisa saber que não deu.
        aoTerminar(resposta.erros?.usuario ?? resposta.erro ?? ERRO_DO_CARTAO);
      } else if (resposta.erros) {
        mostrarErros(resposta.erros);
      } else {
        setErro(resposta.erro ?? ERRO_DO_CARTAO);
      }
    });
  }

  function mudarPeloTeclado(evento: KeyboardEvent) {
    const passo = { ArrowRight: 1, ArrowLeft: -1 }[evento.key];
    if (!passo) return;
    evento.preventDefault();
    const nova = (PARTES.indexOf(parte) + passo + PARTES.length) % PARTES.length;
    setParte(PARTES[nova]);
    abas.current?.querySelectorAll("button")[nova].focus();
  }

  return (
    <Janela ref={janela} titulo="Editar perfil" className={estilos.janela} comecarPeloTitulo aoFechar={aoFechar}>
      <form noValidate onSubmit={enviar} className={estilos.editar}>
        <div className={estilos.previa}>
          <Cartao
            previa
            cartao={{ ...rascunho, nome: rascunho.nome.trim() || null, usuario: rascunho.usuario || null, biografia: rascunho.biografia.trim() || null }}
            inicialDoEmail={inicialDoEmail}
            desde={desde}
            xp={xp}
          />
        </div>
        <div className={estilos.partes}>
          <div ref={abas} role="tablist" aria-label="O que editar" className={estilos.abas} onKeyDown={mudarPeloTeclado}>
            {PARTES.map((opcao) => (
              <button
                key={opcao}
                type="button"
                role="tab"
                id={`${id}-${opcao}`}
                aria-selected={opcao === parte}
                aria-controls={`${id}-painel`}
                tabIndex={opcao === parte ? 0 : -1}
                onClick={() => setParte(opcao)}
              >
                {opcao}
              </button>
            ))}
          </div>
          <div ref={campos} role="tabpanel" id={`${id}-painel`} aria-labelledby={`${id}-${parte}`} className={estilos.painel}>
            {parte === "Sobre" && <Sobre rascunho={rascunho} erros={erros} aoEscrever={escrever} />}
            {parte === "Avatar" && (
              <Opcoes nome="Avatar">
                {[null, ...AVATARES].map((avatar) => (
                  <Opcao
                    key={avatar ?? "inicial"}
                    grupo={`${id}-avatar`}
                    nome={avatar ? NOMES_DOS_AVATARES[avatar] : "Inicial"}
                    marcada={rascunho.avatar === avatar}
                    aoEscolher={() => mudar({ avatar })}
                  >
                    <span className={estilos.redondo}>{avatar ? <DesenhoDoAvatar avatar={avatar} tamanho={28} /> : inicial}</span>
                  </Opcao>
                ))}
              </Opcoes>
            )}
            {parte === "Fundo" && (
              <Opcoes nome="Fundo" largas>
                {FUNDOS.map((fundo) => (
                  <Opcao key={fundo} grupo={`${id}-fundo`} nome={NOMES_DOS_FUNDOS[fundo]} marcada={rascunho.fundo === fundo} aoEscolher={() => mudar({ fundo })}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- os fundos já são WebP pequenos, feitos para o cartão. */}
                    <img src={`/cartao/${fundo}.webp`} alt="" decoding="async" className={estilos.largo} />
                  </Opcao>
                ))}
              </Opcoes>
            )}
            {parte === "Moldura" && (
              <Opcoes nome="Moldura">
                {MOLDURAS.map((moldura) => (
                  <Opcao
                    key={moldura}
                    grupo={`${id}-moldura`}
                    nome={NOMES_DAS_MOLDURAS[moldura]}
                    marcada={rascunho.moldura === moldura}
                    aoEscolher={() => mudar({ moldura })}
                  >
                    <Retrato avatar={rascunho.avatar} inicial={inicial} moldura={moldura} className={estilos.retrato} />
                  </Opcao>
                ))}
              </Opcoes>
            )}
          </div>
          {erro && (
            <p role="alert" className="campo-erro m-0">
              {erro}
            </p>
          )}
          <div className={estilos.acoes}>
            <Botao type="submit" disabled={salvando}>
              {salvando ? "Salvando…" : "Salvar"}
            </Botao>
            <Botao variante="secundario" onClick={() => janela.current?.close()}>
              Cancelar
            </Botao>
          </div>
        </div>
      </form>
    </Janela>
  );
}

/** O nome, o nome de usuário e a biografia. Os três são opcionais. */
function Sobre({ rascunho, erros, aoEscrever }: { rascunho: Rascunho; erros: ErrosDoCartao; aoEscrever: (campo: keyof ErrosDoCartao, texto: string) => void }) {
  const { texto, sobram } = biografiaDigitada(rascunho.biografia);
  return (
    <>
      <Linha rotulo="Nome" dica="Opcional. Só você vê." erro={erros.nome}>
        {(ligar) => (
          <input
            {...ligar}
            className="campo-input"
            autoComplete="name"
            value={rascunho.nome}
            // O campo para em 40 caracteres, contados como o banco conta: o maxLength contaria um emoji como dois.
            onChange={(evento) => aoEscrever("nome", [...evento.target.value].slice(0, TAMANHO_MAXIMO_DO_NOME).join(""))}
          />
        )}
      </Linha>
      <Linha rotulo="Nome de usuário" dica={FORMATO_DO_USUARIO} erro={erros.usuario}>
        {(ligar) => (
          <span className={estilos.arroba}>
            <span aria-hidden="true">@</span>
            <input
              {...ligar}
              className="campo-input"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={TAMANHO_MAXIMO_DO_USUARIO}
              value={rascunho.usuario}
              onChange={(evento) => aoEscrever("usuario", evento.target.value.toLowerCase())}
            />
          </span>
        )}
      </Linha>
      <Linha rotulo="Biografia" dica={sobram === 1 ? "1 letra sobrando" : `${sobram} letras sobrando`} erro={erros.biografia}>
        {(ligar) => (
          <textarea {...ligar} className="campo-input" rows={3} value={texto} onChange={(evento) => aoEscrever("biografia", biografiaDigitada(evento.target.value).texto)} />
        )}
      </Linha>
    </>
  );
}

type Ligar = { id: string; "aria-describedby": string; "aria-invalid": true | undefined };

/** Um campo com o rótulo em cima e, embaixo, a dica ou, no lugar dela, o que está errado. */
function Linha({ rotulo, dica, erro, children }: { rotulo: string; dica: string; erro?: string; children: (ligar: Ligar) => ReactNode }) {
  const id = useId();
  return (
    <div className="campo">
      <label htmlFor={id} className="campo-rotulo">
        {rotulo}
      </label>
      {children({ id, "aria-describedby": `${id}-dica`, "aria-invalid": erro ? true : undefined })}
      <p id={`${id}-dica`} role={erro ? "alert" : undefined} className={erro ? "campo-erro" : "campo-dica"}>
        {erro ?? dica}
      </p>
    </div>
  );
}

function Opcoes({ nome, largas = false, children }: { nome: string; largas?: boolean; children: ReactNode }) {
  return (
    <fieldset className={estilos.opcoes} data-largas={largas || undefined}>
      <legend className="sr-only">{nome}</legend>
      {children}
    </fieldset>
  );
}

/** Um item para escolher: o desenho, o nome e a marca de escolhido. A cor nunca vai sozinha. */
function Opcao({ grupo, nome, marcada, aoEscolher, children }: { grupo: string; nome: string; marcada: boolean; aoEscolher: () => void; children: ReactNode }) {
  return (
    <label className={estilos.opcao}>
      <input type="radio" name={grupo} className="sr-only" checked={marcada} onChange={aoEscolher} />
      <span aria-hidden="true" className={estilos.desenho}>
        {children}
        {marcada && (
          <span className={estilos.marca}>
            <Icone nome="certo" tamanho={14} />
          </span>
        )}
      </span>
      <strong>{nome}</strong>
    </label>
  );
}
