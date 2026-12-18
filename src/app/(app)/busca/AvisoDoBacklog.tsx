import Link from "next/link";
import type { MouseEvent } from "react";
import { Icone } from "@/components/Icone";
import { esperarGravarAntesDeIr } from "@/lib/backlog/gravacoes";
import type { StatusDoItem } from "@/domain/backlog/status";
import { deuCerto, type AvisoDoBacklog as Aviso } from "@/lib/backlog/na-busca";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import { avisoDeAdicionado, avisoDeMudado } from "@/lib/busca/tela";
import { avisoDeXp } from "@/lib/progressao/tela";

type Props = {
  aviso: Aviso | null;
  aoDesfazer: () => void;
  aoTentarDeNovo: (resultado: ResultadoDaBusca, status: StatusDoItem) => void;
  /** O endereço da ficha de um título, e o que guardar antes de ir: o "Dar nota" de um concluído. */
  fichaDe: (id: string) => string;
  aoAbrirFicha: (evento: MouseEvent<HTMLAnchorElement>, id: string) => void;
  aoFechar: () => void;
  /** O mouse ou o foco entraram no aviso: ele não some enquanto estiverem lá (WCAG 2.2.1). */
  aoSegurar: () => void;
  aoSoltar: () => void;
  /** Dentro de uma barra da página (o contador do primeiro acesso), e não por cima dela. */
  naBarra?: boolean;
};

/**
 * O aviso depois de adicionar (QL-03): "Duna entrou no backlog como Quero.", com o
 * "Desfazer" e o atalho para o Backlog. Um concluído mostra o XP que deu, e o atalho é o "Dar nota",
 * na ficha (17/12/2026). Fica 5 s na tela; com falha, fica até fechar.
 * A região de status existe sempre, para o leitor de tela anunciar cada aviso novo.
 */
export function AvisoDoBacklog({ aviso, aoDesfazer, aoTentarDeNovo, fichaDe, aoAbrirFicha, aoFechar, aoSegurar, aoSoltar, naBarra = false }: Props) {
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
          <Icone nome={deuCerto(aviso) ? "certo" : "alerta"} tamanho={18} className="shrink-0" />
          {deuCerto(aviso) && (
            <>
              <span className={texto}>
                {aviso.tipo === "adicionado" ? avisoDeAdicionado(aviso.resultado, aviso.status) : avisoDeMudado(aviso.resultado, aviso.status)}
                {aviso.xp && (
                  <>
                    {" "}
                    <strong className="aviso-do-backlog-xp">{avisoDeXp(aviso.xp.antes, aviso.xp.depois)?.xp}</strong>
                  </>
                )}
              </span>
              {aviso.tipo === "adicionado" && (
                <button type="button" className="aviso-do-backlog-botao" onClick={aoDesfazer}>
                  Desfazer
                </button>
              )}
              {/* O aviso aparece antes de o servidor gravar: os links esperam a gravação voltar. */}
              {aviso.status === "concluido" ? (
                <Link
                  href={fichaDe(aviso.resultado.id)}
                  prefetch={false}
                  className="aviso-do-backlog-botao"
                  onClick={(evento) => aoAbrirFicha(evento, aviso.resultado.id)}
                >
                  Dar nota
                </Link>
              ) : (
                <Link href="/backlog" className="aviso-do-backlog-botao" onClick={(evento) => esperarGravarAntesDeIr(evento)}>
                  Ver o backlog
                </Link>
              )}
            </>
          )}
          {aviso.tipo === "nao_adicionou" && (
            <>
              <span className={texto}>Não deu para adicionar agora.</span>
              <button type="button" className="aviso-do-backlog-botao" onClick={() => aoTentarDeNovo(aviso.resultado, aviso.status)}>
                Tentar de novo
              </button>
              <button type="button" className="aviso-do-backlog-botao" onClick={aoFechar}>
                Fechar
              </button>
            </>
          )}
          {(aviso.tipo === "nao_desfez" || aviso.tipo === "nao_mudou") && (
            <>
              <span className={texto}>
                {aviso.tipo === "nao_desfez"
                  ? `Não deu para desfazer agora. ${aviso.resultado.titulo} continua no backlog.`
                  : `Não deu para mudar o status de ${aviso.resultado.titulo} agora.`}
              </span>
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
