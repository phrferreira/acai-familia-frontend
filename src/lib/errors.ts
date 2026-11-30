import { ApiError } from './http'

/** Mensagens amigáveis por `code` de erro do backend. Complete conforme surgirem. */
const MENSAGENS: Record<string, string> = {
  token_invalido: 'Sua sessão expirou. Entre novamente.',
  muitas_tentativas: 'Muitas tentativas. Aguarde um pouco e tente de novo.',
  comanda_nao_aberta: 'Esta comanda não está mais aberta.',
  caixa_fechado: 'Abra o caixa antes de fechar comandas.',
  estoque_insuficiente: 'Estoque insuficiente para fechar esta comanda.',
  validacao: 'Confira os campos informados.',
}

export function mensagemDeErro(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.code === 'muitas_tentativas' && e.retryAfter)
      return `Muitas tentativas. Tente novamente em ${e.retryAfter}s.`
    return MENSAGENS[e.code] ?? e.message
  }
  return 'Não foi possível conectar ao servidor.'
}
