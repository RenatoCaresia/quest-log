"use server";

import { redirect } from "next/navigation";
import { ehAvatar } from "@/domain/conta/avatar";
import { usuarioParaGuardar } from "@/domain/conta/usuario";
import { conviteDaConta, obraDaConta } from "@/lib/conta/convite-inicial";
import { mudarStatusPelaBusca } from "@/lib/backlog/acoes";
import { buscarItem, listarBacklog } from "@/lib/backlog/servidor";
import { consultarDetalhes } from "@/lib/backlog/detalhes-da-ficha";
import { ambienteDaNota } from "../../(app)/backlog/[id]/NotaDoPublico";
import type { Obra } from "./indicacoes";
import { CHAVE_DE_QUEM_PULOU, pulouOPrimeiroAcesso } from "@/lib/conta/primeiro-acesso";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { registrarErroDoSupabase } from "@/lib/supabase/registrar-erro";

export type EstadoDoPular = { erro?: string };

export async function guardarIdentidade(nome: string, avatar: string): Promise<EstadoDoPular> {
  if (typeof nome !== "string" || !ehAvatar(avatar)) return { erro: "Confira o nome e o avatar." };
  const resultado = usuarioParaGuardar(nome.trim().replace(/^@/, ""));
  if (resultado === "reservado") return { erro: "Este nome é reservado. Tente outro." };
  if (resultado === "formato" || !resultado.usuario) return { erro: "Use de 3 a 20 letras sem acento, números ou _." };

  const supabase = await criarClienteDoServidor();
  // Só os campos deste formulário. Não substituir uma foto ou um @ escolhido em outra aba.
  const { data: atual, error: falha } = await supabase.from("contas").select("usuario, avatar").maybeSingle();
  const erro = "Não foi possível guardar sua identidade. Tente de novo.";
  if (falha) return { erro };
  if (atual?.usuario || atual?.avatar === "imagem") return { erro: "Seu cartão mudou. Recarregue para ver a versão atual." };
  const { error } = await supabase.from("contas").upsert({ usuario: resultado.usuario, avatar }, { onConflict: "usuario_id" });
  if (error?.code === "23505") return { erro: "Esse nome já está em uso. Experimente outro." };
  if (error) return { erro };
  return {};
}

// A estante confirmada é a fonte da indicação, inclusive se o último toque ainda
// estava sendo salvo quando a pessoa continuou. Não recebemos uma lista de IDs do cliente.
export async function prepararBalconista(): Promise<{ obras?: Obra[]; erro?: string }> {
  const supabase = await criarClienteDoServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Entre de novo para continuar." };
  if (pulouOPrimeiroAcesso(user.user_metadata)) return {};
  const itens = await listarBacklog(supabase);
  if (!itens) return { erro: "Não deu para consultar a estante. Tente de novo." };
  const obras: Obra[] = itens.filter(i => i.status === "quero")
    .map(({ id, titulo, midia, ano, capa, autoria }) => ({ id, titulo, midia, ano, capa, autoria }));
  if (!obras.length) return {};

  // Continuar confirma a estante. O mesmo sinal do primeiro acesso evita repetir
  // as perguntas após sair ou trocar de aparelho. O convite continua guardado até a saída.
  const { error } = await supabase.auth.updateUser({ data: { [CHAVE_DE_QUEM_PULOU]: true } });
  if (error) {
    registrarErroDoSupabase("ao confirmar a estante", error);
    return { erro: "Não deu para continuar agora. Tente de novo." };
  }

  // Limitar as consultas simultâneas e o tempo total. Uma falha no catálogo não
  // elimina a obra do sorteio livre nem impede a entrada no app.
  const ambiente = { ...ambienteDaNota(), GOOGLE_BOOKS_API_KEY: process.env.GOOGLE_BOOKS_API_KEY };
  const fim = Date.now() + 3500;
  const fila = obras.values();
  async function consultar() {
    for (const obra of fila) {
      const restante = fim - Date.now();
      if (restante <= 0) break;
      try {
        const { dados } = await consultarDetalhes(obra.id, obra.midia, ambiente, Math.min(restante, 2200));
        obra.generos = dados.generos;
        obra.resumo = dados.resumo?.slice(0, 800);
        obra.minutos = dados.minutos;
      } catch {
        // A capa e o título já vieram da estante.
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(4, obras.length) }, consultar));
  return { obras };
}

export async function comecarIndicacao(id: string): Promise<EstadoDoPular> {
  if (typeof id !== "string") return { erro: "Obra inválida." };
  const item = await buscarItem(await criarClienteDoServidor(), id);
  if (item === "falhou") return { erro: "Não deu para consultar a estante. Tente de novo." };
  if (!item || item.status !== "quero") return { erro: "Essa obra já saiu da lista. Escolha outra ou pule." };
  const { erro } = await mudarStatusPelaBusca(id, "em_andamento");
  return { erro };
}

// Consome o destino só quando a gravação dá certo, inclusive ao pular o primeiro acesso.
export async function terminarPrimeiroAcesso(pular: boolean, verConvite: boolean): Promise<EstadoDoPular> {
  const supabase = await criarClienteDoServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Entre de novo para continuar." };
  const convite = conviteDaConta(user.user_metadata.convite_inicial);
  const obra = obraDaConta(user.user_metadata.obra_inicial);
  if (!convite && !obra && pulouOPrimeiroAcesso(user.user_metadata)) redirect("/inicio");
  const { error } = await supabase.auth.updateUser({ data: {
    ...(pular ? { [CHAVE_DE_QUEM_PULOU]: true } : {}),
    ...(convite ? { convite_inicial: null } : {}),
    ...(obra ? { obra_inicial: null } : {}),
  } });
  if (error) {
    registrarErroDoSupabase("ao terminar o primeiro acesso", error);
    return { erro: "Não deu para continuar agora. Tente de novo em alguns minutos." };
  }
  redirect(verConvite && convite ? convite : obra ?? "/inicio");
}
