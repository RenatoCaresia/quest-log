import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { Icone } from "@/components/Icone";
import { andarNosDias, diasDoMes, mesNoAno, mudarDeMes, PRIMEIRO_DIA } from "@/domain/backlog/data-do-status";
import { dataDoDia, diaNoFuso, type Relogio } from "@/domain/datas";
import estilos from "../../quests/Calendario.module.css";
import daData from "./CalendarioDaData.module.css";

const SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const PASSOS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
const PRIMEIRO_ANO = Number(PRIMEIRO_DIA.slice(0, 4));

const nomeDoMes = new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "UTC" });

type Props = {
  relogio: Relogio;
  /** O dia que a ficha mostra agora. */
  escolhido: string;
  escolher: (dia: string) => void;
};

/**
 * O calendário de "Mudar data", com os estilos do calendário da nova quest. O toque num dia já
 * escolhe. O ano fica num campo, porque um livro lido há vinte anos ficaria a 240 toques de
 * distância; as setas do teclado andam pelos dias e atravessam os meses.
 */
export function CalendarioDaData({ relogio, escolhido, escolher }: Props) {
  const hoje = diaNoFuso(relogio.agora, relogio.fuso);
  const anoDeHoje = Number(hoje.slice(0, 4));
  // Quem viajou para um fuso atrás pode ter uma data de "amanhã": o calendário abre em hoje.
  const [foco, setFoco] = useState(escolhido > hoje ? hoje : escolhido);
  /** O que está escrito no campo enquanto não é um ano que vale; null mostra o ano do calendário. */
  const [anoDigitado, setAnoDigitado] = useState<string | null>(null);
  const grade = useRef<HTMLDivElement>(null);
  const moverFoco = useRef(false);
  const mes = foco.slice(0, 7);
  const ano = Number(mes.slice(0, 4));
  const nome = nomeDoMes.format(new Date(`${mes}-01`));

  // Ao atravessar o mês, o botão de destino só existe na grade nova.
  useLayoutEffect(() => {
    if (!moverFoco.current) return;
    moverFoco.current = false;
    grade.current?.querySelector<HTMLButtonElement>('button[tabindex="0"]')?.focus();
  }, [foco]);

  function abrir(destino: string) {
    setAnoDigitado(null);
    if (destino !== mes) setFoco(escolhido.startsWith(destino) && escolhido <= hoje ? escolhido : `${destino}-01`);
  }

  function digitar(texto: string) {
    const valor = Number(texto);
    if (!/^\d{4}$/.test(texto) || valor < PRIMEIRO_ANO || valor > anoDeHoje) return setAnoDigitado(texto);
    abrir(mesNoAno(mes, valor, hoje));
  }

  function andar(evento: KeyboardEvent<HTMLButtonElement>, dia: string) {
    const passo = PASSOS[evento.key];
    if (!passo) return;
    evento.preventDefault();
    const destino = andarNosDias(dia, passo, hoje);
    if (destino === dia) return;
    moverFoco.current = true;
    setFoco(destino);
  }

  return (
    <section aria-label="Calendário" className={estilos.calendario}>
      <div className={daData.navegacao}>
        <div role="group" aria-label="Mês" className={estilos.cabecalho}>
          <Seta rotulo="Mês anterior" parada={mes === PRIMEIRO_DIA.slice(0, 7)} voltar aoTocar={() => abrir(mudarDeMes(mes, -1, hoje))} />
          <h3 className="m-0 text-item font-bold first-letter:uppercase">{nome}</h3>
          <Seta rotulo="Próximo mês" parada={mes === hoje.slice(0, 7)} aoTocar={() => abrir(mudarDeMes(mes, 1, hoje))} />
        </div>
        <div role="group" aria-label="Ano" className={estilos.cabecalho}>
          <Seta rotulo="Ano anterior" parada={ano === PRIMEIRO_ANO} voltar aoTocar={() => abrir(mesNoAno(mes, ano - 1, hoje))} />
          <input
            aria-label="Ano"
            inputMode="numeric"
            autoComplete="off"
            maxLength={4}
            className={daData.ano}
            value={anoDigitado ?? String(ano)}
            onFocus={(evento) => evento.target.select()}
            onChange={(evento) => digitar(evento.target.value)}
            // Um ano pela metade, ou fora do calendário, volta para o que está à vista.
            onBlur={() => setAnoDigitado(null)}
          />
          <Seta rotulo="Próximo ano" parada={ano === anoDeHoje} aoTocar={() => abrir(mesNoAno(mes, ano + 1, hoje))} />
        </div>
      </div>
      <p role="status" className="sr-only">
        {nome} de {ano}
      </p>
      <div className={estilos.grade} ref={grade} role="group" aria-label="Dia">
        {SEMANA.map((dia) => (
          <span aria-hidden="true" key={dia} className={estilos.semana}>
            {dia}
          </span>
        ))}
        {diasDoMes(mes).map((dia, casa) =>
          dia === null ? (
            <span key={casa} aria-hidden="true" className={daData.vazio} />
          ) : (
            <button
              key={dia}
              type="button"
              className={estilos.dia}
              disabled={dia > hoje}
              tabIndex={dia === foco ? 0 : -1}
              aria-label={dataDoDia(dia, relogio) + (dia === hoje ? ", hoje" : "")}
              aria-current={dia === hoje ? "date" : undefined}
              aria-pressed={dia === escolhido}
              onKeyDown={(evento) => andar(evento, dia)}
              onClick={() => escolher(dia)}
            >
              <span>{dataDoDia(dia, relogio).split(" ")[0]}</span>
            </button>
          ),
        )}
      </div>
    </section>
  );
}

/** Uma seta do mês ou do ano. No limite, ela fica à vista, apagada, e guarda o foco. */
function Seta({ rotulo, parada, voltar = false, aoTocar }: { rotulo: string; parada: boolean; voltar?: boolean; aoTocar: () => void }) {
  return (
    <button type="button" aria-label={rotulo} aria-disabled={parada} onClick={() => !parada && aoTocar()}>
      <Icone nome="avancar" tamanho={16} className={voltar ? "rotate-180" : undefined} />
    </button>
  );
}
