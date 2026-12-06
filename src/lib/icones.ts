// Desenhos dos ícones de traço (viewBox 24 × 24), os mesmos dos wireframes.
// Regras em docs/identidade-visual.md: traço de 2,75 px e pontas arredondadas. Os símbolos
// das páginas (Início, Busca, Quests e Perfil) foram escolhidos pelo Renato em 04/12/2026.
export const icones = {
  claquete: "M3 8h18v12H3zM3 8l3-5h3L6 8M10 8l3-5h3l-3 5M17 8l3-5",
  tv: "M3 7h18v13H3zM8 2l4 5 4-5",
  controle:
    "M7 6h10a4.5 4.5 0 0 1 4.4 3.6l1 5.4a2.6 2.6 0 0 1-4.6 2.2L15.5 15h-7l-2.3 2.2A2.6 2.6 0 0 1 1.6 15l1-5.4A4.5 4.5 0 0 1 7 6zM7.5 8.5v4M5.5 10.5h4M15.5 11.5h.01M17.5 9.5h.01",
  livro: "M2 5h6a4 4 0 0 1 4 4v11a3 3 0 0 0-3-3H2zM22 5h-6a4 4 0 0 0-4 4v11a3 3 0 0 1 3-3h7z",
  // A casa com a porta em arco.
  inicio: "M4 10.5L12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19zM10 20.5V16a2 2 0 0 1 4 0v4.5",
  backlog: "M4 6h16M4 12h16M4 18h10",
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
  cadeado: "M5 11h14v10H5zM8 11V8a4 4 0 0 1 8 0v3M12 15v2",
  mais: "M12 5v14M5 12h14",
  certo: "M5 12l5 5 9-10",
  // O mesmo coração do favorito (QL-04), para o filtro "Só favoritos".
  coracao: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z",
  // A seta para baixo dos botões que abrem uma lista.
  abrir: "M6 9l6 6 6-6",
} as const;

export type NomeDoIcone = keyof typeof icones;
