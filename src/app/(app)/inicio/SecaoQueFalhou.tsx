type Props = { id: string; titulo: string; oQue: string };

export function SecaoQueFalhou({ oQue }: Props) {
  return (
    <p role="alert" className="aviso-da-busca m-0">
      Não deu para abrir {oQue} agora. Recarregue a página.
    </p>
  );
}
