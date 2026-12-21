// A revelação da estrela na telinha de uma conquista (QL-06, o protótipo aprovado pelo Renato em
// 16/12/2026). Tudo é marcado de uma vez, quando o painel chega, contra a hora do auge da música
// (src/lib/conquistas/partitura.ts): a estrela acende a cada pulso, a poeira se junta enquanto a fita
// volta, e o nome só aparece com o acorde. Como cada parte fica parada no fim está em TelinhaDaConquista.css.
import type { Raridade } from "@/domain/conquistas/descobertas";
import { animar } from "@/lib/animacao";
import type { CenaDaAcao } from "@/lib/quests/partitura";

type Fagulha = { x: number; y: number; tamanho: number; brilho: number };

const PONTOS = [
  [-117, -24, 3], [-93, 13, 8], [-86, -43, 4], [-66, -27, 12], [-62, 30, 4], [-34, -54, 3], [-40, 50, 5], [36, 49, 8], [60, -41, 13],
  [92, -17, 3], [74, 14, 10], [108, 29, 5], [126, -4, 3], [34, -62, 4], [-128, 14, 3], [-104, 43, 3], [86, 46, 3], [12, -68, 3],
];

/** Uma fagulha a cada tantas: quanto mais rara a conquista, mais delas. */
const espalhar = (cada: number): Fagulha[] =>
  PONTOS.filter((_, i) => i % cada === 0).map(([x, y, tamanho], i) => ({ x, y, tamanho, brilho: tamanho > 9 ? 0.95 : 0.45 + (i % 4) * 0.1 }));

/** Onde cada fagulha para em volta da estrela, em pixels a partir do centro dela. */
export const FAGULHAS: Record<Raridade, Fagulha[]> = { incomum: espalhar(5), rara: espalhar(3), epica: espalhar(2), lendaria: espalhar(1) };

/** Quantos grãos se juntam na estrela antes do auge. */
export const POEIRA: Record<Raridade, number> = { incomum: 0, rara: 0, epica: 9, lendaria: 16 };

/** O que muda de uma raridade para a outra no auge: até onde a luz abre, a estrela cresce e o brilho fica. */
const AUGE: Record<Raridade, { luz: number; abre: number; estrela: number; fica: number; texto: number }> = {
  incomum: { luz: 0.8, abre: 1.1, estrela: 1.08, fica: 0.45, texto: 0.34 },
  rara: { luz: 0.8, abre: 1.1, estrela: 1.14, fica: 0.55, texto: 0.34 },
  epica: { luz: 1, abre: 1.24, estrela: 1.12, fica: 0.7, texto: 0.5 },
  lendaria: { luz: 1, abre: 1.24, estrela: 1.2, fica: 0.85, texto: 0.5 },
};

/** Marca toda a revelação, a partir do instante `em` da partitura, quando o painel chega. */
export function revelar(dialogo: HTMLElement, { momentos, auge }: Pick<CenaDaAcao, "momentos" | "auge">, em: number): void {
  const raridade = dialogo.dataset.raridade as Raridade;
  const parte = (classe: string) => dialogo.querySelector(`.telinha-${classe}`);
  const partes = (classe: string) => dialogo.querySelectorAll(`.telinha-${classe}`);
  const daqui = (t: number) => Math.max(0, (t - em) * 1000);
  const ate = AUGE[raridade];
  const pulsos = momentos.filter((momento) => momento.tipo === "pulso");

  animar(parte("painel"), [{ opacity: 0, transform: "translateY(14px) scale(.97)" }, { opacity: 1, transform: "none" }], { duration: 350 });

  // O brilho cresce a cada pulso, quase some na espera e se abre no auge.
  const dura = auge + 0.9 - em;
  const brilhos = [{ t: em, opacity: 0, escala: 0.5 }];
  let chega = 0;
  for (const pulso of pulsos) {
    brilhos.push({ t: Math.max(em + 0.02, pulso.em), opacity: chega * 0.75, escala: 0.62 });
    chega = Math.min(1, pulso.forca * 1.7);
    brilhos.push({ t: Math.max(em + 0.16, pulso.em + 0.14), opacity: chega, escala: 0.72 + pulso.forca * 0.45 });
  }
  brilhos.push({ t: auge - 0.03, opacity: raridade === "lendaria" ? 0.3 : 0.4, escala: 0.5 }, { t: auge + 0.07, opacity: ate.luz, escala: ate.abre }, { t: auge + 0.9, opacity: ate.fica, escala: 1 });
  brilhos.sort((a, b) => a.t - b.t);
  animar(
    parte("brilho"),
    brilhos.map(({ t, opacity, escala }) => ({ offset: Math.min(1, (t - em) / dura), opacity, transform: `scale(${escala})`, easing: "ease-out" })),
    { duration: dura * 1000, easing: "linear" },
  );
  animar(
    parte("fio"),
    [
      { opacity: 0, transform: "scaleX(0)" },
      { opacity: 0.45, transform: "scaleX(.3)", offset: (auge - 0.05 - em) / dura },
      { opacity: 1, transform: "scale(1.2, 3)", offset: (auge + 0.08 - em) / dura },
      { opacity: 0.8, transform: "none" },
    ],
    { duration: dura * 1000, easing: "ease-out" },
  );

  // A poeira se junta enquanto a fita volta, e as fagulhas saem da estrela no auge.
  const junta = momentos.find((momento) => momento.tipo === "juntar");
  partes("poeira").forEach((grao, i, todos) => {
    if (!junta) return;
    const angulo = (i / todos.length) * Math.PI * 2 + i;
    const longe = 120 + (i % 5) * 22;
    const atraso = ((i % 6) / 6) * junta.dura * 0.45;
    animar(
      grao,
      [
        { opacity: 0, transform: `translate(${Math.cos(angulo) * longe}px, ${Math.sin(angulo) * longe * 0.62}px) scale(.5)` },
        { opacity: 0.85, offset: 0.35 },
        { opacity: 0.9, transform: "translate(0, 0) scale(.7)", offset: 0.99 },
        { opacity: 0, transform: "translate(0, 0) scale(.7)" },
      ],
      { duration: (junta.dura - 0.03 - atraso) * 1000, delay: daqui(junta.em) + atraso * 1000, easing: "cubic-bezier(.6, 0, .9, .4)" },
    );
  });
  partes("fagulha").forEach((fagulha, i) => {
    const { x, y, brilho } = FAGULHAS[raridade][i];
    animar(
      fagulha,
      [
        { opacity: 0, transform: "translate(0, 0) scale(0)" },
        { opacity: 1, transform: `translate(${x * 0.9}px, ${y * 0.9}px) scale(1.25)`, offset: 0.5 },
        { opacity: brilho, transform: `translate(${x}px, ${y}px) scale(1)` },
      ],
      { duration: raridade === "lendaria" ? 1150 : 850, delay: daqui(auge) + (i % 4) * 22, easing: "cubic-bezier(.12, .75, .25, 1)" },
    );
  });

  // A estrela já está lá, pequena: cada pulso a acende um pouco mais, e no auge ela se abre.
  const abre = auge - 0.05 - em;
  const aberta = abre + (raridade === "lendaria" ? 0.62 : 0.52);
  const deitada = (escala: number) => `scale(${escala}) rotate(-90deg)`;
  const estrela: Keyframe[] = [{ opacity: 0, transform: deitada(0), offset: 0 }];
  for (const pulso of pulsos) {
    const bate = Math.max(0.08, pulso.em - em);
    if (bate + 0.12 >= abre) continue;
    const escala = 0.1 + pulso.forca * 0.22;
    estrela.push(
      { opacity: 1, transform: deitada(escala * 2), offset: (bate + 0.05) / aberta, easing: "ease-out" },
      { opacity: 1, transform: deitada(escala), offset: (bate + 0.12) / aberta },
    );
  }
  const abrindo = (quanto: number) => (abre + (aberta - abre) * quanto) / aberta;
  estrela.push(
    { opacity: 1, transform: deitada(0.07), offset: abrindo(0) },
    { opacity: 1, transform: `scale(${ate.estrela}) rotate(0deg)`, offset: abrindo(0.34) },
    { opacity: 1, transform: "scale(.97) rotate(0deg)", offset: abrindo(0.62) },
    { opacity: 1, transform: "scale(1) rotate(0deg)", offset: 1 },
  );
  animar(dialogo.querySelector(".telinha-arte > .estrela-da-conquista"), estrela, { duration: aberta * 1000, easing: "ease-out" });

  // Enquanto não há texto, a luz fica no meio do painel; no auge, ela sobe para o lugar dela.
  const desce = `translateY(${parte("soma") ? 44 : 70}px)`;
  animar(
    parte("arte"),
    [
      { transform: desce, offset: 0 },
      { transform: desce, offset: abre / (abre + 0.42), easing: "cubic-bezier(.2, .8, .3, 1)" },
      { transform: "none", offset: 1 },
    ],
    { duration: (abre + 0.42) * 1000, easing: "linear" },
  );

  if (raridade === "lendaria") {
    animar(
      parte("anel"),
      [
        { opacity: 0, transform: "scale(.35)" },
        { opacity: 0.95, transform: "scale(.7)", offset: 0.14 },
        { opacity: 0, transform: "scale(3.3)" },
      ],
      { duration: 1050, delay: daqui(auge), easing: "cubic-bezier(.15, .65, .3, 1)" },
    );
    // Na espera, até a barra escurece: ficam só o brilho e a fita voltando.
    animar(parte("nivel"), [{ opacity: 1 }, { opacity: 0.3, offset: 0.2 }, { opacity: 0.3, offset: 0.82 }, { opacity: 1 }], {
      duration: 1800,
      delay: daqui(auge - 1.5),
      easing: "ease-in-out",
    });
  }
  if (raridade !== "incomum") {
    animar(
      parte("luz"),
      [
        { opacity: 0, transform: "translateY(-100%)" },
        { opacity: 0.8, offset: 0.2 },
        { opacity: 0, transform: "translateY(100%)" },
      ],
      { duration: 620, delay: daqui(auge - 0.02), easing: "ease-out" },
    );
  }

  // Os textos chegam um depois do outro; o nome, fora de sintonia, como o número do nível.
  const entra = (classe: string, t: number, ms = 380) =>
    animar(parte(classe), [{ opacity: 0, transform: "translateY(7px)" }, { opacity: 1, transform: "none" }], { duration: ms, delay: daqui(t) });
  entra("rotulo", Math.max(em + 0.1, auge - 0.62), 480);
  animar(
    parte("nome"),
    [
      { opacity: 0, textShadow: "7px 0 var(--color-filme), -7px 0 var(--color-jogo)" },
      { opacity: 1, textShadow: "-3px 0 var(--color-filme), 3px 0 var(--color-jogo)", offset: 0.35 },
      { opacity: 1, textShadow: "0 0 var(--color-filme), 0 0 var(--color-jogo)" },
    ],
    { duration: 560, delay: daqui(auge + 0.08), easing: "ease-out" },
  );
  entra("raridade", auge + 0.2);
  entra("lista", auge + 0.3);
  entra("soma", auge + 0.34);
  entra("frase", auge + ate.texto);
  const botoes = auge + ate.texto + (ate.texto > 0.4 ? 0.3 : 0.16);
  // No fim do que rola, subir passaria da borda e piscaria uma barra de rolagem: ele só aparece.
  animar(parte("mais"), [{ opacity: 0 }, { opacity: 1 }], { duration: 380, delay: daqui(botoes) });
  entra("pe", botoes);
}

/** Para tudo no meio: cada parte vai direto para o lugar em que fica. */
export function pararARevelacao(dialogo: HTMLElement): void {
  for (const animacao of dialogo.getAnimations?.({ subtree: true }) ?? []) animacao.cancel();
}
