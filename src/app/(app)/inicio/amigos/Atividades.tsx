import { connection } from "next/server";
import { Social } from "./Social";
import { lerCentral, lerComunidade } from "./acoes";

type Props = { convite?: Promise<{ chave: string }>; endereco?: PageProps<"/inicio/amigos">["searchParams"] };

export async function Atividades({ convite, endereco }: Props) {
  await connection();
  const [dados, avisos, params, consulta] = await Promise.all([
    lerComunidade({ filtro: "Todas", limite: 12, comentarios: 12 }),
    lerCentral(),
    convite,
    endereco,
  ]);
  return <Social inicial={dados} avisos={avisos} convite={params?.chave} privacidade={consulta?.janela === "privacidade"} />;
}
