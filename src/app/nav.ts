import type { Papel } from '@/types/common'

export interface NavItem { to: string; label: string; papeis: Papel[] }

const todos: Papel[] = ['admin', 'gerente', 'atendente', 'caixa']
const gestao: Papel[] = ['admin', 'gerente']

/** Fonte única: alimenta o menu e as rotas protegidas por papel. */
export const NAV: NavItem[] = [
  { to: '/comandas', label: 'Comandas', papeis: todos },
  { to: '/caixa', label: 'Caixa', papeis: ['admin', 'gerente', 'caixa'] },
  { to: '/cardapio', label: 'Cardápio', papeis: todos },
  { to: '/estoque', label: 'Estoque', papeis: gestao },
  { to: '/financeiro', label: 'Financeiro', papeis: gestao },
  { to: '/dashboard', label: 'Dashboard', papeis: gestao },
  { to: '/bot', label: 'Bot WhatsApp', papeis: gestao },
  { to: '/celulares', label: 'Celulares', papeis: gestao },
  { to: '/usuarios', label: 'Usuários', papeis: gestao },
]
