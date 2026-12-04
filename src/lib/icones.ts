// Desenhos dos ícones de traço (viewBox 24 × 24), os mesmos dos wireframes.
// Regras em docs/identidade-visual.md: traço de 2 px e pontas arredondadas.
export const icones = {
  claquete: "M3 8h18v12H3zM3 8l3-5h3L6 8M10 8l3-5h3l-3 5M17 8l3-5",
  tv: "M3 7h18v13H3zM8 2l4 5 4-5",
  controle:
    "M7 6h10a4.5 4.5 0 0 1 4.4 3.6l1 5.4a2.6 2.6 0 0 1-4.6 2.2L15.5 15h-7l-2.3 2.2A2.6 2.6 0 0 1 1.6 15l1-5.4A4.5 4.5 0 0 1 7 6zM7.5 8.5v4M5.5 10.5h4M15.5 11.5h.01M17.5 9.5h.01",
  livro: "M2 5h6a4 4 0 0 1 4 4v11a3 3 0 0 0-3-3H2zM22 5h-6a4 4 0 0 0-4 4v11a3 3 0 0 1 3-3h7z",
  inicio: "M3 11l9-7 9 7v9h-6v-6H9v6H3z",
  backlog: "M4 6h16M4 12h16M4 18h10",
  quests: "M5 21V4h12l-2.5 4 2.5 4H5",
  busca: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5",
  sair: "M10 4H5v16h5M14 8l4 4-4 4M18 12H9",
  perfil: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21a8 8 0 0 1 16 0",
  envelope: "M3 5h18v14H3zM3 6l9 7 9-7",
  info: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 11v6M12 7.5v.5",
  alerta: "M12 3 2 20h20zM12 10v4M12 17v.01",
  cadeado: "M5 11h14v10H5zM8 11V8a4 4 0 0 1 8 0v3M12 15v2",
  mais: "M12 5v14M5 12h14",
  certo: "M5 12l5 5 9-10",
} as const;

export type NomeDoIcone = keyof typeof icones;
