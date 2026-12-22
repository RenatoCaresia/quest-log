import { buscarPessoas } from "./acoes";
import type { Sugestao } from "./ListaDePessoas";
import { nome, type Comunidade, type Pessoa } from "./tipos";

export type Rede = { eu: Pessoa; pessoas: Sugestao[]; comuns: Pessoa[] };
export type Consulta = { tipo: "sugestoes" | "busca" | "convite" | "detalhe"; valor: string };

function normal(texto: string) {
  return texto.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export function filtrar(lista: Pessoa[], termo: string) {
  const q = normal(termo);
  return lista.filter((p) => q.startsWith("@")
    ? normal(p.usuario ?? "").includes(q.slice(1))
    : normal(nome(p) + " " + (p.usuario ?? "")).includes(q))
    .sort((a, b) => nome(a).localeCompare(nome(b), "pt-BR"));
}

// Compatibilidade com a busca por @ exato já disponível no Início.
export async function consultarRede(dados: Comunidade, consulta: Consulta): Promise<Rede> {
  const usuario = dados.meuUsuario;
  const eu: Pessoa = { usuario, chave: usuario ?? "", avatar: null, nome: null, fundo: "fita", moldura: "simples", biografia: null };
  const rede: Rede = { eu, pessoas: [], comuns: [] };
  const { valor, tipo } = consulta;
  const conhecidos = [...dados.amigos, ...dados.solicitados, ...dados.pedidos];
  if (tipo === "detalhe") return { ...rede, pessoas: conhecidos.filter((p) => p.chave === valor) };
  if (tipo === "sugestoes") return rede;
  if (tipo === "convite" && valor === usuario) return { ...rede, pessoas: [eu] };
  const encontrados = await buscarPessoas(valor);
  const locais = tipo === "busca" ? filtrar(conhecidos, valor) : [];
  return { ...rede, pessoas: [...new Map([...encontrados, ...locais].map((p) => [p.chave, p])).values()] };
}
