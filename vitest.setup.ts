// Roda antes de cada arquivo de teste de componente.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Desmonta o que cada teste desenhou, para um teste não enxergar o que o outro deixou na tela.
afterEach(() => {
  cleanup();
});

// O jsdom ainda não abre um <dialog> como modal (a folha "Mostrar" do Backlog, QL-04). Aqui ele
// só abre e fecha, avisando "close" como o navegador; o foco preso fica para o Playwright.
if (typeof HTMLDialogElement !== "undefined" && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    if (!this.open) return;
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
}

// O jsdom não rola nada e não tem o scrollIntoView (a fileira do Em alta, QL-11, o chama quando
// o foco entra num card). Aqui ele não faz nada; a rolagem de verdade fica para o Playwright.
if (typeof Element !== "undefined" && !Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = function () {};
}

// A janela do jsdom tem sempre 1024 px, e desde a versão 31.3 ele responde ao matchMedia por ela, como
// um computador. Os testes começam num celular, sem pedir menos movimento; o do computador troca
// a resposta (ResultadosNoComputador.test.tsx).
if (typeof window !== "undefined") {
  window.matchMedia = (consulta) => Object.assign(new EventTarget(), { matches: false, media: consulta }) as unknown as MediaQueryList;
}
