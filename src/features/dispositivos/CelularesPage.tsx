import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import QRCode from 'qrcode'
import { EmptyState } from '@/components/ui/EmptyState'
import { PageHeader } from '@/components/ui/PageHeader'
import { mensagemDeErro } from '@/lib/errors'
import { formatarDataHora } from '@/lib/format'
import { dispositivosApi, type Pareamento } from './api'

function QrPareamento({ p }: { p: Pareamento }) {
  const [img, setImg] = useState('')
  const [resta, setResta] = useState(0)

  useEffect(() => {
    void QRCode.toDataURL(`${window.location.origin}/parear?c=${encodeURIComponent(p.codigo)}`, { width: 240 }).then(setImg)
    const tick = () => setResta(Math.max(0, Math.round((new Date(p.expira_em).getTime() - Date.now()) / 1000)))
    tick()
    const t = setInterval(tick, 1000)
    return () => clearInterval(t)
  }, [p])

  return (
    <div className="qr">
      {img && <img src={img} alt="QR de pareamento" width={240} height={240} style={{ opacity: resta ? 1 : 0.2 }} />}
      <p>{resta > 0 ? `Expira em ${resta}s` : 'Código expirado'}</p>
    </div>
  )
}

export default function CelularesPage() {
  const qc = useQueryClient()
  const lista = useQuery({ queryKey: ['dispositivos'], queryFn: dispositivosApi.listar })
  const gerar = useMutation({ mutationFn: dispositivosApi.gerarPareamento })
  const revogar = useMutation({
    mutationFn: dispositivosApi.revogar,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['dispositivos'] }),
  })

  return (
    <>
      <PageHeader titulo="Celulares" subtitulo="Receba avisos de pedidos no celular">
        <button className="btn primary" onClick={() => gerar.mutate()} disabled={gerar.isPending}>
          {gerar.data ? 'Gerar novo QR' : 'Parear celular'}
        </button>
      </PageHeader>
      {gerar.error && <p className="erro">{mensagemDeErro(gerar.error)}</p>}
      {gerar.data && <div className="card"><QrPareamento p={gerar.data} /></div>}
      {lista.data?.length === 0 && <EmptyState texto="Nenhum celular pareado." />}
      {lista.data && lista.data.length > 0 && (
        <table className="tabela">
          <thead><tr><th>Nome</th><th>Pareado em</th><th>Último uso</th><th>Push</th><th /></tr></thead>
          <tbody>{lista.data.map((d) => (
            <tr key={d.id}>
              <td>{d.nome}</td><td>{formatarDataHora(d.pareado_em)}</td><td>{formatarDataHora(d.ultimo_uso)}</td>
              <td>{d.push_ativo ? 'Ativo' : '—'}</td>
              <td><button className="btn" onClick={() => revogar.mutate(d.id)}>Revogar</button></td>
            </tr>
          ))}</tbody>
        </table>
      )}
    </>
  )
}
