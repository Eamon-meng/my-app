import * as React from 'react'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table'
import { ReactNode, useState } from 'react'
import { ArrowUpDownIcon, ArrowUpIcon, ArrowDownIcon, Columns } from 'lucide-react'

type Data = {
  [key: string]: unknown
}

type Column = {
  label: string
  props?: string
  render?: (val: Data) => ReactNode
  sortable?: boolean
}

export function DataTable(props: { data: Data[], columns: Column[] }) {
  const [sortKey, setSortKey] = useState<string>('')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')

  const sortedData = [...props.data].sort((a, b) => {
    let aValue = a[sortKey]
    let bValue = b[sortKey]

    if (aValue === undefined || aValue === null) aValue = ''
    if (bValue === undefined || bValue === null) bValue = ''

    const aStr = String(aValue)
    const bStr = String(bValue)

    const aNum = Number(aValue)
    const bNum = Number(bValue)

    if (!isNaN(aNum) && !isNaN(bNum)) {
      return sortDirection === 'asc' ? aNum - bNum : bNum - aNum
    }
    else {
      return sortDirection === 'asc'
        ? aStr.localeCompare(bStr)
        : bStr.localeCompare(aStr)
    }
  })

  const handleSort = (key: string) => {
    if (!key) return
    if (sortKey === key) {
      setSortDirection(direction => direction === 'asc' ? 'desc' : 'asc')
    }
    else {
      setSortKey(key)
      setSortDirection('desc')
    }
  }

  const renderSortIcon = (key: string) => {
    if (sortKey !== key) {
      return <ArrowUpDownIcon className="h-4 w-4 text-gray-400" />
    }
    return sortDirection === 'asc'
      ? <ArrowUpIcon className="h-4 w-4 text-blue-600" />
      : <ArrowDownIcon className="h-4 w-4 text-blue-600" />
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          {props.columns.map((item, index) => (
            <TableHead key={index} onClick={() => item.sortable && handleSort(item.props || item.label)} className={item.sortable ? 'cursor-pointer hover:bg-gray-50' : ''}>
              <div className="flex items-center gap-2">
                <span> {item.label}</span>
                {item.sortable && item.props && renderSortIcon(item.props)}
              </div>
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {sortedData.map((row, index) => (
          <TableRow key={index}>
            {props.columns.map((colume, index) => (
              <TableCell key={index}>
                { colume.props ? String(row[colume.props]) : colume.render ? colume.render(row) : undefined }
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
