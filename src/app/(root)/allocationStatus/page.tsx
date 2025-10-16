'use client'

import { useEffect, useState, useCallback } from 'react'
import LoadingCard from '@/components/ui/loadingCard'
import ErrorCard from '@/components/ui/errorCard'
import { getAllocationStatus, type AllocationStatus } from '@/actions/stats'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Form, FormField } from '@/components/ui/form'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import { Page } from '@/components/page'
import { DataTable } from '@/components/data-table'

const filterSchema = z.object({
  timeFilter: z.string(),
})
type FilterSchema = z.infer<typeof filterSchema>

export default function AllocationStatus({ detailed = false }: { detailed?: boolean }) {
  const [data, setData] = useState<AllocationStatus[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const form = useForm<FilterSchema>({
    resolver: zodResolver(filterSchema),
    defaultValues: {
      timeFilter: '24',
    },
  })
  const timeFilter = form.watch('timeFilter')

  const getTimeHours = useCallback(() => {
    return parseInt(timeFilter) || 24
  }, [timeFilter])

  const newData = data.map(item => ({
    ...item,
    overage: Math.max(0, Number(item.assigned) - Number(item.count)),
  }))
  console.log(newData, 'newData')

  const fetchData = useCallback(async () => {
    try {
      setError(null)
      setLoading(true)

      const hours = getTimeHours()
      const result = await getAllocationStatus(hours)

      const validatedData = result.data.map(item => ({
        city: item.city || '未知',
        count: item.count,
        assigned: item.assigned,
      }))

      setData(validatedData)
    }
    catch (error) {
      console.error('Failed to fetch allocation status:', error)
      setError(error instanceof Error ? error.message : 'Unknown error')
    }
    finally {
      setLoading(false)
    }
  }, [getTimeHours])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const onSubmit = (data: FilterSchema) => {
    fetchData()
  }

  if (loading) return <LoadingCard title="节点分配状态" />
  if (error) return <ErrorCard title="节点分配状态" error={error} onRetry={fetchData} />

  return (
    <Page>
      <h2 className="flex-none text-lg font-semibold mb-4">节点分配状态</h2>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex items-center gap-4">
            <FormField
              name="timeFilter"
              render={({ field }) => (
                <div className="flex items-center">
                  <span className="text-sm mr-2">时间筛选:</span>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="h-9 w-36">
                      <SelectValue placeholder="选择时间范围" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">最近1小时</SelectItem>
                      <SelectItem value="4">最近4小时</SelectItem>
                      <SelectItem value="12">最近12小时</SelectItem>
                      <SelectItem value="24">最近24小时</SelectItem>
                      <SelectItem value="168">最近7天</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            />

            <Button type="submit" className="py-2 bg-blue-600 hover:bg-blue-700">
              查询
            </Button>
          </form>
        </Form>
      </div>
      <DataTable
        data={newData}
        columns={[
          {
            label: '城市',
            props: 'city',
            sortable: true,
          },
          {
            label: '可用IP量',
            props: 'count',
            sortable: true,
          },
          {
            label: '分配IP量',
            props: 'assigned',
            sortable: true,
          },
          {
            label: '超额量',
            props: 'overage',
            sortable: true,
            render: (val) => {
              const overage = val.overage as number
              return (
                <span className={overage > 0 ? 'text-red-600 font-medium' : ''}>
                  {overage}
                </span>
              )
            },
          },
        ]}
      />

    </Page>
  )
}
