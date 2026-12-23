import type { ReactNode } from "react";
import { estiloDaImagem } from "@/components/estiloDaImagem";
import { Retrato } from "@/components/Retrato";
import { useImagemQueAbre } from "@/components/useImagemQueAbre";
import { inicialDaConta } from "@/domain/conta/nome";
import { tituloDoCartao, type Fundo, type Titulo } from "@/domain/conta/vestir";
import type { CartaoNaTela, ImagemNaTela } from "@/lib/conta/imagens";
import { progressoNoNivel } from "@/domain/progressao/nivel";
import estilos from "./Cartao.module.css";

export type PropsDoCartao = {
  cartao: CartaoNaTela;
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
      <Cena fundo={cartao.fundo} imagem={cartao.imagemDoFundo} />
      {editar && <div className={estilos.editar}>{editar}</div>}
      <div className={estilos.dentro}>
        <Retrato
          avatar={cartao.avatar}
          imagem={cartao.imagemDoAvatar}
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
          <Nivel xp={xp} escolhido={cartao.titulo} />
        )}
      </div>
    </section>
  );
}

/**
 * O fundo do cartão, com as linhas de varredura e a sombra que seguram o texto. Uma imagem própria ganha as
 * mesmas linhas e a mesma sombra, e fica um pouco mais escura: assim, até uma foto clara deixa o nome legível.
 */
function Cena({ fundo, imagem }: { fundo: Fundo | "imagem"; imagem: ImagemNaTela | null }) {
  const { abre, ref, onError } = useImagemQueAbre(imagem?.url);
  const propria = fundo === "imagem" && abre && imagem ? imagem : null;
  const comum = fundo === "imagem" ? "fita" : fundo;
  return (
    <span aria-hidden="true" className={estilos.cena} data-fundo={propria ? "imagem" : comum}>
      {propria ? (
        // A imagem é privada, com um endereço que expira ou que confere quem pede: o otimizador do Next não serve aqui.
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={ref} onError={onError} src={propria.url} alt="" decoding="async" draggable={false} style={estiloDaImagem(propria)} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- os fundos já são WebP pequenos, feitos para o cartão.
        <img src={`/cartao/${comum}.webp`} alt="" decoding="async" />
      )}
    </span>
  );
}

/** O nível, o título escolhido ou o do nível, e o XP, com a barra até o próximo. */
function Nivel({ xp, escolhido }: { xp: number; escolhido: Titulo | null }) {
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
          <strong>{tituloDoCartao(escolhido, nivel)}</strong>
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
