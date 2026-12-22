import { connection } from "next/server";
import { Social } from "./Social";
import { lerCentral, lerComunidade } from "./acoes";

export async function Atividades({ convite }: { convite?: Promise<{ chave: string }> }) {
  await connection();
  const [dados, avisos, params] = await Promise.all([
    lerComunidade({ filtro: "Todas", limite: 12, comentarios: 12 }),
    lerCentral(),
    convite,
  ]);
  return <Social inicial={dados} avisos={avisos} convite={params?.chave} />;
}
