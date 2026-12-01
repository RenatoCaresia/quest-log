import { useId, type ComponentProps } from "react";

type CampoProps = Omit<ComponentProps<"input">, "id"> & {
  rotulo: string;
  dica?: string;
  erro?: string;
};

export function Campo({ rotulo, dica, erro }: CampoProps) {
  const id = useId();
  const idDica = `${id}-dica`;
  const idErro = `${id}-erro`;
  const descricao = [dica && idDica, erro && idErro].filter(Boolean).join(" ");
  return (
    <div>
      <label htmlFor={id}>{rotulo}</label>
      <input
        id={id}
        aria-describedby={descricao || undefined}
        aria-invalid={erro ? true : undefined}
      />
      {dica && <p id={idDica}>{dica}</p>}
      {erro && (
        <p id={idErro} role="alert">
          {erro}
        </p>
      )}
    </div>
  );
}
