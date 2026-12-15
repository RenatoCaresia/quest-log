import Link from "next/link";
import { Icone } from "@/components/Icone";
import { esperarGravarAntesDeIr } from "@/lib/backlog/gravacoes";
import type { AvisoDoBacklog as Aviso } from "@/lib/backlog/na-busca";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import { avisoDeAdicionado } from "@/lib/busca/tela";

type Props = {
  aviso: Aviso | null;
  aoDesfazer: () => void;
  aoTentarDeNovo: (resultado: ResultadoDaBusca) => void;
  aoFechar: () => void;
  /** O mouse ou o foco entraram no aviso: ele não some enquanto estiverem lá (WCAG 2.2.1). */
  aoSegurar: () => void;
  aoSoltar: () => void;
  /** Dentro de uma barra da página (o contador do primeiro acesso), e não por cima dela. */
  naBarra?: boolean;
};

/**
 * O aviso depois de adicionar (QL-03): "Duna entrou no backlog como Quero.", com o
 * "Desfazer" e o atalho para o Backlog. Fica 5 s na tela; com falha, fica até fechar.
 * A região de status existe sempre, para o leitor de tela anunciar cada aviso novo.
 */
export function AvisoDoBacklog({ aviso, aoDesfazer, aoTentarDeNovo, aoFechar, aoSegurar, aoSoltar, naBarra = false }: Props) {
  // Por cima da página do celular, o texto fica numa linha e os botões na de baixo.
  const texto = naBarra ? "flex-1" : "flex-1 max-md:basis-[calc(100%-40px)]";
  return (
    <div
      role="status"
      className={naBarra ? "aviso-do-backlog-lugar aviso-do-backlog-na-barra" : "aviso-do-backlog-lugar"}
      onMouseEnter={aoSegurar}
      onMouseLeave={aoSoltar}
      onFocus={aoSegurar}
      onBlur={(evento) => {
        if (!evento.currentTarget.contains(evento.relatedTarget)) aoSoltar();
      }}
    >
      {aviso && (
        <div className="aviso-do-backlog" data-tipo={aviso.tipo}>
          <Icone nome={aviso.tipo === "adicionado" ? "certo" : "alerta"} tamanho={18} className="shrink-0" />
          {aviso.tipo === "adicionado" && (
            <>
              <span className={texto}>{avisoDeAdicionado(aviso.resultado.titulo)}</span>
              <button type="button" className="aviso-do-backlog-botao" onClick={aoDesfazer}>
                Desfazer
              </button>
              {/* O aviso aparece antes de o servidor gravar: o link espera a gravação voltar. */}
              <Link href="/backlog" className="aviso-do-backlog-botao" onClick={(evento) => esperarGravarAntesDeIr(evento)}>
                Ver o backlog
              </Link>
            </>
          )}
          {aviso.tipo === "nao_adicionou" && (
            <>
              <span className={texto}>Não deu para adicionar agora.</span>
              <button type="button" className="aviso-do-backlog-botao" onClick={() => aoTentarDeNovo(aviso.resultado)}>
                Tentar de novo
              </button>
              <button type="button" className="aviso-do-backlog-botao" onClick={aoFechar}>
                Fechar
              </button>
            </>
          )}
          {aviso.tipo === "nao_desfez" && (
            <>
              <span className={texto}>Não deu para desfazer agora. {aviso.resultado.titulo} continua no backlog.</span>
              <button type="button" className="aviso-do-backlog-botao" onClick={aoFechar}>
                Fechar
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
