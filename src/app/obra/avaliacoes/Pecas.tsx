import { useState, useEffect, useRef, useId, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Icone as I } from "@/components/Icone";
import type { NomeDoIcone } from "@/lib/icones";
import { Estrelas } from "@/app/(app)/backlog/Estrelas";
import type { Linha, Autor } from "./tipos";
import { Retrato } from "@/components/Retrato";
export const num = (n: number) => n.toLocaleString("pt-BR"),
  dec = (n: number) => n.toFixed(1).replace(".", ",");
export function Star({ n = 10, size = 16 }) {
  return (
    <span className="stars" role="img" aria-label={num(n / 2) + " de 5 estrelas"}>
      <Estrelas nota={n} tamanho={size} />
    </span>
  );
}
export function Icon({
  i,
  label,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { i?: NomeDoIcone; label: string }) {
  return (
    <button type="button" className="icon" aria-label={label} title={label} {...rest}>
      {i ? <I nome={i} tamanho={18} /> : children}
    </button>
  );
}
export function Heart({ on, small }: { on: boolean; small?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width={small ? 18 : 29}
      height={small ? 18 : 29}
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinejoin="round"
      fill={on ? "currentColor" : "none"}
      style={{ color: on ? "#ff5c80" : undefined }}
    >
      <path d="M12 21 3.7 13C-2 6.5 6 0 12 6.5 18 0 26 6.5 20.3 13Z" />
    </svg>
  );
}
export function Pen() {
  return (
    <svg
      width="17"
      height="17"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2.5"
      viewBox="0 0 24 24"
    >
      <path d="m4 15 12-12q1-1 2 0l3 3q1 1 0 2L9 20l-6 1zM14 5l5 5M14 21h7" />
    </svg>
  );
}

export function Selector({ rating, rate }: { rating: number; rate: (n: number) => void }) {
  const [over, point] = useState<number | null>(null);
  return (
    <div>
      <div className="selrow">
        <div className="choice" onMouseLeave={() => point(null)}>
          <Star n={over ?? rating} size={36} />
          <div className="picks">
            {Array.from({ length: 10 }, (_, i) => (
              <button
                key={i}
                type="button"
                aria-label={num((i + 1) / 2) + " de 5"}
                aria-pressed={rating === i + 1}
                onPointerMove={(e) => e.pointerType === "mouse" && point(i + 1)}
                onClick={() => {
                  rate(i + 1);
                  point(null);
                }}
              />
            ))}
          </div>
        </div>
        <strong className="score">{over || rating ? dec((over || rating) / 2) : "—"}</strong>
        {!!rating && <Icon i="fechar" label="Remover nota" onClick={() => rate(0)} />}
      </div>
      <small>Toque na metade esquerda da estrela para dar meia nota.</small>
    </div>
  );
}

export function Janela({
  title,
  back,
  exit,
  children,
  toast,
}: {
  title: string;
  back?: () => void;
  exit: () => void;
  children: ReactNode;
  toast: string;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    label = useId();
  useEffect(() => {
    const box = ref.current!;
    box.showModal();
    box.querySelector("h2")?.focus({ preventScroll: true });
    return () => box.close();
  }, []);
  return (
    <dialog
      className="folha-mostrar janela-de-criar popup"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        exit();
      }}
      onClick={(e) => {
        if (e.target === ref.current) exit();
      }}
      aria-labelledby={label}
    >
      <div className="folha-mostrar-conteudo">
        <div className="line topwin">
          {back && (
            <Icon label="Voltar" onClick={back}>
              <span className="left">
                <I nome="avancar" />
              </span>
            </Icon>
          )}
          <h2 id={label} tabIndex={-1}>
            {title}
          </h2>
          <Icon i="fechar" label="Fechar" onClick={exit} />
        </div>
        {children}
        {toast && (
          <div className="toast" role="status">
            {toast}
          </div>
        )}
      </div>
    </dialog>
  );
}

export function Mensagem({ post, reply = false }: { post: Linha; reply?: boolean }) {
  const [show, toggle] = useState(false),
    [full, more] = useState(false);
  if (!post.texto) return null;
  if (post.spoiler && !show)
    return (
      <button className="spoiler" onClick={() => toggle(true)}>
        <I nome="alerta" tamanho={16} />
        Mostrar spoiler
      </button>
    );
  return (
    <div className={reply ? "replyText" : "message"}>
      <p>{!full && post.texto.length > 400 ? post.texto.slice(0, 390) + "…" : post.texto}</p>
      {post.texto.length > 400 && (
        <button className="minor" onClick={() => more(!full)}>
          {full ? "Ler menos" : "Ler mais"}
        </button>
      )}
      {post.spoiler && (
        <button className="minor" onClick={() => toggle(false)}>
          Ocultar spoiler
        </button>
      )}
    </div>
  );
}

export function Pessoa({ autor, abrir, data }: { autor: Autor; abrir: () => void; data: string }) {
  return (
    <button className="person" onClick={abrir}>
      <span className="pic">
        <Retrato avatar={autor.avatar} imagem={null} inicial={autor.nome[0]} moldura={autor.moldura} />
      </span>
      <span className="by">
        <span className="names">
          <strong>{autor.nome}</strong>
          {autor.amigo && (
            <span className="tag">
              <I nome="grupo" tamanho={12} />
              Amigos
            </span>
          )}
        </span>
        <small>
          {autor.usuario && "@" + autor.usuario + " · "}
          <time dateTime={data}>
            {new Date(data).toLocaleDateString("pt-BR", {
              day: "numeric",
              month: "short",
              year: "numeric",
              timeZone: "America/Sao_Paulo",
            })}
          </time>
        </small>
      </span>
    </button>
  );
}
export function Compartilhar({ caminho, titulo }: { caminho: string; titulo: string }) {
  const [feito, set] = useState(false),
    ref = useRef<HTMLTextAreaElement>(null);
  const url = new URL(caminho, window.location.origin).toString();
  return (
    <>
      <p>{titulo}</p>
      <textarea ref={ref} aria-label="Link público" readOnly rows={3} value={url} onFocus={(e) => e.target.select()} />
      <button
        className="botao botao-principal"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            set(true);
          } catch {
            ref.current?.select();
            set(document.execCommand("copy"));
          }
        }}
      >
        <I nome={feito ? "certo" : "copiar"} tamanho={17} />
        {feito ? "Copiado" : "Copiar link"}
      </button>
      {typeof navigator.share === "function" && (
        <button
          className="botao botao-secundario"
          onClick={async () => {
            try {
              await navigator.share({ title: titulo, url });
            } catch {
              /* A pessoa fechou o menu do sistema. */
            }
          }}
        >
          Compartilhar…
        </button>
      )}
    </>
  );
}
