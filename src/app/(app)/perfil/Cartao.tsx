import type { ReactNode } from "react";
import { Retrato } from "@/components/Retrato";
import type { Cartao as DadosDoCartao } from "@/domain/conta/cartao";
import { inicialDaConta } from "@/domain/conta/nome";
import type { Fundo } from "@/domain/conta/vestir";
import { progressoNoNivel, tituloDoNivel } from "@/domain/progressao/nivel";
import estilos from "./Cartao.module.css";

export type PropsDoCartao = {
  cartao: DadosDoCartao;
  inicialDoEmail: string;
  /** "3 de março de 2024" ou "hoje". null se o servidor não respondeu. */
  desde: string | null;
  xp: number | null;
};

const numero = (valor: number) => valor.toLocaleString("pt-BR");

/**
 * O cartão de identidade (QL-13): a cena no fundo, o retrato, quem é a pessoa e o nível dela. O mesmo
 * desenho serve ao Perfil e à prévia de "Editar perfil". Critérios em docs/features/ql-13-perfil.feature.
 */
export function Cartao({
  cartao,
  inicialDoEmail,
  desde,
  xp,
  previa = false,
  editar,
  convite,
}: PropsDoCartao & {
  previa?: boolean;
  /** O botão "Editar perfil". */
  editar?: ReactNode;
  /** O que aparece no lugar da biografia de quem ainda não escreveu uma. */
  convite?: ReactNode;
}) {
  const Nome = previa ? "p" : "h1";
  return (
    <section aria-label={previa ? "Prévia do cartão" : "Cartão de identidade"} className={estilos.cartao} data-previa={previa || undefined}>
      <Cena fundo={cartao.fundo} />
      {editar && <div className={estilos.editar}>{editar}</div>}
      <div className={estilos.dentro}>
        <Retrato
          avatar={cartao.avatar}
          inicial={inicialDaConta({ nome: cartao.nome, email: inicialDoEmail })}
          moldura={cartao.moldura}
          className={estilos.retrato}
        />
        <div className={estilos.quem}>
          <Nome className={estilos.nome}>{cartao.nome ?? "Seu perfil"}</Nome>
          {cartao.usuario && <p className={estilos.usuario}>@{cartao.usuario}</p>}
          {cartao.biografia ? <p className={estilos.biografia}>{cartao.biografia}</p> : convite}
          {desde && <p className={estilos.desde}>No Quest Log desde {desde}</p>}
        </div>
        {xp === null ? (
          <p role="alert" className="aviso-da-busca m-0">
            Não deu para abrir o seu nível agora. Recarregue a página.
          </p>
        ) : (
          <Nivel xp={xp} />
        )}
      </div>
    </section>
  );
}

/** O fundo do cartão, com as linhas de varredura e a sombra que seguram o texto. */
function Cena({ fundo }: { fundo: Fundo }) {
  return (
    <span aria-hidden="true" className={estilos.cena} data-fundo={fundo}>
      {/* eslint-disable-next-line @next/next/no-img-element -- os fundos já são WebP pequenos, feitos para o cartão. */}
      <img src={`/cartao/${fundo}.webp`} alt="" decoding="async" />
    </span>
  );
}

/** O nível, o título e o XP, com a barra até o próximo. */
function Nivel({ xp }: { xp: number }) {
  const { nivel, xpNoNivel, xpDoNivel } = progressoNoNivel(xp);
  const falta = numero(xpDoNivel - xpNoNivel);
  return (
    <div className={estilos.nivel}>
      <div className={estilos.selo}>
        <span aria-hidden="true" className={estilos.numero}>
          {nivel}
        </span>
        <p className={estilos.titulo}>
          <span className="sr-only">Nível {nivel}, </span>
          <strong>{tituloDoNivel(nivel)}</strong>
          <span className="sr-only">, </span>
          <span>{numero(xp)} XP no total</span>
        </p>
      </div>
      <div
        role="progressbar"
        aria-label={`XP até o nível ${nivel + 1}`}
        aria-valuemin={0}
        aria-valuemax={xpDoNivel}
        aria-valuenow={xpNoNivel}
        aria-valuetext={`Faltam ${falta} XP para o nível ${nivel + 1}`}
        className={estilos.barra}
      >
        <div style={{ width: `${Math.floor((xpNoNivel * 100) / xpDoNivel)}%` }} />
      </div>
      <p aria-hidden="true" className={estilos.falta}>
        Faltam <strong>{falta} XP</strong> para o nível {nivel + 1}
      </p>
    </div>
  );
}
