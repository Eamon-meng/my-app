'use client'
import { useEffect, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table'
import { Pagination } from '@/components/ui/pagination'
import { getGatewayConfig, type GatewayConfig } from '@/actions/stats'
import { toast } from 'sonner'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Form, FormField, FormItem, FormLabel } from '@/components/ui/form'
import { Input } from '@/components/ui/input'

function GatewayConfigContent() {
  const [data, setData] = useState<GatewayConfig[]>([])
  const [loading, setLoading] = useState(false)
  const searchParams = useSearchParams()

  // 分页状态
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)

  // 定义表单验证规则
  const filterSchema = z.object({
    macaddr: z.string().optional(),
    public: z.string().optional(),
    city: z.string().optional(),
    inner_ip: z.string().optional(),
    user: z.string().optional(),
  })

  type FilterFormValues = z.infer<typeof filterSchema>
  // 初始化表单
  const form = useForm<FilterFormValues>({
    resolver: zodResolver(filterSchema),
    defaultValues: {
      macaddr: '',
      public: '',
      city: '',
      inner_ip: '',
      user: '',
    },
  })
  const { watch, handleSubmit: formHandleSubmit, setValue } = form
  const macaddrValue = watch('macaddr')
  // 监听URL的mac参数变化
  useEffect(() => {
    const urlMac = searchParams.get('mac')
    if (urlMac) {
      setValue('macaddr', urlMac)
      setPage(1)
      fetchData({ mac: urlMac }, 1)
    }
    else {
      setValue('macaddr', '')
      setPage(1)
      fetchData({}, 1)
    }
  }, [searchParams, setValue])

  const fetchData = async (filters: {
    mac?: string
    public?: string
    city?: string
    user?: string
    inner_ip?: string
  }, page: number = 1) => {
    setLoading(true)
    try {
      const result = await getGatewayConfig(page, filters)

      if (!result.success) {
        throw new Error(result.error || '查询网关配置失败')
      }

      const shrink = ['黔东南', '延边']
      result.data.items.forEach((item) => {
        shrink.forEach((s) => {
          if (item.city?.startsWith(s)) {
            item.city = s
          }
        })
      })

      setData(result.data.items)
      setTotal(result.data.total)
    }
    catch (error) {
      toast.error((error as Error).message || '获取网关配置失败')
    }
    finally {
      setLoading(false)
    }
  }

  const onSubmit = (data: FilterFormValues) => {
    setPage(1)
    const filters = {
      mac: data.macaddr || '',
      public: data.public || '',
      city: data.city || '',
      user: data.user || '',
      inner_ip: data.inner_ip || '',
    }
    fetchData(filters, 1)
  }

  // 处理页码变化
  const handlePageChange = (page: number) => {
    setPage(page)
    const formValues = form.getValues()
    const filters = {
      mac: formValues.macaddr || undefined,
      public: formValues.public || undefined,
      city: formValues.city || undefined,
      user: formValues.user || undefined,
      inner_ip: formValues.inner_ip || undefined,
    }
    fetchData(filters, page)
  }

  // 处理每页显示数量变化
  const handleSizeChange = (size: number) => {
    setPage(1)
    const formValues = form.getValues()
    const filters = {
      mac: formValues.macaddr || undefined,
      public: formValues.public || undefined,
      city: formValues.city || undefined,
      user: formValues.user || undefined,
      inner_ip: formValues.inner_ip || undefined,
    }
    fetchData(filters, 1)
  }

  const getStatusBadge = (value: number, trueText: string = '是', falseText: string = '否') => {
    // 0是正常1是更新，正常（绿）+ 更新（红）
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${value === 0 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
        {value === 0 ? trueText : falseText}
      </span>
    )
  }

  const getOnlineStatus = (isonline: number) => {
    // 0是空闲1是在用，在用（红）+ 空闲（绿）
    return (
      <div className="flex items-center">
        <div className={`${isonline === 0 ? 'bg-green-500' : 'bg-red-500'}`} />
        {getStatusBadge(isonline, '空闲', '在用')}
      </div>
    )
  }

  return (
    <div className="flex flex-col bg-white shadow p-6 overflow-hidden">

      {/* 查询表单 */}
      <div className="rounded-lg bg-white">
        <Form {...form}>
          <form onSubmit={formHandleSubmit(onSubmit)} className="mb-6">
            <div className="flex  gap-4">
              <FormField
                name="macaddr"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>MAC地址</FormLabel>
                    <Input placeholder="输入MAC地址查询" {...field} />
                  </FormItem>
                )}
              />
              <FormField
                name="public"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>IP地址</FormLabel>
                    <Input placeholder="输入IP地址" {...field} />
                  </FormItem>
                )}
              />
              <FormField
                name="user"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>线路</FormLabel>
                    <Input placeholder="输入线路" {...field} />
                  </FormItem>
                )}
              />
              <FormField
                name="inner_ip"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>端口号</FormLabel>
                    <Input placeholder="输入端口" {...field} />
                  </FormItem>
                )}
              />
              <FormField
                name="city"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>城市</FormLabel>
                    <Input placeholder="输入城市" {...field} />
                  </FormItem>
                )}
              />
              <Button type="submit" className="ml-2 mt-6 px-4 py-2 bg-blue-600 hover:bg-blue-700">
                查询
              </Button>
            </div>
          </form>
        </Form>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="text-gray-400 text-4xl mb-4">⏳</div>
          <p className="text-gray-600">正在查询网关配置信息...</p>
        </div>
      ) : data.length > 0 ? (
        <>
          <div className="flex gap-6 overflow-hidden">
            <div className="flex-3 w-full flex">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead className="text-xs text-gray-500 uppercase tracking-wider">端口</TableHead>
                    <TableHead className="text-xs text-gray-500 uppercase tracking-wider">线路</TableHead>
                    <TableHead className="text-xs text-gray-500 uppercase tracking-wider">城市</TableHead>
                    <TableHead className="text-xs text-gray-500 uppercase tracking-wider">节点MAC</TableHead>
                    <TableHead className="text-xs text-gray-500 uppercase tracking-wider">节点IP</TableHead>
                    <TableHead className="text-xs text-gray-500 uppercase tracking-wider">配置更新</TableHead>
                    <TableHead className="text-xs text-gray-500 uppercase tracking-wider">在用状态</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.map((item, index) => (
                    <TableRow key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                      <TableCell className="px-4 py-2">{item.inner_ip}</TableCell>
                      <TableCell className="px-4 py-2">{item.user}</TableCell>
                      <TableCell className="px-4 py-2">{item.city}</TableCell>
                      <TableCell className="px-4 py-2">{item.edge}</TableCell>
                      <TableCell className="px-4 py-2">{item.public}</TableCell>
                      <TableCell className="px-4 py-2">
                        {getStatusBadge(item.ischange, '正常', '更新')}
                      </TableCell>
                      <TableCell className="px-4 py-2">
                        {getOnlineStatus(item.isonline)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <div className="flex flex-1 flex-col gap-4 mb-6">
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
                <div className="text-2xl font-bold text-blue-600">{total}</div>
                <div className="text-sm text-blue-800">配置条数</div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg border border-green-100">
                <div className="text-2xl font-bold text-green-600">
                  {data.filter(item => item.isonline === 1).length}
                </div>
                <div className="text-sm text-green-800">在用节点</div>
              </div>
              <div className="bg-orange-50 p-4 rounded-lg border border-orange-100">
                <div className="text-2xl font-bold text-orange-600">
                  {data.filter(item => item.ischange === 1).length}
                </div>
                <div className="text-sm text-orange-800">需要更新</div>
              </div>
            </div>
          </div>

          {/* 分页组件 */}
          <div className="flex gap-6">
            <div className="flex flex-3 justify-end">
              {!macaddrValue && (
                <Pagination
                  total={total}
                  page={page}
                  size={250}
                  sizeOptions={[250]}
                  onPageChange={handlePageChange}
                  onSizeChange={handleSizeChange}
                  className="mt-4"
                />
              )}
            </div>
            <div className="flex flex-1"></div>
          </div>
        </>
      ) : (
        <div className="text-center py-12">
          <div className="text-gray-400 text-4xl mb-4">📋</div>
          <p className="text-gray-600">暂无网关配置数据</p>
        </div>
      )}
    </div>
  )
}

export default function GatewayConfig() {
  return (
    <Suspense fallback={(
      <div className="bg-white shadow p-6">
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">加载搜索参数...</p>
        </div>
      </div>
    )}>
      <GatewayConfigContent />
    </Suspense>
  )
}
