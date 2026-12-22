import Image from "next/image";
import { useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Icone } from "@/components/Icone";
import { Foto } from "./Obras";
import { nome, type Comunidade, type Pessoa } from "./tipos";
import { type Enviar } from "./Publicacao";
import c from "./Descoberta.module.css";
import n from "./Notificacoes.module.css";
import css from "./Social.module.css";

export function Convite({ eu, ver }: { eu: Pessoa; ver: () => void }) {
  const [estado, mudar] = useState<"copiado" | "manual" | null>(null);
  const campo = useRef<HTMLInputElement>(null);
  // Só montado depois de a pessoa tocar em Convidar amigos.
  const link = new URL("/inicio/amigos/convite/" + encodeURIComponent(eu.chave), window.location.origin).href;
  const nativo = typeof navigator.share === "function";
  async function copiar() {
    try {
      await navigator.clipboard.writeText(link);
      mudar("copiado");
    } catch {
      mudar("manual");
      requestAnimationFrame(() => { campo.current?.focus(); campo.current?.select(); });
    }
  }
  async function compartilhar() {
    try {
      await navigator.share({ title: "Quest Log", text: "Vamos acompanhar nossas próximas histórias no Quest Log?", url: link });
    } catch (erro) {
      if (!(erro instanceof Error && erro.name === "AbortError")) await copiar();
    }
  }
  return <div className={[c.convite, c.rolar, n.rolar].join(" ")}>
    <div className={c.cartaz}>
      <div className={c.faixa} />
      <Image width={112} height={36} unoptimized src="/logo-barra.svg" alt="Quest Log" />
      <div className={c.codigo}>
        <QRCodeSVG value={link} size={196} level="M" marginSize={4} bgColor="#f4ebd0" fgColor="#08060d" title={"Convite de @" + eu.usuario} />
      </div>
      <strong>@{eu.usuario}</strong>
    </div>
    <p>Aponte a câmera para o QR Code ou envie o link. Você decide se aceita cada pedido.</p>
    <div className={c.acoes}>
      <button aria-label={estado === "copiado" ? "Link copiado" : "Copiar link"} className={nativo ? "botao botao-secundario" : "botao botao-principal"} onClick={copiar}>
        <Icone nome={estado === "copiado" ? "certo" : "copiar"} tamanho={17} />
        <span aria-live="polite">{estado === "copiado" ? "Link copiado" : "Copiar link"}</span>
      </button>
      {nativo && <button className="botao botao-principal" onClick={compartilhar}>
        <Icone nome="compartilhar" tamanho={17} />Compartilhar
      </button>}
    </div>
    {estado === "manual" && <label>Selecione e copie o link
      <input className={css.campo} ref={campo} readOnly value={link} onFocus={(e) => e.currentTarget.select()} />
    </label>}
    <button className={n.linkN + " " + c.link} onClick={ver}>Ver como o convite chega <Icone nome="avancar" tamanho={16} /></button>
  </div>;
}

export function Receber({ autor, eu, dados, enviar, ocupado, voltar }: {
  autor: Pessoa; eu: Pessoa; dados: Comunidade; enviar: Enviar; ocupado: boolean; voltar: () => void;
}) {
  const alvo = autor.chave;
  const jaAmigos = dados.amigos.some((p) => p.chave === alvo);
  const recebido = dados.pedidos.some((p) => p.chave === alvo);
  const enviado = dados.solicitados.some((p) => p.chave === alvo);
  const previa = eu.chave === alvo;
  const titulo = jaAmigos ? "Vocês já são amigos!" : enviado ? "Pedido enviado"
    : nome(autor) + (recebido ? " quer ser seu amigo" : " convidou você para o Quest Log");
  return <div className={[n.rolar, c.rolar, c.convite, c.visitante].join(" ")}>
    <div className={c.dupla}>
      <Foto pessoa={autor} tamanho={76} />
      {!previa && <><Icone nome="mais" tamanho={20} /><Foto pessoa={eu} tamanho={76} /></>}
    </div>
    <strong>{titulo}</strong><span>@{autor.usuario}</span>
    <p>{jaAmigos ? "Vocês já podem acompanhar as novas atividades compartilhadas."
      : enviado ? "Seu pedido está aguardando o aceite de " + nome(autor) + "."
      : "Depois do aceite, vocês podem acompanhar as atividades que cada um decidir compartilhar."}</p>
    {previa || jaAmigos ? <button className="botao botao-secundario" onClick={voltar}>{previa ? "Voltar ao meu convite" : "Ver amigos"}</button>
      : <button className={enviado ? "botao botao-secundario" : "botao botao-principal"} disabled={ocupado}
        onClick={() => enviar({ tipo: recebido ? "aceitar" : enviado ? "cancelar" : "pedir", alvo })}>
        <Icone nome={enviado ? "fechar" : recebido ? "certo" : "mais"} tamanho={16} />
        {recebido ? "Aceitar pedido" : enviado ? "Cancelar pedido" : "Enviar pedido"}
      </button>}
  </div>;
}
