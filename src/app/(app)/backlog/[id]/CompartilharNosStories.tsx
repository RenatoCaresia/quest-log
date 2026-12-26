"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ambienteDoNavegador, ERRO_DO_CARD, podeCompartilhar, prepararCard, type Ambiente } from "@/lib/story/compartilhar";
import { LIMITE_DA_FRASE, normalizarFrase } from "@/lib/story/frase";
import estilos from "./CompartilharNosStories.module.css";
import daFicha from "./Ficha.module.css";

type Item = { idNaFonte: string; titulo: string; nota: number | null };

function IconeCompartilhar() {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 15V3m-5 5 5-5 5 5M5 12H4v8h16v-8h-1" />
    </svg>
  );
}

export function CompartilharNosStories({ ambiente = ambienteDoNavegador, ...item }: Item & { ambiente?: () => Ambiente }) {
  const [aberto, setAberto] = useState<Ambiente | null>(null);
  return (
    <div className={`flex flex-col items-start ${daFicha.compartilhar}`}>
      <button type="button" className="botao botao-secundario" aria-haspopup="dialog" onClick={() => setAberto(ambiente())}>
        <IconeCompartilhar />
        Compartilhar
      </button>
      {aberto && <Painel {...item} ambiente={aberto} aoFechar={() => setAberto(null)} />}
    </div>
  );
}

function Painel({ idNaFonte, titulo, nota, ambiente, aoFechar }: Item & { ambiente: Ambiente; aoFechar: () => void }) {
  const janela = useRef<HTMLDialogElement>(null);
  const cabecalho = useId();
  const campo = useId();
  const [texto, setTexto] = useState("");
  const frase = normalizarFrase(texto);

  useEffect(() => {
    const dialogo = janela.current;
    if (dialogo && !dialogo.open) dialogo.showModal();
  }, []);

  return (
    <dialog
      ref={janela}
      className={estilos.janela}
      aria-labelledby={cabecalho}
      onClose={aoFechar}
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) janela.current?.close();
      }}
    >
      <div className={estilos.painel}>
        <header className={estilos.topo}>
          <h2 id={cabecalho} className="m-0 text-subtitulo font-bold">Compartilhar</h2>
          <button type="button" onClick={() => janela.current?.close()} aria-label="Fechar">
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
              <path d="m4 4 12 12M16 4 4 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        <div className={estilos.campo}>
          <label htmlFor={campo}>Frase (opcional)</label>
          <div>
            {texto && <button type="button" aria-label="Limpar frase" onClick={() => setTexto("")}>Limpar</button>}
            <span id={campo + "-contador"}>{texto.length}/{LIMITE_DA_FRASE}</span>
          </div>
          <textarea
            id={campo}
            rows={2}
            autoComplete="off"
            placeholder="O que ficou com você?"
            value={texto}
            aria-describedby={campo + "-contador"}
            maxLength={LIMITE_DA_FRASE}
            onChange={(evento) => setTexto(evento.target.value)}
          />
        </div>
        {/* Só a imagem e suas ações recomeçam. O campo mantém o foco e a frase enquanto a nota é gravada. */}
        <Previa key={JSON.stringify([idNaFonte, titulo, nota, frase])} idNaFonte={idNaFonte} titulo={titulo} ambiente={ambiente} frase={frase} />
      </div>
    </dialog>
  );
}

type Imagem = { arquivo: File; url: string };
type Pedido = Pick<Item, "idNaFonte" | "titulo"> & { ambiente: Ambiente; frase: string };

function Previa({ idNaFonte, titulo, ambiente, frase }: Pedido) {
  const [imagem, setImagem] = useState<Imagem | null>(null);
  const [falha, setFalha] = useState(false);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    const controle = new AbortController();
    let url: string | undefined;
    async function preparar() {
      try {
        const arquivo = await prepararCard(idNaFonte, titulo, frase, ambiente, controle.signal);
        if (controle.signal.aborted) return;
        url = URL.createObjectURL(arquivo);
        setImagem({ arquivo, url });
      } catch {
        if (!controle.signal.aborted) setFalha(true);
      }
    }
    // Espera uma pausa na digitação. Abrir ou limpar a frase prepara a imagem imediatamente.
    const tempo = setTimeout(preparar, frase && !tentativa ? 350 : 0);
    return () => {
      clearTimeout(tempo);
      controle.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [idNaFonte, titulo, frase, ambiente, tentativa]);

  function repetir() {
    setImagem(null);
    setFalha(false);
    setTentativa(tentativa + 1);
  }

  return (
    <>
      <div className={estilos.quadro}>
        {falha ? (
          <p role="alert">{ERRO_DO_CARD}</p>
        ) : imagem ? (
          // eslint-disable-next-line @next/next/no-img-element -- a URL é do mesmo arquivo entregue ao menu.
          <img src={imagem.url} alt={`Prévia de ${titulo}`} width={1080} height={1920} onError={() => setFalha(true)} />
        ) : (
          <p role="status">Preparando imagem…</p>
        )}
      </div>
      <div className={estilos.acoes}>
        {falha ? (
          <button type="button" className="botao botao-secundario" onClick={repetir}>Tentar novamente</button>
        ) : imagem && <Acoes imagem={imagem} ambiente={ambiente} />}
        <div className={estilos.segundas}>
          {imagem && !falha && <a href={imagem.url} download={imagem.arquivo.name}>Salvar imagem</a>}
          <LinkDaFicha idNaFonte={idNaFonte} titulo={titulo} ambiente={ambiente} />
        </div>
      </div>
    </>
  );
}

/** Quem fecha o menu do aparelho não errou. Alguns navegadores entregam a DOMException de outro contexto, sem herdar de Error. */
function cancelou(causa: unknown) {
  return !!causa && typeof causa === "object" && "name" in causa && causa.name === "AbortError";
}

/** O link público da obra, na mesma janela da imagem: a ficha concluída tem um "Compartilhar" só. */
function LinkDaFicha({ idNaFonte, titulo, ambiente }: Omit<Pedido, "frase">) {
  const envia = ambiente.noToque === true && typeof ambiente.navegador.share === "function";
  const [copiado, setCopiado] = useState(false);
  const [erro, setErro] = useState("");

  async function entregar() {
    const url = new URL("/obra/" + encodeURIComponent(idNaFonte), window.location.origin).toString();
    setErro("");
    setCopiado(false);
    try {
      if (envia) await ambiente.navegador.share!({ title: titulo, url });
      else {
        await ambiente.copiarTexto!(url);
        setCopiado(true);
      }
    } catch (causa) {
      if (!cancelou(causa)) setErro(`Copie o link daqui: ${url}`);
    }
  }

  return (
    <>
      <button type="button" className={estilos.link} onClick={entregar}>{envia ? "Enviar link" : copiado ? "Link copiado" : "Copiar link"}</button>
      {copiado && <span role="status" className="sr-only">Link copiado.</span>}
      {erro && <p role="alert">{erro}</p>}
    </>
  );
}

function Acoes({ imagem: { arquivo }, ambiente }: { imagem: Imagem; ambiente: Ambiente }) {
  const enviar = podeCompartilhar(arquivo, ambiente);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [copiado, setCopiado] = useState(false);

  async function entregar() {
    if (ocupado) return;
    setOcupado(true);
    setErro("");
    setCopiado(false);
    try {
      // A ativação do toque precisa estar viva. Nada assíncrono antes de share ou write.
      if (enviar) await ambiente.navegador.share!({ files: [arquivo] });
      else if (ambiente.copiar) {
        await ambiente.copiar(arquivo);
        setCopiado(true);
      }
    } catch (causa) {
      if (cancelou(causa)) return;
      setErro(enviar ? "Não foi possível abrir o menu. Tente novamente." : "Não foi possível copiar a imagem.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <>
      {erro && <p role="alert">{erro}</p>}
      {(enviar || ambiente.copiar) && (
        <button type="button" className="botao botao-principal" disabled={ocupado} onClick={entregar}>
          {enviar ? <><IconeCompartilhar />Compartilhar com…</> : "Copiar imagem"}
        </button>
      )}
      {copiado && <span role="status" className="sr-only">Imagem copiada.</span>}
    </>
  );
}
