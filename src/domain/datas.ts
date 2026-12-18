// As datas como a pessoa vê: um instante vira o dia do calendário no fuso dela, e um dia vira texto.
// Um dia ("2026-12-17") não tem hora nem fuso: ele se escreve igual em qualquer lugar.

export type Relogio = { agora: Date; fuso: string };

/** A data de um instante no fuso de quem usa, como "2026-12-10": 23h em São Paulo ainda é hoje. */
export function diaNoFuso(instante: Date, fuso: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: fuso, year: "numeric", month: "2-digit", day: "2-digit" }).format(instante);
}

/** "8 de janeiro", de um dia como "2027-01-08", com o ano só quando não é o de agora; "1º de" no dia 1. */
export function dataDoDia(dia: string, relogio: Relogio): string {
  const anoDeAgora = diaNoFuso(relogio.agora, relogio.fuso).slice(0, 4);
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    ...(dia.slice(0, 4) === anoDeAgora ? {} : { year: "numeric" }),
  })
    .format(new Date(`${dia}T12:00:00Z`))
    .replace(/^1 de/, "1º de");
}

/** A data de um instante, escrita no fuso de quem usa: "12 de novembro", como `dataDoDia`. */
export function dataNoFuso(instante: Date, relogio: Relogio): string {
  return dataDoDia(diaNoFuso(instante, relogio.fuso), relogio);
}
