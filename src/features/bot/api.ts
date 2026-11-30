import { api } from '@/lib/http'
import type { Pagina, PaginacaoQuery } from '@/types/common'

export interface BotStatus { [campo: string]: unknown }
export interface BotMensagem { id: number; [campo: string]: unknown }
export interface BotConexao { [campo: string]: unknown }

/** Eventos do SSE de pedidos. É só um aviso: depois recarregue a lista. */
export type EventoBot = 'pedido_whatsapp' | 'humano' | 'falha_gemini' | 'falha_envio' | 'falha_processamento' | 'teto_gemini'

export const botApi = {
  status: () => api.get<BotStatus>('/bot/status'),
  mensagens: (q?: PaginacaoQuery) => api.get<Pagina<BotMensagem>>('/bot/mensagens', { ...q }),
  conexao: () => api.get<BotConexao>('/bot/conexao'),      // QR code como data URI PNG (provider Evolution)
  conectar: () => api.post<BotConexao>('/bot/conexao'),
  desconectar: () => api.delete('/bot/conexao'),
}
export const BOT_SSE_PATH = '/eventos/pedidos'
