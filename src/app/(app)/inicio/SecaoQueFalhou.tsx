type Props = { id: string; titulo: string; oQue: string };

/**
 * Uma seção do Início que o banco não deixou abrir. O título fica: sem ele, o aviso subia, e o topo
 * não batia com o do bloco ao lado (achado em 18/12/2026).
 */
export function SecaoQueFalhou({ id, titulo, oQue }: Props) {
  return (
    <section aria-labelledby={id} className="secao-do-inicio">
      <div className="cabecalho-do-inicio">
        <h2 id={id} className="m-0 text-subtitulo font-bold">
          {titulo}
        </h2>
      </div>
      <p role="alert" className="aviso-da-busca m-0">
        Não deu para abrir {oQue} agora. Recarregue a página.
      </p>
    </section>
  );
}
