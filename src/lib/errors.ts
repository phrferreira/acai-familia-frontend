import { ApiError } from './http'

/**
 * O backend já devolve `detail` em português para quase todos os erros de negócio.
 * Aqui ficam só as mensagens que preferimos sobrescrever no front (por `code`).
 */
const MENSAGENS: Record<string, string> = {
  token_invalido: 'Sua sessão expirou. Entre novamente.',
  credenciais_invalidas: 'E-mail ou senha incorretos.',
  comanda_nao_aberta: 'Esta comanda não está mais aberta (já foi fechada ou cancelada).',
  caixa_fechado: 'Não há caixa aberto. Abra o caixa antes de fechar comandas.',
  caixa_ja_aberto: 'Já existe um caixa aberto.',
  permissao_negada: 'Você não tem permissão para esta ação.',
  codigo_pareamento_invalido: 'Código inválido, expirado ou já usado. Gere um novo QR no computador.',
  conexao_nao_suportada: 'A conexão por QR code só está disponível com o provedor Evolution.',
  gateway_indisponivel: 'O WhatsApp não respondeu agora. Tente de novo em instantes.',
}

export function mensagemDeErro(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.code === 'muitas_tentativas')
      return e.retryAfter
        ? `Muitas tentativas. Tente novamente em ${tempoLegivel(e.retryAfter)}.`
        : 'Muitas tentativas. Aguarde um pouco e tente de novo.'
    if (e.status >= 500) return 'O servidor teve um problema. Tente novamente em instantes.'
    return MENSAGENS[e.code] ?? e.message
  }
  return 'Não foi possível conectar ao servidor. Verifique sua internet.'
}

function tempoLegivel(s: number): string {
  if (s < 90) return `${s}s`
  return `${Math.ceil(s / 60)} min`
}

export const codigoDe = (e: unknown): string | undefined => (e instanceof ApiError ? e.code : undefined)
export const statusDe = (e: unknown): number | undefined => (e instanceof ApiError ? e.status : undefined)
