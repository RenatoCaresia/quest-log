/**
 * Registra no log do servidor por que uma fonte falhou; a tela só mostra "fora do ar". Só o motivo
 * (o host e o status, ou a variável que falta): nem o termo nem chave nenhuma.
 */
export function registrarForaDoAr(fonte: string, erro: unknown) {
  console.error(`[Busca] ${fonte} fora do ar`, { mensagem: erro instanceof Error ? erro.message : String(erro) });
}
