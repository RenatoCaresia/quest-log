import { TAMANHO_MAXIMO_DO_NOME } from "@/domain/conta/nome";

// Os avisos da página da conta, que as ações e os formulários dividem (docs/features/ql-12-minha-conta.feature).
export const SENHA_ERRADA = "A senha de agora não confere.";
export const SEM_SENHA = "Digite a sua senha de agora.";
export const NAO_DEU_PARA_CONFERIR = "Não deu para conferir a senha agora. Espere um minuto e tente de novo.";
export const ERRO_DE_TROCAR_EMAIL = "Não deu para pedir a troca agora. Tente de novo.";
export const ERRO_DE_TROCAR_SENHA = "Não deu para trocar a senha agora. Tente de novo.";
export const ERRO_DE_EXCLUIR = "Não deu para excluir agora. Nada foi apagado.";
export const NOME_LONGO = `O nome tem no máximo ${TAMANHO_MAXIMO_DO_NOME} caracteres.`;
export const ERRO_DO_NOME = "Não deu para salvar o nome agora. Tente de novo.";
export const ERRO_DO_AVATAR = "Não deu para salvar o avatar agora. Tente de novo.";
export const ERRO_DE_BAIXAR = "Não deu para baixar agora. Tente de novo.";
