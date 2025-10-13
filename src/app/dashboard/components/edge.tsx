'use client'

import { useEffect, useState } from 'react'
import { Pagination } from '@/components/ui/pagination'
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table'
import { getEdgeNodes, type Edge } from '@/actions/stats'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Form, FormField, FormItem, FormLabel } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

// 定义表单验证规则
const filterSchema = z.object({
  macaddr: z.string().optional(),
  public: z.string().optional(),
  city: z.string().optional(),
  isp: z.string().optional(),
})

type FilterFormValues = z.infer<typeof filterSchema>

export default function Edge() {
  const [data, setData] = useState<Edge[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // 分页状态
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(100) // 默认100条
  const [totalItems, setTotalItems] = useState(0)

  // 初始化表单
  const form = useForm<FilterFormValues>({
    resolver: zodResolver(filterSchema),
    defaultValues: {
      macaddr: '',
      public: '',
      city: '',
      isp: '',
    },
  })

  useEffect(() => {
    fetchData({})
  }, [currentPage, itemsPerPage])

  const fetchData = async (val: {
    macaddr?: string
    public?: string
    city?: string
    isp?: string
  }) => {
    try {
      setError(null)
      setLoading(true)

      // 计算偏移量
      const offset = (currentPage - 1) * itemsPerPage
      const result = await getEdgeNodes(offset, itemsPerPage, val)
      const validatedData = (result.data).map(item => ({
        id: item.id,
        macaddr: item.macaddr || '',
        city: item.city || '',
        public: item.public || '',
        isp: item.isp || '',
        single: item.single,
        sole: item.sole,
        arch: item.arch,
        online: item.online,
      }))

      setData(validatedData)
      setTotalItems(result.totalCount || 0)
    }
    catch (error) {
      console.error('Failed to fetch edge nodes:', error)
      setError(error instanceof Error ? error.message : '获取边缘节点数据失败')
    }
    finally {
      setLoading(false)
    }
  }

  const onSubmit = async (values: FilterFormValues) => {
    setCurrentPage(1)
    const filters = {
      macaddr: values.macaddr || undefined,
      public: values.public || undefined,
      city: values.city || undefined,
      isp: values.isp || undefined,
    }

    fetchData(filters)
  }

  // 多IP节点格式化
  const formatMultiIP = (value: number | boolean): string => {
    if (typeof value === 'number') {
      switch (value) {
        case 1: return '是'
        case 0: return '否'
        case -1: return '未知'
        default: return `未知 (${value})`
      }
    }
    return value ? '是' : '否'
  }

  // 独享IP节点格式化
  const formatExclusiveIP = (value: number | boolean): string => {
    if (typeof value === 'number') {
      return value === 1 ? '是' : '否'
    }
    return value ? '是' : '否'
  }

  // 多IP节点颜色
  const getMultiIPColor = (value: number | boolean): string => {
    if (typeof value === 'number') {
      switch (value) {
        case 1: return 'bg-red-100 text-red-800'
        case 0: return 'bg-green-100 text-green-800'
        case -1: return 'bg-gray-100 text-gray-800'
        default: return 'bg-gray-100 text-gray-800'
      }
    }
    return value ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
  }

  // 独享IP节点颜色
  const getExclusiveIPColor = (value: number | boolean): string => {
    if (typeof value === 'number') {
      return value === 1 ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
    }
    return value ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
  }

  const formatArchType = (arch: number): string => {
    switch (arch) {
      case 0: return '一代'
      case 1: return '二代'
      case 2: return 'AMD64'
      case 3: return 'x86'
      default: return `未知 (${arch})`
    }
  }

  const getArchColor = (arch: number): string => {
    switch (arch) {
      case 0: return 'bg-blue-100 text-blue-800'
      case 1: return 'bg-green-100 text-green-800'
      case 2: return 'bg-purple-100 text-purple-800'
      case 3: return 'bg-orange-100 text-orange-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const formatOnlineTime = (seconds: number): string => {
    if (seconds < 60) return `${seconds}秒`
    if (seconds < 3600) return `${Math.floor(seconds / 60)}分钟`
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}小时`
    return `${Math.floor(seconds / 86400)}天`
  }

  // 处理页码变化
  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    const formValues = form.getValues()
    const filters = {
      macaddr: formValues.macaddr || '',
      public: formValues.public || '',
      city: formValues.city || '',
      isp: formValues.isp || '',
    }
    fetchData(filters)
  }

  // 处理每页显示数量变化
  const handleSizeChange = (size: number) => {
    setItemsPerPage(size)
    setCurrentPage(1)
    const formValues = form.getValues()
    const filters = {
      macaddr: formValues.macaddr || '',
      public: formValues.public || '',
      city: formValues.city || '',
      isp: formValues.isp || '',
    }
    fetchData(filters)
  }

  if (loading) return (
    <div className="bg-white shadow p-6">
      <h2 className="text-xl font-semibold text-gray-800 mb-4">节点列表</h2>
      <div className="text-center py-8">加载节点数据中...</div>
    </div>
  )

  if (error) return (
    <div className="bg-white shadow p-6">
      <h2 className="text-xl font-semibold text-gray-800 mb-4">节点列表</h2>
      <div className="text-center py-8 text-red-600">{error}</div>
      <button
        onClick={() => fetchData({})}
        className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors mx-auto block"
      >
        重试
      </button>
    </div>
  )

  return (
    <div className="flex bg-white flex-col shadow overflow-hidden p-6">

      <div className="mb-6 p-4rounded-lg bg-white">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="flex  gap-4">
              <FormField
                name="macaddr"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>MAC地址</FormLabel>
                    <Input placeholder="输入MAC地址" {...field} />
                  </FormItem>
                )}
              />
              <FormField
                name="public"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>公网IP</FormLabel>
                    <Input placeholder="输入公网IP" {...field} />
                  </FormItem>
                )}
              />
              <FormField
                name="city"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>城市</FormLabel>
                    <Input placeholder="输入城市名称" {...field} />
                  </FormItem>
                )}
              />

              <FormField
                name="isp"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>运营商</FormLabel>
                    <Input placeholder="输入运营商" {...field} />
                  </FormItem>
                )}
              />
              <Button type="submit" className="mt-5 py-2 bg-blue-600 hover:bg-blue-700">
                查询
              </Button>
              <Button type="button" variant="outline" className="mt-5 py-2" onClick={() => form.reset()}>
                重置
              </Button>
            </div>
          </form>
        </Form>
      </div>

      {data.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-gray-400 text-4xl mb-4">📋</div>
          <p className="text-gray-600">暂无节点数据</p>
        </div>
      ) : (
        <>
          <div className="flex gap-6 overflow-hidden">
            <div className="flex-3 w-full flex overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">MAC地址</TableHead>
                    <TableHead className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">城市</TableHead>
                    <TableHead className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">公网IP</TableHead>
                    <TableHead className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">运营商</TableHead>
                    <TableHead className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">多IP节点</TableHead>
                    <TableHead className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">独享IP</TableHead>
                    <TableHead className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">设备类型</TableHead>
                    <TableHead className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">在线时长</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.map((item, index) => (
                    <TableRow key={item.id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                      <TableCell className="px-4 py-3 text-sm font-mono text-blue-600">{item.macaddr}</TableCell>
                      <TableCell className="px-4 py-3 text-sm text-gray-700">{item.city}</TableCell>
                      <TableCell className="px-4 py-3 text-sm font-mono text-green-600">{item.public}</TableCell>
                      <TableCell className="px-4 py-3 text-sm text-gray-700">
                        <span className={cn(
                          'px-2 py-1 rounded-full text-xs',
                          'bg-gray-100 text-gray-800',
                          {
                            移动: 'bg-blue-100 text-blue-800',
                            电信: 'bg-purple-100 text-purple-800',
                            联通: 'bg-red-100 text-red-800',
                          }[item.isp],
                        )}>
                          {item.isp}
                        </span>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-sm">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getMultiIPColor(item.single)}`}>
                          {formatMultiIP(item.single)}
                        </span>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-sm">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getExclusiveIPColor(item.sole)}`}>
                          {formatExclusiveIP(item.sole)}
                        </span>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-sm">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getArchColor(item.arch)}`}>
                          {formatArchType(item.arch)}
                        </span>
                      </TableCell>
                      <TableCell className="px-4 py-3 text-sm text-gray-700">{formatOnlineTime(item.online)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>

          {/* 分页 */}
          <Pagination
            page={currentPage}
            size={itemsPerPage}
            total={totalItems}
            onPageChange={handlePageChange}
            onSizeChange={handleSizeChange}
            className="mt-4"
          />
        </>
      )}
    </div>
  )
}
