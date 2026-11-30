import { api } from '@/lib/http'

export interface Dispositivo { id: number; nome: string; pareado_em: string; ultimo_uso: string | null; push_ativo: boolean }
export interface Pareamento { codigo: string; expira_em: string }
export interface ChavePush { chave_publica: string | null }

export const dispositivosApi = {
  // PC (usuário logado)
  gerarPareamento: () => api.post<Pareamento>('/dispositivos/pareamento'),
  listar: () => api.get<Dispositivo[]>('/dispositivos'),
  revogar: (id: number) => api.delete(`/dispositivos/${id}`),

  // Celular (sem login; token do dispositivo, mostrado uma única vez)
  confirmar: (codigo: string, nome?: string) =>
    api.post<{ token: string }>('/dispositivos/pareamento/confirmar', { codigo, nome }, { auth: false }),
  eu: () => api.get<Dispositivo>('/dispositivos/eu', undefined, { auth: 'device' }),
  comandasAbertas: () => api.get<unknown[]>('/dispositivos/eu/comandas-abertas', undefined, { auth: 'device' }),
  chavePush: () => api.get<ChavePush>('/dispositivos/eu/push/chave', undefined, { auth: 'device' }),
  ligarPush: (subscription: PushSubscriptionJSON) => api.put('/dispositivos/eu/push', subscription, { auth: 'device' }),
  desligarPush: () => api.delete('/dispositivos/eu/push', { auth: 'device' }),
}
export const DEVICE_SSE_PATH = '/dispositivos/eu/eventos'
