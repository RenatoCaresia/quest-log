import { useId } from "react";

type CampoProps = {
  rotulo: string;
  dica?: string;
};

export function Campo({ rotulo }: CampoProps) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id}>{rotulo}</label>
      <input id={id} />
    </div>
  );
}
