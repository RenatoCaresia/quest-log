// Desenhos dos ícones de traço (viewBox 24 × 24), os mesmos dos wireframes.
// Regras em docs/identidade-visual.md: traço de 2,75 px e pontas arredondadas. Os símbolos
// das páginas foram escolhidos pelo Renato: Início, Busca, Quests e Perfil em 04/12/2026, e o
// Backlog em 15/12/2026.
export const icones = {
  qr: "M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM15 15h1v1h-1zM21 15v2M15 21h2M21 21h-.1",
  copiar: "M9 9h11v12H9zM15 5V3H4v12h1",
  compartilhar: "M12 3v12M7 8l5-5 5 5M4 12v9h16v-9",
  trocar: "M20 10a8 8 0 0 0-14-3L4 9m0-5v5h5M4 14a8 8 0 0 0 14 3l2-2m0 5v-5h-5",
  grupo: "M8 13a4 4 0 1 1 0-8 4 4 0 0 1 0 8zM2 20a6 6 0 0 1 12 0M16 5a4 4 0 0 1 0 8m1 1a6 6 0 0 1 5 6",
  // A casa com a porta em arco.
  inicio: "M4 10.5L12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19zM10 20.5V16a2 2 0 0 1 4 0v4.5",
  // Três lombadas numa prateleira, a última inclinada.
  backlog: "M5 4v12.5M10 4v12.5M15 5l4 11.5M3 20.5h18",
  // O alvo com a flecha cravada.
  quests: "M19 12a7 7 0 1 1-7-7M15 12a3 3 0 1 1-3-3M12 12l8-8M20 4h-3.5M20 4v3.5",
  // A lupa com o ▶ dentro da lente.
  busca: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM20 20l-4.6-4.6M9.2 8.2v4.6l3.6-2.3z",
  sair: "M10 4H5v16h5M14 8l4 4-4 4M18 12H9",
  // O cartão do jogador, como o da locadora.
  perfil:
    "M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM12 7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM7.5 17.5a4.5 4.5 0 0 1 9 0",
  envelope: "M3 5h18v14H3zM3 6l9 7 9-7",
  info: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 11v6M12 7.5v.5",
  alerta: "M12 3 2 20h20zM12 10v4M12 17v.01",
  globo: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM3.5 12h17M12 3c-4.5 5-4.5 13 0 18M12 3c4.5 5 4.5 13 0 18",
  cadeado: "M5 11h14v10H5zM8 11V8a4 4 0 0 1 8 0v3M12 15v2",
  mais: "M12 5v14M5 12h14",
  certo: "M5 12l5 5 9-10",
  // O mesmo coração do favorito (QL-04), para o filtro "Só favoritos".
  coracao: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z",
  // A seta para baixo dos botões que abrem uma lista.
  abrir: "M6 9l6 6 6-6",
  // A seta para a direita dos cards do Início, que abrem a ficha, e do "Ver backlog".
  avancar: "M9 5l7 7-7 7",
  // O X do "Fechar a Busca" (QL-02).
  fechar: "M6 6l12 12M18 6L6 18",
  sino: "M5 10a7 7 0 1 1 14 0v3l2 4H3l2-4zM10 20q2 2 4 0",
  ajustes: "M3 7h4m5 0h9M3 17h10m5 0h3M7 7a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M13 17a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0",
  balao: "M5 4h14q2 0 2 2v9q0 2-2 2h-8l-6 4v-4q-2 0-2-2V6q0-2 2-2Z",
  enviar: "M4 12L12 4l8 8M12 4v16",
} as const;

export type NomeDoIcone = keyof typeof icones;
