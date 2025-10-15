import * as React from 'react'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table'
import { ReactNode } from 'react'

type Data = {
  [key: string]: unknown
}

type Column = {
  label: string
  props?: string
  render?: (val: Data) => ReactNode
}

export function DataTable(props: { data: Data[], columns: Column[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {props.columns.map((item, index) => (
            <TableHead key={index}>{item.label}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {props.data.map((row, index) => (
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
