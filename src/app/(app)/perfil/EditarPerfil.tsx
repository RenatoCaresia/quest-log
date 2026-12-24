"use client";

import { useEffect, useEffectEvent, useId, useRef, useState, useTransition, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { Botao } from "@/components/Botao";
import { DesenhoDoAvatar } from "@/components/DesenhoDoAvatar";
import { Icone } from "@/components/Icone";
import { Retrato } from "@/components/Retrato";
import { AVATARES, type AvatarLivre } from "@/domain/conta/avatar";
import { biografiaDigitada } from "@/domain/conta/biografia";
import { cartaoParaGuardar, type Rascunho } from "@/domain/conta/cartao";
import { conferirArquivo, ENQUADRAMENTO_INICIAL, type Enquadramento, type LugarDaImagem } from "@/domain/conta/imagem";
import { itensDaParte, novosDaParte, type Parte as ParteComItens } from "@/domain/conta/itens";
import { inicialDaConta, TAMANHO_MAXIMO_DO_NOME } from "@/domain/conta/nome";
import { TAMANHO_MAXIMO_DO_USUARIO } from "@/domain/conta/usuario";
import { FUNDOS, MOLDURAS } from "@/domain/conta/vestir";
import { calcularNivel, tituloDoNivel } from "@/domain/progressao/nivel";
import { copiaDaImagem } from "@/lib/conta/copia-da-imagem";
import { estiloDaImagem } from "@/components/estiloDaImagem";
import type { EscolhaDasFotos } from "@/lib/perfil/fotos";
import type { ItensDoPerfil } from "@/lib/perfil/itens";
import { Janela } from "../quests/Janela";
import type { RespostaDoCartao, salvarCartao } from "./acoes";
import { Cartao, type PropsDoCartao } from "./Cartao";
import estilos from "./EditarPerfil.module.css";
import { enviarImagem } from "./enviarImagem";
import { ImagemPropria, type ImagemDoRascunho } from "./ImagemPropria";
import {
  CARTAO_SALVO,
  ERRO_AO_ENVIAR_A_IMAGEM,
  ERRO_AO_LER_OS_ITENS,
  ERRO_DO_CARTAO,
  errosDoCartao,
  FORMATO_DO_USUARIO,
  IMAGEM_DE_OUTRO_TIPO,
  IMAGEM_GRANDE,
  IMAGEM_QUE_NAO_ABRE,
  type ErrosDoCartao,
} from "./mensagens";

const PARTES = ["Sobre", "Avatar", "Fundo", "Moldura", "Título"] as const;
type Parte = (typeof PARTES)[number];
const ABA_DA_PARTE: Record<ParteComItens, Parte> = { avatar: "Avatar", fundo: "Fundo", moldura: "Moldura", titulo: "Título" };
const PARTE_DA_ABA: Record<Parte, ParteComItens | null> = { Sobre: null, Avatar: "avatar", Fundo: "fundo", Moldura: "moldura", Título: "titulo" };

const NOMES_DOS_AVATARES: Record<AvatarLivre, string> = {
  claquete: "Claquete",
  televisao: "Televisão",
  controle: "Controle",
  livro: "Livro",
  coracao: "Coração",
  estrela: "Estrela",
};
const NOMES_DOS_FUNDOS: Record<(typeof FUNDOS)[number], string> = { fita: "Fita virgem", telhados: "Telhados" };
const NOMES_DAS_MOLDURAS: Record<(typeof MOLDURAS)[number], string> = { simples: "Simples", "quatro-cores": "Quatro cores" };

/** O cartão enquanto a pessoa mexe nele, com as imagens como a janela mostra. */
type RascunhoNaTela = Omit<Rascunho, "imagemDoAvatar" | "imagemDoFundo"> & {
  imagemDoAvatar: ImagemDoRascunho | null;
  imagemDoFundo: ImagemDoRascunho | null;
};

const CAMPO_DA_IMAGEM = { avatar: "imagemDoAvatar", fundo: "imagemDoFundo" } as const;

type Props = PropsDoCartao & {
  /** O que a pessoa já ganhou. null se o servidor não respondeu. */
  itens: ItensDoPerfil | null;
  /** Quem vê as fotos do cartão. null se o servidor não respondeu: aí a janela não diz. */
  fotos: EscolhaDasFotos | null;
  /** Quem tocou em "Escrever uma biografia curta" já começa no campo dela, e quem veio do aviso de um item, na parte dele. */
  comecarPor: "cartao" | "biografia" | ParteComItens;
  /** Os itens novos que acabaram de aparecer na janela. */
  aoVerItens: (novos: string[]) => void;
  salvar: typeof salvarCartao;
  /** Envia a cópia de uma imagem nova e devolve o caminho dela. */
  enviarCopia?: typeof enviarImagem;
  /** Faz a cópia menor de uma imagem do aparelho. */
  copiar?: typeof copiaDaImagem;
  /** O aviso para mostrar fora da janela, com ela já fechada. */
  aoTerminar: (aviso: string) => void;
  aoFechar: () => void;
};

/**
 * A janela "Editar perfil" (QL-13): a prévia muda a cada escolha, e o cartão de verdade só muda ao salvar,
 * tudo de uma vez. Em cada parte vêm primeiro os itens livres, depois os que a pessoa ganhou e, por fim, os
 * trancados, com o que falta para cada um.
 */
export function EditarPerfil({ cartao, inicialDoEmail, desde, xp, itens, fotos, comecarPor, aoVerItens, salvar, enviarCopia = enviarImagem, copiar = copiaDaImagem, aoTerminar, aoFechar }: Props) {
  const janela = useRef<HTMLDialogElement>(null);
  const abas = useRef<HTMLDivElement>(null);
  const campos = useRef<HTMLDivElement>(null);
  const [rascunho, setRascunho] = useState<RascunhoNaTela>({
    ...cartao,
    nome: cartao.nome ?? "",
    usuario: cartao.usuario ?? "",
    biografia: cartao.biografia ?? "",
  });
  const [parte, setParte] = useState<Parte>(comecarPor === "cartao" || comecarPor === "biografia" ? "Sobre" : ABA_DA_PARTE[comecarPor]);
  // O "Novo" fica até a janela fechar, mesmo depois de visto.
  const [novos] = useState(() => itens?.novos ?? []);
  const [abertas, setAbertas] = useState<readonly Parte[]>([parte]);
  const [erros, setErros] = useState<ErrosDoCartao>({});
  const [erro, setErro] = useState<string | null>(null);
  const [erroDaImagem, setErroDaImagem] = useState<{ lugar: LugarDaImagem; texto: string } | null>(null);
  // Uma foto grande leva um instante para virar a cópia menor: salvar antes disso deixaria a imagem nova de fora.
  const [preparando, setPreparando] = useState(0);
  // Os endereços das imagens que só estão no aparelho, para soltar a memória quando a janela fecha.
  const locais = useRef<string[]>([]);
  const [salvando, iniciar] = useTransition();
  const id = useId();
  const inicial = inicialDaConta({ nome: rascunho.nome.trim() || null, email: inicialDoEmail });

  const aGanhar = <P extends ParteComItens>(qual: P) => 
    (itens ? itensDaParte(qual, itens.ganhos, itens.quests) : []).map((item) => ({ ...item, novo: novos.includes(`${qual}:${item.id}`) }));
  const novosDaAba = (aba: Parte) => {
    const qual = PARTE_DA_ABA[aba];
    return qual ? novosDaParte(qual, novos) : [];
  };

  function irPara(nova: Parte) {
    setParte(nova);
    if (!abertas.includes(nova)) setAbertas([...abertas, nova]);
  }

  // Ver a parte já conta como visto: não há o que tocar em cada item.
  const ver = useEffectEvent(() => {
    const daParte = novosDaAba(parte);
    if (daParte.length > 0) aoVerItens(daParte);
  });
  useEffect(() => ver(), [parte]);

  // Depois de a janela abrir: ela põe o foco no título.
  useEffect(() => {
    if (comecarPor === "biografia") campos.current?.querySelector("textarea")?.focus();
  }, [comecarPor]);
  // Com um erro, a pessoa vai direto para o primeiro campo dele, mesmo que esteja em outra parte.
  useEffect(() => {
    campos.current?.querySelector<HTMLElement>("[aria-invalid]")?.focus();
  }, [erros]);

  useEffect(() => {
    const deAgora = locais.current;
    return () => deAgora.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  function mudar(novo: Partial<RascunhoNaTela>) {
    setRascunho((deAgora) => ({ ...deAgora, ...novo }));
    setErro(null);
  }

  function escrever(campo: keyof ErrosDoCartao, texto: string) {
    mudar({ [campo]: texto });
    // O aviso daquele campo sai assim que ela mexe nele; sem aviso, nada muda, e o foco fica onde está.
    setErros((deAgora) => (deAgora[campo] ? { ...deAgora, [campo]: undefined } : deAgora));
  }

  /** Confere o arquivo, faz a cópia menor e passa o cartão a usar a imagem nova. Um arquivo que não serve não muda nada. */
  async function importar(lugar: LugarDaImagem, arquivo: File) {
    const problema = conferirArquivo({ tipo: arquivo.type, tamanho: arquivo.size });
    if (problema) return setErroDaImagem({ lugar, texto: problema === "tipo" ? IMAGEM_DE_OUTRO_TIPO : IMAGEM_GRANDE });
    setPreparando((quantas) => quantas + 1);
    try {
      const copia = await copiar(arquivo, lugar);
      const url = URL.createObjectURL(copia);
      locais.current.push(url);
      const imagem: ImagemDoRascunho = { caminho: "", ...ENQUADRAMENTO_INICIAL, url, arquivo: copia };
      setErroDaImagem(null);
      mudar(lugar === "avatar" ? { avatar: "imagem", imagemDoAvatar: imagem } : { fundo: "imagem", imagemDoFundo: imagem });
    } catch {
      setErroDaImagem({ lugar, texto: IMAGEM_QUE_NAO_ABRE });
    } finally {
      setPreparando((quantas) => quantas - 1);
    }
  }

  function enquadrar(lugar: LugarDaImagem, enquadramento: Enquadramento) {
    const campo = CAMPO_DA_IMAGEM[lugar];
    setRascunho((deAgora) => (deAgora[campo] ? { ...deAgora, [campo]: { ...deAgora[campo], ...enquadramento } } : deAgora));
  }

  /** Tira a imagem das opções; se o cartão a usava, volta para a inicial ou para a fita virgem. Ela sai do app ao salvar. */
  function apagar(lugar: LugarDaImagem) {
    setErroDaImagem(null);
    if (lugar === "avatar") mudar({ imagemDoAvatar: null, ...(rascunho.avatar === "imagem" && { avatar: null }) });
    else mudar({ imagemDoFundo: null, ...(rascunho.fundo === "imagem" && { fundo: "fita" as const }) });
  }

  /** Envia as imagens que ainda estão só no aparelho e devolve o rascunho com os caminhos delas, ou null se não deu. */
  async function comAsImagensEnviadas(deAgora: RascunhoNaTela): Promise<RascunhoNaTela | null> {
    const pronto = { ...deAgora };
    for (const lugar of ["avatar", "fundo"] as const) {
      const campo = CAMPO_DA_IMAGEM[lugar];
      const imagem = pronto[campo];
      if (!imagem?.arquivo) continue;
      const caminho = await enviarCopia(lugar, imagem.arquivo).catch(() => null);
      if (!caminho) return null;
      pronto[campo] = { ...imagem, caminho, arquivo: undefined };
    }
    return pronto;
  }

  function mostrarErros(problemas: ErrosDoCartao) {
    setParte("Sobre");
    setErros(problemas);
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (salvando || preparando) return;
    setErro(null);
    const { problemas } = cartaoParaGuardar(rascunho);
    if (problemas) return mostrarErros(errosDoCartao(problemas));
    iniciar(async () => {
      const comImagens = await comAsImagensEnviadas(rascunho);
      if (!comImagens) {
        if (janela.current) setErro(ERRO_AO_ENVIAR_A_IMAGEM);
        else aoTerminar(ERRO_AO_ENVIAR_A_IMAGEM);
        return;
      }
      // Já enviadas, as imagens não vão de novo se a pessoa tentar outra vez.
      setRascunho(comImagens);
      const { imagemDoAvatar, imagemDoFundo, ...resto } = comImagens;
      const semOArquivo = (imagem: ImagemDoRascunho | null) => imagem && { caminho: imagem.caminho, x: imagem.x, y: imagem.y, zoom: imagem.zoom };
      const resposta: RespostaDoCartao = await salvar({ ...resto, imagemDoAvatar: semOArquivo(imagemDoAvatar), imagemDoFundo: semOArquivo(imagemDoFundo) }).catch(() => ({
        erro: ERRO_DO_CARTAO,
      }));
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
    irPara(PARTES[nova]);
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
            {PARTES.map((opcao) => {
              const temNovo = !abertas.includes(opcao) && novosDaAba(opcao).length > 0;
              return (
                <button
                  key={opcao}
                  type="button"
                  role="tab"
                  id={`${id}-${opcao}`}
                  aria-label={temNovo ? `${opcao}, com item novo` : undefined}
                  aria-selected={opcao === parte}
                  aria-controls={`${id}-painel`}
                  tabIndex={opcao === parte ? 0 : -1}
                  onClick={() => irPara(opcao)}
                >
                  {opcao}
                  {temNovo && <span className={estilos.temNovo} />}
                </button>
              );
            })}
          </div>
          {/* A chave faz cada parte começar do alto: no computador, o painel rola por dentro. */}
          <div key={parte} ref={campos} role="tabpanel" id={`${id}-painel`} aria-labelledby={`${id}-${parte}`} className={estilos.painel}>
            {parte === "Sobre" && <Sobre rascunho={rascunho} erros={erros} aoEscrever={escrever} />}
            {parte === "Avatar" && (
              <ImagemPropria
                lugar="avatar"
                imagem={rascunho.imagemDoAvatar}
                usando={rascunho.avatar === "imagem"}
                fotos={fotos}
                erro={erroDaImagem?.lugar === "avatar" ? erroDaImagem.texto : null}
                aoImportar={(arquivo) => void importar("avatar", arquivo)}
                aoEnquadrar={(enquadramento) => enquadrar("avatar", enquadramento)}
                aoApagar={() => apagar("avatar")}
              />
            )}
            {parte === "Avatar" && (
              <Opcoes nome="Avatar">
                {rascunho.imagemDoAvatar?.url && (
                  <Opcao grupo={`${id}-avatar`} nome="Sua imagem" marcada={rascunho.avatar === "imagem"} aoEscolher={() => mudar({ avatar: "imagem" })}>
                    <span className={estilos.redondo}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- a imagem está só no aparelho ou num endereço que expira. */}
                      <img src={rascunho.imagemDoAvatar.url} alt="" className={estilos.miolo} style={estiloDaImagem(rascunho.imagemDoAvatar)} />
                    </span>
                  </Opcao>
                )}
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
                {aGanhar("avatar").map((item) => (
                  <Opcao key={item.id} grupo={`${id}-avatar`} {...item} marcada={rascunho.avatar === item.id} aoEscolher={() => mudar({ avatar: item.id })}>
                    <span className={estilos.redondo}>
                      <DesenhoDoAvatar avatar={item.id} tamanho={28} />
                    </span>
                  </Opcao>
                ))}
              </Opcoes>
            )}
            {parte === "Fundo" && (
              <ImagemPropria
                lugar="fundo"
                imagem={rascunho.imagemDoFundo}
                usando={rascunho.fundo === "imagem"}
                fotos={fotos}
                erro={erroDaImagem?.lugar === "fundo" ? erroDaImagem.texto : null}
                aoImportar={(arquivo) => void importar("fundo", arquivo)}
                aoEnquadrar={(enquadramento) => enquadrar("fundo", enquadramento)}
                aoApagar={() => apagar("fundo")}
              />
            )}
            {parte === "Fundo" && (
              <Opcoes nome="Fundo" largas>
                {rascunho.imagemDoFundo?.url && (
                  <Opcao grupo={`${id}-fundo`} nome="Sua imagem" marcada={rascunho.fundo === "imagem"} aoEscolher={() => mudar({ fundo: "imagem" })}>
                    <span className={estilos.largo}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- a imagem está só no aparelho ou num endereço que expira. */}
                      <img src={rascunho.imagemDoFundo.url} alt="" className={estilos.miolo} style={estiloDaImagem(rascunho.imagemDoFundo)} />
                    </span>
                  </Opcao>
                )}
                {FUNDOS.map((fundo) => (
                  <Opcao key={fundo} grupo={`${id}-fundo`} nome={NOMES_DOS_FUNDOS[fundo]} marcada={rascunho.fundo === fundo} aoEscolher={() => mudar({ fundo })}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- os fundos já são WebP pequenos, feitos para o cartão. */}
                    <img src={`/cartao/${fundo}.webp`} alt="" decoding="async" className={estilos.largo} />
                  </Opcao>
                ))}
                {aGanhar("fundo").map((item) => (
                  <Opcao key={item.id} grupo={`${id}-fundo`} {...item} marcada={rascunho.fundo === item.id} aoEscolher={() => mudar({ fundo: item.id })}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- os fundos já são WebP pequenos, feitos para o cartão. */}
                    <img src={`/cartao/${item.id}.webp`} alt="" decoding="async" className={estilos.largo} />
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
                    <Retrato avatar={rascunho.avatar} imagem={rascunho.imagemDoAvatar} inicial={inicial} moldura={moldura} className={estilos.retrato} />
                  </Opcao>
                ))}
                {aGanhar("moldura").map((item) => (
                  <Opcao key={item.id} grupo={`${id}-moldura`} {...item} marcada={rascunho.moldura === item.id} aoEscolher={() => mudar({ moldura: item.id })}>
                    <Retrato avatar={rascunho.avatar} imagem={rascunho.imagemDoAvatar} inicial={inicial} moldura={item.id} className={estilos.retrato} />
                  </Opcao>
                ))}
              </Opcoes>
            )}
            {parte === "Título" && (
              <Opcoes nome="Título" emLista>
                <Opcao
                  grupo={`${id}-titulo`}
                  nome="O do meu nível"
                  legenda={xp === null ? "Muda quando você sobe de nível" : `${tituloDoNivel(calcularNivel(xp))}, e muda quando você sobe`}
                  marcada={rascunho.titulo === null}
                  aoEscolher={() => mudar({ titulo: null })}
                />
                {aGanhar("titulo").map((item) => (
                  <Opcao key={item.id} grupo={`${id}-titulo`} {...item} marcada={rascunho.titulo === item.id} aoEscolher={() => mudar({ titulo: item.id })} />
                ))}
              </Opcoes>
            )}
            {parte !== "Sobre" && !itens && <p className="campo-dica">{ERRO_AO_LER_OS_ITENS}</p>}
          </div>
          {erro && (
            <p role="alert" className="campo-erro m-0">
              {erro}
            </p>
          )}
          <div className={estilos.acoes}>
            <Botao type="submit" disabled={salvando || preparando > 0}>
              {salvando ? "Salvando…" : preparando ? "Preparando a imagem…" : "Salvar"}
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
function Sobre({ rascunho, erros, aoEscrever }: { rascunho: RascunhoNaTela; erros: ErrosDoCartao; aoEscrever: (campo: keyof ErrosDoCartao, texto: string) => void }) {
  const { texto, sobram } = biografiaDigitada(rascunho.biografia);
  return (
    <>
      <Linha rotulo="Nome" dica="Opcional. Aparece para quem encontra você em Amigos." erro={erros.nome}>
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

function Opcoes({ nome, largas = false, emLista = false, children }: { nome: string; largas?: boolean; emLista?: boolean; children: ReactNode }) {
  return (
    <fieldset className={estilos.opcoes} data-largas={largas || undefined} data-em-lista={emLista || undefined}>
      <legend className="sr-only">{nome}</legend>
      {children}
    </fieldset>
  );
}

type PropsDaOpcao = {
  grupo: string;
  nome: string;
  /** Os livres são de todos: não têm legenda e já são da pessoa. */
  ganho?: boolean;
  legenda?: string;
  /** Ganho e ainda não visto aqui. */
  novo?: boolean;
  marcada: boolean;
  aoEscolher: () => void;
  /** Um título não tem desenho. */
  children?: ReactNode;
};

/**
 * Um item para escolher: o desenho, o nome e a marca de escolhido. Um trancado aparece apagado, com o cadeado e o
 * que falta, e não dá para escolher. A cor nunca vai sozinha.
 */
function Opcao({ grupo, nome, ganho = true, legenda, novo = false, marcada, aoEscolher, children }: PropsDaOpcao) {
  // Uma frase só, para o leitor de tela dizer tudo: "Farol, trancado, Chegue ao nível 15".
  const porExtenso = [nome, novo && "novo", !ganho && "trancado", legenda].filter(Boolean).join(", ");
  const marca = (marcada || !ganho) && (
    <span aria-hidden="true" className={estilos.marca}>
      <Icone nome={ganho ? "certo" : "cadeado"} tamanho={14} />
    </span>
  );
  return (
    <label className={estilos.opcao} data-trancada={!ganho || undefined}>
      <input type="radio" name={grupo} aria-label={porExtenso} className="sr-only" checked={marcada} disabled={!ganho} onChange={aoEscolher} />
      {children && (
        <span aria-hidden="true" className={estilos.desenho}>
          <span className={estilos.arte}>{children}</span>
          {marca}
        </span>
      )}
      <span className={estilos.textos}>
        <strong>{nome}</strong>
        {novo && <span className={estilos.novo}>Novo</span>}
        {legenda && <span className={estilos.legenda}>{legenda.replace(" · ", "\u00a0· ")}</span>}
      </span>
      {!children && marca}
    </label>
  );
}
