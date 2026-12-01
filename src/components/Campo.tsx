import { useId, type ComponentProps } from "react";

type CampoProps = Omit<ComponentProps<"input">, "id"> & {
  /** Texto do rótulo. É o nome que o leitor de tela fala ao entrar no campo. */
  rotulo: string;
  /** Orientação que fica sempre visível embaixo do campo, como "No mínimo 8 caracteres." */
  dica?: string;
  /** Mensagem de erro. Quando existe, o campo fica inválido e o erro é anunciado. */
  erro?: string;
};

// O className vai para o bloco inteiro (rótulo, campo, dica e erro), para posicionar no formulário.
// Os estilos ficam em globals.css, nas classes .campo.
export function Campo({ rotulo, dica, erro, className, ...resto }: CampoProps) {
  const id = useId();
  const idDica = `${id}-dica`;
  const idErro = `${id}-erro`;
  const descricao = [dica && idDica, erro && idErro].filter(Boolean).join(" ");
  return (
    <div className={["campo", className].filter(Boolean).join(" ")}>
      <label htmlFor={id} className="campo-rotulo">
        {rotulo}
      </label>
      <input
        {...resto}
        id={id}
        className="campo-input"
        aria-describedby={descricao || undefined}
        aria-invalid={erro ? true : undefined}
      />
      {dica && (
        <p id={idDica} className="campo-dica">
          {dica}
        </p>
      )}
      {erro && (
        <p id={idErro} role="alert" className="campo-erro">
          {erro}
        </p>
      )}
    </div>
  );
}
