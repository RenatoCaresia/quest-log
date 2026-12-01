import { useId } from "react";

type CampoProps = {
  rotulo: string;
  dica?: string;
  erro?: string;
};

export function Campo({ rotulo, dica, erro }: CampoProps) {
  const id = useId();
  const idDica = `${id}-dica`;
  return (
    <div>
      <label htmlFor={id}>{rotulo}</label>
      <input id={id} aria-describedby={dica ? idDica : undefined} aria-invalid={erro ? true : undefined} />
      {dica && <p id={idDica}>{dica}</p>}
      {erro && <p role="alert">{erro}</p>}
    </div>
  );
}
