import type { Papel } from '@/types/common'
import type { IconName } from '@/components/ui/Icon'

export interface NavItem { to: string; label: string; papeis: Papel[]; icon: IconName }

const todos: Papel[] = ['admin', 'gerente', 'atendente', 'caixa']
const gestao: Papel[] = ['admin', 'gerente']

/** Fonte única: alimenta o menu e as rotas protegidas por papel. */
export const NAV: NavItem[] = [
  { to: '/comandas', label: 'Comandas', papeis: todos, icon: 'receipt' },
  { to: '/caixa', label: 'Caixa', papeis: ['admin', 'gerente', 'caixa'], icon: 'wallet' },
  { to: '/cardapio', label: 'Cardápio', papeis: todos, icon: 'book' },
  { to: '/estoque', label: 'Estoque', papeis: gestao, icon: 'box' },
  { to: '/financeiro', label: 'Financeiro', papeis: gestao, icon: 'list' },
  { to: '/dashboard', label: 'Dashboard', papeis: gestao, icon: 'chart' },
  { to: '/usuarios', label: 'Usuários', papeis: gestao, icon: 'users' },
]
