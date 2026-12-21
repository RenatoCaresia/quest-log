// Os movimentos da telinha de uma quest e da tela de uma meta (QL-07, o protótipo aprovado pelo Renato em
// 21/12/2026). A hora de cada um vem da partitura (src/lib/quests/partitura.ts); como cada parte
// fica parada no fim está em TelinhaDoPremio.module.css.
import { animar } from "@/lib/animacao";
import type { PremioDaCena } from "@/lib/quests/partitura";
import { ecoDoNumero } from "./eco-do-numero";

type Tipo = PremioDaCena["tipo"];

const ACHAR = {
  pecas: "[data-peca]",
  grupos: "[data-grupo]",
  painel: ".telinha-painel",
};

const parte = (dialogo: HTMLElement, nome: string) => dialogo.querySelector<HTMLElement>(`[data-${nome}]`);

/** O painel chega com os lugares vazios; na meta, o ano chega fora de sintonia, e a prateleira se abre. */
export function chegar(dialogo: HTMLElement, tipo: Tipo): void {
  const painel = dialogo.querySelector(ACHAR.painel);
  if (tipo === "quest") {
    animar(painel, [{ opacity: 0, transform: "translateY(14px) scale(.97)" }, { opacity: 1, transform: "none" }], { duration: 220 });
    dialogo.querySelectorAll("[data-lugar]").forEach((lugar, i) => animar(lugar, [{ opacity: 0, transform: "scale(.8)" }, { opacity: 1, transform: "none" }], { duration: 220, delay: 40 + i * 20 }));
    return;
  }
  animar(painel, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
  animar(
    parte(dialogo, "ano"),
    [
      { opacity: 0, transform: "scale(1.5)", textShadow: "14px 0 var(--color-filme), -14px 0 var(--color-jogo)" },
      { opacity: 1, transform: "scale(.98)", textShadow: "-4px 0 var(--color-filme), 4px 0 var(--color-jogo)", offset: 0.6 },
      { opacity: 1, transform: "none", textShadow: "0 0 var(--color-filme), 0 0 var(--color-jogo)" },
    ],
    { duration: 560, easing: "ease-out" },
  );
  dialogo.querySelectorAll("[data-base]").forEach((base) => animar(base, [{ transform: "scaleX(0)" }, { transform: "none" }], { duration: 560, delay: 120, easing: "cubic-bezier(.5,0,.2,1)" }));
}

/** Marca até que título a estante mostra: ela pode ser refeita no meio, se a pessoa girar o celular. */
export function mostrarOsQueCairam(onde: HTMLElement, ate: number): void {
  onde.querySelectorAll<HTMLElement>(ACHAR.pecas).forEach((peca, i) => i < ate && (peca.dataset.caiu = ""));
}

/** Um título cai no lugar dele; o último vem de mais longe. */
export function cair(dialogo: HTMLElement, tipo: Tipo, titulo: number, dura: number, ultimo: boolean): void {
  const titulos = parte(dialogo, "titulos")!;
  titulos.dataset.titulos = String(titulo + 1);
  const peca = titulos.querySelectorAll<HTMLElement>(ACHAR.pecas)[titulo];
  if (!peca) return;
  peca.dataset.caiu = "";
  const torto = ((titulo * 53) % 13) - 6;
  const daQuest = ultimo ? "translateY(-150px) scale(2) rotate(-7deg)" : `translateY(-90px) rotate(${torto}deg) scale(1.15)`;
  const daMeta = ultimo ? "translateY(-260px) scale(1.7)" : "translateY(-70px)";
  animar(peca, [{ opacity: 0, transform: tipo === "quest" ? daQuest : daMeta }, { opacity: 1, offset: ultimo ? 0.35 : 0.5 }, { opacity: 1, transform: "none" }], {
    duration: dura * 1000,
    easing: "cubic-bezier(.55,0,.9,.55)",
  });
}

/** O título encosta: a capa cede um pouco, e a lombada, na madeira. */
export function pousar(dialogo: HTMLElement, tipo: Tipo, titulo: number): void {
  const peca = dialogo.querySelectorAll(ACHAR.pecas)[titulo];
  const cede = tipo === "meta" ? { transform: "scaleY(.93)", transformOrigin: "bottom" } : { transform: "scale(1.07,.93)", transformOrigin: "center" };
  animar(peca, [cede, { transform: "none", transformOrigin: cede.transformOrigin }], { duration: 170 });
}

/** O auge: o último título encaixa, a luz percorre os outros, e o que a pessoa ganhou aparece. */
export function acender(dialogo: HTMLElement, tipo: Tipo): void {
  const meta = tipo === "meta";
  const titulos = parte(dialogo, "titulos");
  animar(titulos, [{ transform: `translateY(${meta ? 10 : 7}px)` }, { transform: "translateY(-3px)", offset: 0.42 }, { transform: "none" }], { duration: meta ? 380 : 300, easing: "ease-out" });
  if (meta) acenderOAno(dialogo);
  animar(
    parte(dialogo, "anel"),
    [
      { opacity: 0, transform: "scale(.94)" },
      { opacity: 1, transform: "none", offset: 0.12 },
      { opacity: 0, transform: "scale(1.3,1.5)" },
    ],
    { duration: 760, easing: "cubic-bezier(.15,.65,.3,1)" },
  );

  // A flecha acerta o alvo de Quests.
  animar(
    parte(dialogo, "flecha"),
    [
      { opacity: 0, transform: "translate(16px,-16px)" },
      { opacity: 1, transform: "translate(-1.5px,1.5px)", offset: 0.5 },
      { opacity: 1, transform: "none" },
    ],
    { duration: 260, easing: "ease-in" },
  );
  animar(parte(dialogo, "alvo"), [{ transform: "none" }, { transform: "scale(1.35)", offset: 0.4 }, { transform: "none" }], { duration: 420, delay: 110 });

  // A luz sai do último título e percorre os outros, até o primeiro.
  const acesos = dialogo.querySelectorAll(meta ? ACHAR.grupos : ACHAR.pecas);
  acesos.forEach((aceso, i) => {
    const vez = acesos.length - 1 - i;
    animar(aceso, [{ filter: "brightness(1)" }, { filter: "brightness(2.1) saturate(1.2)", offset: 0.3 }, { filter: "brightness(1)" }], {
      duration: 520,
      delay: meta ? (vez / acesos.length) * 620 : vez * 55,
      easing: "ease-out",
    });
  });
  animar(
    dialogo.querySelector(".telinha-luz"),
    [
      { opacity: 0, transform: "translateY(-100%)" },
      { opacity: 0.8, offset: 0.2 },
      { opacity: 0, transform: "translateY(100%)" },
    ],
    { duration: meta ? 820 : 560, easing: "ease-out" },
  );

  animar(
    dialogo.querySelector(".telinha-rotulo"),
    [{ textShadow: "6px 0 var(--color-filme), -6px 0 var(--color-jogo)" }, { textShadow: "0 0 var(--color-filme), 0 0 var(--color-jogo)" }],
    { duration: 420 },
  );
  animar(parte(dialogo, "placar"), [{ transform: "scale(1.5)" }, { transform: "scale(.95)", offset: 0.5 }, { transform: "none" }], { duration: 340 });
  const entra = (elemento: Element | null, atraso: number) =>
    animar(elemento, [{ opacity: 0, transform: "translateY(7px)" }, { opacity: 1, transform: "none" }], { duration: 340, delay: atraso });
  entra(parte(dialogo, "fato"), 260);
  entra(parte(dialogo, "xp"), 260);
  entra(dialogo.querySelector(".telinha-soma"), 520);
  entra(dialogo.querySelector(".telinha-pe"), meta ? 1500 : 800);
  abrirOEco(parte(dialogo, "xp"), 2, meta ? 2100 : 900);
}

/** As listras das quatro mídias passam atrás do ano, como na subida de nível, e o eco dele se abre. */
function acenderOAno(dialogo: HTMLElement) {
  const ano = parte(dialogo, "ano")!;
  const { top, height } = ano.getBoundingClientRect();
  const listras = parte(dialogo, "listras")!;
  listras.style.top = `${top + height / 2}px`;
  [...listras.children].forEach((listra, i) =>
    animar(
      listra,
      [
        { transform: "scaleX(0)", transformOrigin: "0 50%" },
        { transform: "scaleX(1)", transformOrigin: "0 50%", offset: 0.34 },
        { transform: "scaleX(1)", transformOrigin: "100% 50%", offset: 0.62 },
        { transform: "scaleX(0)", transformOrigin: "100% 50%" },
      ],
      { duration: 1050, delay: i * 50, easing: "cubic-bezier(.25,.6,.3,1)" },
    ),
  );
  animar(ano, [{ transform: "scale(1.22)" }, { transform: "scale(.97)", offset: 0.5 }, { transform: "none" }], { duration: 460, easing: "ease-out" });
  abrirOEco(ano, parseFloat(getComputedStyle(ano).getPropertyValue("--eco")) || 5, 180);
  // As quatro luzes acendem juntas e, depois da música, ficam mais baixas.
  for (const luz of parte(dialogo, "luzes")!.children) animar(luz, [{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0.55 }], { duration: 2400, easing: "linear" });
}

/** As quatro cores saem de baixo de um número, uma de cada vez, e ficam. */
function abrirOEco(elemento: HTMLElement | null, altura: number, atraso: number) {
  animar(elemento, [0, 1, 2, 3, 4].map((cores) => ({ textShadow: ecoDoNumero(cores, altura), easing: "step-end" })), { duration: 340, delay: atraso });
}

/** Os títulos pulam com as notas do tema: na quest, um por nota; na meta, como as barras de um equalizador. */
export function pular(dialogo: HTMLElement, tipo: Tipo, nota: number): void {
  const quest = tipo === "quest";
  const todos = dialogo.querySelectorAll(quest ? ACHAR.pecas : ACHAR.grupos);
  const roda = Math.min(todos.length, quest ? 5 : 3);
  todos.forEach((titulo, i) => {
    if (i % roda !== nota % roda) return;
    animar(titulo, [{ transform: "none" }, { transform: `translateY(${quest ? -12 : -16}px)`, offset: 0.35, easing: "ease-in" }, { transform: "none" }], {
      duration: quest ? 300 : 340,
      delay: quest ? 0 : (i % 4) * 14,
      easing: "ease-out",
    });
  });
}
