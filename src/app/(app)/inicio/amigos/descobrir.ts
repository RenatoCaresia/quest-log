import { buscarPessoas, descobrirAmigos } from "./acoes";
import type { Sugestao } from "./ListaDePessoas";
import { nome, type Comunidade, type Pessoa } from "./tipos";

type Resumo = Pick<Sugestao, "chave" | "nome" | "usuario" | "avatar" | "imagemDoAvatar" | "emComum">;
export type RespostaPublica = { eu: Resumo; pessoas: Resumo[]; comuns: Resumo[] };

function pessoa(resumo: Resumo): Sugestao {
  return { ...resumo, fundo: "fita", moldura: "simples", titulo: null, biografia: null };
}

export type Rede = { eu: Pessoa; pessoas: Sugestao[]; comuns: Pessoa[]; buscaExata?: boolean };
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

export async function consultarRede(dados: Comunidade, consulta: Consulta): Promise<Rede> {
  const resposta = await descobrirAmigos(consulta);
  if (resposta) {
    return { eu: pessoa(resposta.eu), pessoas: resposta.pessoas.map(pessoa), comuns: resposta.comuns.map(pessoa) };
  }
  // A prévia pode usar o banco compartilhado ainda sem a migration.
  const usuario = dados.meuUsuario;
  const eu: Pessoa = { usuario, chave: usuario ?? "", avatar: null, nome: null, fundo: "fita", moldura: "simples", titulo: null, biografia: null };
  const rede: Rede = { eu, pessoas: [], comuns: [], buscaExata: true };
  const { valor, tipo } = consulta;
  const conhecidos = [...dados.amigos, ...dados.solicitados, ...dados.pedidos];
  if (tipo === "detalhe") return { ...rede, pessoas: conhecidos.filter((p) => p.chave === valor) };
  if (tipo === "sugestoes") return rede;
  if (tipo === "convite" && valor === usuario) return { ...rede, pessoas: [eu] };
  const encontrados = await buscarPessoas(valor);
  const locais = tipo === "busca" ? filtrar(conhecidos, valor) : [];
  return { ...rede, pessoas: [...new Map([...encontrados, ...locais].map((p) => [p.chave, p])).values()] };
}
