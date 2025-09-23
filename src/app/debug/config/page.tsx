'use client'
import { findConfigs } from '@/actions/config'
import { gatewayConfigGet } from '@/actions/remote'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

type EdgeConfig = {
  port?: string
  edge?: string
  city?: string
  _index: number
}

export default function DebugConfigPage() {
  const [macaddr, setMacaddr] = useState('')
  const [remotes, setRemotes] = useState<EdgeConfig[]>([])
  const [locals, setLocals] = useState<EdgeConfig[]>([])

  const fetch = async (macaddr: string) => {
    try {
      console.log('fetch', macaddr)
      if (!macaddr) return

      const rawLocal = await findConfigs({ macaddr })
      console.log('raw local', rawLocal)

      const rawRemote = await gatewayConfigGet({ macaddr })
      console.log('raw remote', rawRemote)

      setLocals(rawLocal.map(rule => ({
        port: rule.network,
        edge: rule.edge,
        city: rule.cityhash,
        _index: parseInt(rule.network.split('.')[3] || '0'),
      })).sort((a, b) => a._index - b._index))

      setRemotes(rawRemote.rules.map((rule) => {
        const port = rule.network.find(n => !!n)
        return ({
          port: port,
          edge: rule.edge.find(n => !!n),
          city: rule.cityhash,
          _index: port ? parseInt(port.split('.')[3]) : 0,
        })
      }).sort((a, b) => a._index - b._index))
    }
    catch (e) {
      console.error('数据获取失败', e)
    }
  }

  return (
    <div className="flex-auto overflow-hidden flex flex-col p-6 gap-4.5">
      <div className="flex-none flex gap-3">
        <Input type="text" name="macaddr" value={macaddr} onChange={e => setMacaddr(e.target.value)} className="flex-none basis-60" />
        <Button onClick={() => fetch(macaddr)}>查询</Button>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>端口</TableHead>
            <TableHead>节点</TableHead>
            <TableHead>城市</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {!locals.length || !remotes.length ? (
            <TableRow>
              <TableCell colSpan={3} className="text-center">获取数据为空</TableCell>
            </TableRow>
          ) : locals.length !== remotes.length ? (
            <TableRow>
              <TableCell colSpan={3} className="text-center">本地和远程规则数量不匹配</TableCell>
            </TableRow>
          ) : (
            locals.map((item, index) => (
              <TableRow key={index}>
                <TableCell>
                  {item.port === remotes[index].port ? (
                    <span className="text-green-500">{item.port}</span>
                  ) : (
                    <span className="text-red-500">{item.port} : {remotes[index].port}</span>
                  )}
                </TableCell>
                <TableCell>
                  {item.edge === remotes[index].edge ? (
                    <span className="text-green-500">{item.edge}</span>
                  ) : (
                    <span className="text-red-500">{item.edge} : {remotes[index].edge}</span>
                  )}
                </TableCell>
                <TableCell>
                  {item.city === remotes[index].city ? (
                    <span className="text-green-500">{item.city}</span>
                  ) : (
                    <span className="text-red-500">{item.city} : {remotes[index].city}</span>
                  )}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  )
}
