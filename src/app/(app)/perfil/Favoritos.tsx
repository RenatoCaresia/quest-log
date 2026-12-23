"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { Icone } from "@/components/Icone";
import { IconeDaMidia } from "@/components/IconeDaMidia";
import { conviteDosFavoritos, escolher, levar, LUGARES_DOS_FAVORITOS, lugarDito, tirar } from "@/domain/perfil/favoritos";
import type { ObraDoPerfil } from "@/lib/perfil/favoritos";
import { INFO_DAS_MIDIAS } from "../busca/midias";
import { guardarFavoritos } from "./acoes";
import { CapaDoFavorito, daMidia } from "./CapaDoFavorito";
import { EscolherFavorito } from "./EscolherFavorito";
import estilos from "./Favoritos.module.css";
import { CONVITE_DOS_FAVORITOS, ERRO_DOS_FAVORITOS } from "./mensagens";

type Gesto = { id: string; dx: number; dy: number; centros: { x: number; y: number }[]; lista: string[]; antes: string[] };

/**
 * "Meus favoritos" (QL-13): seis lugares numa prateleira acesa, na ordem que a pessoa deu. Fora do "Arrumar",
 * cada capa abre a ficha. No "Arrumar", as capas se arrastam com o dedo ou o mouse, as setas mudam o lugar
 * pelo teclado, e o X tira. Cada mudança aparece na hora e grava a lista inteira; se o banco recusar, a
 * prateleira volta a como estava, com o aviso. Critérios em docs/features/ql-13-perfil.feature, fatia 2.
 */
export function Favoritos({
  favoritos,
  obras,
  amigosVeem = false,
  guardar = guardarFavoritos,
}: {
  favoritos: ObraDoPerfil[];
  obras: ObraDoPerfil[];
  /** A pessoa tem algum amigo e mostra os favoritos a ele (23/12/2026). */
  amigosVeem?: boolean;
  guardar?: typeof guardarFavoritos;
}) {
  const [ids, setIds] = useState(() => favoritos.map((obra) => obra.id));
  const [arrumando, setArrumando] = useState(false);
  const [escolhendo, setEscolhendo] = useState(false);
  const [levando, setLevando] = useState<{ id: string; x: number; y: number } | null>(null);
  const [dito, dizer] = useState("");
  const [aviso, setAviso] = useState<{ texto: string } | null>(null);
  const porId = useMemo(() => new Map([...obras, ...favoritos].map((obra) => [obra.id, obra])), [obras, favoritos]);

  const lista = useRef<HTMLUListElement>(null);
  const botaoDeArrumar = useRef<HTMLButtonElement>(null);
  const convite = useRef<HTMLButtonElement>(null);
  const gesto = useRef<Gesto | null>(null);
  const posicoes = useRef(new Map<string, { x: number; y: number }>());
  // A lista que o banco já tem, a que a tela mostra e se uma gravação está a caminho.
  const confirmada = useRef(ids);
  const desejada = useRef(ids);
  const enviando = useRef(false);

  // Quem não está no dedo desliza até o lugar novo.
  useLayoutEffect(() => {
    const agora = new Map<string, { x: number; y: number }>();
    const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (const elemento of lista.current?.querySelectorAll<HTMLElement>("[data-favorito]") ?? []) {
      const id = elemento.dataset.favorito!;
      const lugar = { x: elemento.offsetLeft, y: elemento.offsetTop };
      const antes = posicoes.current.get(id);
      agora.set(id, lugar);
      if (antes && !calmo && gesto.current?.id !== id && (antes.x !== lugar.x || antes.y !== lugar.y)) {
        elemento.firstElementChild?.animate(
          [{ transform: `translate(${antes.x - lugar.x}px, ${antes.y - lugar.y}px)` }, { transform: "none" }],
          { duration: 190, easing: "cubic-bezier(.2,.8,.3,1)" },
        );
      }
    }
    posicoes.current = agora;
  }, [ids]);

  useEffect(() => {
    if (!aviso) return;
    const espera = setTimeout(() => setAviso(null), 5000);
    return () => clearTimeout(espera);
  }, [aviso]);

  /** Grava a última lista pedida, uma de cada vez. Se uma falhar, a tela volta à última que o banco tem. */
  async function enviar() {
    if (enviando.current) return;
    enviando.current = true;
    while (desejada.current !== confirmada.current) {
      const pedida = desejada.current;
      const resposta = await guardar(pedida).catch(() => ({ erro: ERRO_DOS_FAVORITOS }));
      if ("erro" in resposta) {
        desejada.current = confirmada.current;
        setIds(confirmada.current);
        dizer("");
        setAviso({ texto: resposta.erro });
        break;
      }
      confirmada.current = pedida;
    }
    enviando.current = false;
  }

  function mudar(nova: string[], oQueDizer: string) {
    desejada.current = nova;
    setIds(nova);
    setAviso(null);
    dizer(oQueDizer);
    void enviar();
  }

  const titulo = (id: string) => porId.get(id)?.titulo ?? "";

  /** Depois de a lista mudar, o foco vai para o que o seletor achar, se ainda existir. */
  function focarDepois(seletor: string, reserva?: HTMLElement | null) {
    requestAnimationFrame(() => (lista.current?.querySelector<HTMLElement>(seletor) ?? reserva)?.focus());
  }

  function levarPelaSeta(id: string, para: number) {
    const nova = levar(ids, id, para);
    mudar(nova, lugarDito(titulo(id), para, nova.length));
    // Na ponta, a seta que apontava para fora fica desligada: o foco passa para a outra.
    const seta = para === 0 ? "direita" : para === nova.length - 1 ? "esquerda" : null;
    if (seta) focarDepois(`[data-favorito="${id}"] [data-seta="${seta}"]`);
  }

  function pegar(evento: PointerEvent<HTMLElement>, id: string) {
    if (evento.button !== 0) return;
    const centros = [...(lista.current?.querySelectorAll<HTMLElement>("[data-favorito]") ?? [])].map((elemento) => {
      const caixa = elemento.getBoundingClientRect();
      return { x: caixa.x + caixa.width / 2, y: caixa.y + caixa.height / 2 };
    });
    const meu = centros[ids.indexOf(id)];
    if (!meu) return;
    gesto.current = { id, dx: evento.clientX - meu.x, dy: evento.clientY - meu.y, centros, lista: ids, antes: ids };
    evento.currentTarget.setPointerCapture(evento.pointerId);
    setLevando({ id, x: 0, y: 0 });
  }

  function arrastar(evento: PointerEvent<HTMLElement>) {
    const atual = gesto.current;
    if (!atual) return;
    const x = evento.clientX - atual.dx;
    const y = evento.clientY - atual.dy;
    const distancia = (centro: { x: number; y: number }) => Math.hypot(centro.x - x, centro.y - y);
    let perto = 0;
    atual.centros.forEach((centro, posicao) => {
      if (distancia(centro) < distancia(atual.centros[perto])) perto = posicao;
    });
    if (perto !== atual.lista.indexOf(atual.id)) {
      atual.lista = levar(atual.lista, atual.id, perto);
      setIds(atual.lista);
    }
    setLevando({ id: atual.id, x: x - atual.centros[perto].x, y: y - atual.centros[perto].y });
  }

  function soltar() {
    const atual = gesto.current;
    gesto.current = null;
    setLevando(null);
    if (!atual || atual.lista === atual.antes) return;
    mudar(atual.lista, lugarDito(titulo(atual.id), atual.lista.indexOf(atual.id), atual.lista.length));
  }

  const vazios = LUGARES_DOS_FAVORITOS - ids.length;
  // Sem nenhum favorito, não há o que arrumar.
  const emArrumo = arrumando && ids.length > 0;
  const textoDoConvite = conviteDosFavoritos(ids.length);

  return (
    <section aria-labelledby="meus-favoritos" className="chegou flex flex-col gap-4">
      <div className={estilos.cabecalho}>
        <h2 id="meus-favoritos" className="m-0 text-rotulo font-bold tracking-[3px] text-texto-2 uppercase">
          Meus favoritos
        </h2>
        {ids.length > 0 && (
          <button ref={botaoDeArrumar} type="button" className={estilos.arrumarOuPronto} onClick={() => setArrumando(!emArrumo)}>
            {emArrumo ? "Pronto" : "Arrumar"}
          </button>
        )}
      </div>
      <div className={estilos.vitrine} data-arrumando={emArrumo || undefined}>
        <ul ref={lista} className={estilos.capas}>
          {ids.map((id, posicao) => {
            const obra = porId.get(id);
            if (!obra) return null;
            const midia = INFO_DAS_MIDIAS[obra.midia].nome;
            return (
              <li key={id} data-favorito={id} style={daMidia(obra)} data-levando={levando?.id === id || undefined}>
                {emArrumo ? (
                  <span
                    className={estilos.capaDeArrumar}
                    style={levando?.id === id ? { transform: `translate(${levando.x}px, ${levando.y}px) rotate(-2deg) scale(1.05)` } : undefined}
                    onPointerDown={(evento) => pegar(evento, id)}
                    onPointerMove={arrastar}
                    onPointerUp={soltar}
                    onPointerCancel={soltar}
                  >
                    <CapaDoFavorito obra={obra} />
                  </span>
                ) : (
                  <Link href={`/backlog/${obra.idNaFonte}?de=perfil`} className={estilos.capaDaVitrine}>
                    <CapaDoFavorito obra={obra} />
                    <span className="sr-only">
                      {obra.titulo}, {midia}
                    </span>
                  </Link>
                )}
                {emArrumo && (
                  <button
                    type="button"
                    className={estilos.tirar}
                    onClick={() => {
                      mudar(tirar(ids, id), `${obra.titulo} saiu dos favoritos.`);
                      requestAnimationFrame(() => (botaoDeArrumar.current ?? convite.current)?.focus());
                    }}
                  >
                    <span>
                      <Icone nome="fechar" tamanho={16} />
                    </span>
                    <span className="sr-only">Tirar {obra.titulo} dos favoritos</span>
                  </button>
                )}
                <span className={estilos.tabua} aria-hidden="true" />
                {emArrumo ? (
                  <span className={estilos.setas}>
                    <button type="button" data-seta="esquerda" disabled={posicao === 0} onClick={() => levarPelaSeta(id, posicao - 1)}>
                      <Icone nome="avancar" tamanho={18} className={estilos.virada} />
                      <span className="sr-only">Levar {obra.titulo} para a esquerda</span>
                    </button>
                    <button
                      type="button"
                      data-seta="direita"
                      disabled={posicao === ids.length - 1}
                      onClick={() => levarPelaSeta(id, posicao + 1)}
                    >
                      <Icone nome="avancar" tamanho={18} />
                      <span className="sr-only">Levar {obra.titulo} para a direita</span>
                    </button>
                  </span>
                ) : (
                  <span aria-hidden="true" className={estilos.etiqueta}>
                    <IconeDaMidia midia={obra.midia} tamanho={16} />
                    <span>{obra.titulo}</span>
                  </span>
                )}
              </li>
            );
          })}
          {Array.from({ length: vazios }, (_, posicao) => (
            <li key={`vazio-${posicao}`} className={estilos.lugarVazio}>
              {posicao === 0 && textoDoConvite ? (
                <button ref={convite} type="button" className={estilos.escolherUm} onClick={() => setEscolhendo(true)}>
                  <Icone nome="mais" tamanho={28} />
                  <span>{textoDoConvite}</span>
                </button>
              ) : (
                <span className={estilos.tracejado} aria-hidden="true" />
              )}
              <span className={estilos.tabua} aria-hidden="true" />
            </li>
          ))}
        </ul>
        {ids.length === 0 && <p className={estilos.legenda}>{CONVITE_DOS_FAVORITOS}</p>}
        {emArrumo && ids.length > 1 && <p className={estilos.legenda}>Arraste as capas ou use as setas para mudar a ordem.</p>}
      </div>
      {amigosVeem && ids.length > 0 && (
        <p className={estilos.quemVe}>
          Seus amigos veem esta prateleira. <Link href="/inicio/amigos?janela=privacidade">Privacidade</Link>
        </p>
      )}
      <p role="status" className="sr-only">
        {dito}
      </p>
      {aviso && (
        <div role="alert" className="aviso-do-backlog-lugar">
          <div className="aviso-do-backlog">
            <Icone nome="alerta" />
            <span>{aviso.texto}</span>
          </div>
        </div>
      )}
      {escolhendo && (
        <EscolherFavorito
          obras={obras}
          escolhidas={ids}
          aoEscolher={(id) => mudar(escolher(ids, id), `${titulo(id)} entrou nos favoritos.`)}
          aoFechar={() => {
            setEscolhendo(false);
            requestAnimationFrame(() => (convite.current ?? botaoDeArrumar.current)?.focus());
          }}
        />
      )}
    </section>
  );
}
