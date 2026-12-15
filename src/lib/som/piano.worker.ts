// Calcula as notas do piano fora da tela, para a animação não engasgar. Recebe os nomes das notas
// e devolve uma de cada vez, com a onda transferida, sem cópia.
import { notaDoPiano } from "./piano";

addEventListener("message", (evento: MessageEvent<string[]>) => {
  for (const nome of evento.data) {
    const onda = notaDoPiano(nome);
    postMessage([nome, onda], { transfer: [onda.buffer] });
  }
  close();
});
