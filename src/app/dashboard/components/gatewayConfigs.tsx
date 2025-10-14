'use client'
import { useEffect, useState, Suspense } from 'react'
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table'
import { getGatewayInfo, getGatewayConfig, type GatewayConfig, type GatewayInfo } from '@/actions/stats'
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
  const [infoData, setInfoData] = useState<GatewayInfo[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [matrixData, setMatrixData] = useState<{ inner_ip: string, devices: { [macaddr: string]: GatewayConfig[] } }[]>([])
  const [macAddresses, setMacAddresses] = useState<string[]>([])
  const [currentTotal, setCurrentTotal] = useState(0)
  // 缓存处理先保存初始MAC地址列表
  const [initialMacAddresses, setInitialMacAddresses] = useState<string[]>([])
  // 保存每个MAC地址对应的完整配置数据 { mac1: [config1, config2], mac2: [config3] }
  const [initialConfigData, setInitialConfigData] = useState<{ [mac: string]: GatewayConfig[] }>({})
  // 初始数据是否已加载完成
  const [isInitialDataLoaded, setIsInitialDataLoaded] = useState(false)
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
  const { handleSubmit: formHandleSubmit } = form

  // 处理城市名称缩写
  const processCityNames = (items: GatewayConfig[]) => {
    const shrink = ['黔东南', '延边']
    return items.map((item) => {
      const processedItem = { ...item }
      shrink.forEach((s) => {
        if (processedItem.city?.startsWith(s)) {
          processedItem.city = s
        }
      })
      return processedItem
    })
  }
  const getLastOctet = (ip: string | undefined): number => {
    if (!ip) return 0
    const parts = ip.split('.')
    if (parts.length !== 4) return 0
    const last = parseInt(parts[3], 10)
    return isNaN(last) ? 0 : last
  }

  // 端口排序函数
  const sortByInnerIp = (a: GatewayConfig, b: GatewayConfig): number => {
    const lastOctetA = getLastOctet(a.inner_ip)
    const lastOctetB = getLastOctet(b.inner_ip)
    return lastOctetA - lastOctetB
  }

  // 为每个MAC地址获取配置数据的函数
  const fetchConfigForMac = async (mac: string, filters: {
    mac?: string | undefined
    public?: string | undefined
    city?: string | undefined
    user?: string | undefined
    inner_ip?: string | undefined
  }) => {
    try {
      const queryParams = { ...filters, mac }
      const result = await getGatewayConfig(1, queryParams)
      if (result.success) {
        const processedData = processCityNames(result.data.items)
        const sortedData = [...processedData].sort(sortByInnerIp)
        return sortedData
      }
      return []
    }
    catch (error) {
      console.error(`获取MAC地址 ${mac} 的配置失败:`, error)
      return []
    }
  }
  const filterLocalData = (filters: {
    mac?: string
    public?: string
    city?: string
    user?: string
    inner_ip?: string
  }) => {
    const { mac, public: publicIp, city, user, inner_ip } = filters
    // 筛选MAC地址
    let filteredMacs = initialMacAddresses
    if (mac) {
      filteredMacs = filteredMacs.filter(macAddr =>
        macAddr.toLowerCase().includes(mac.toLowerCase()),
      )
    }
    // 筛选每个MAC地址对应的配置数据
    const filteredConfigs: { [mac: string]: GatewayConfig[] } = {}
    filteredMacs.forEach((macAddr) => {
      const configs = initialConfigData[macAddr] || []

      const filtered = configs.filter((config) => {
        // 按各个字段筛选
        const matchPublic = !publicIp || (config.public && config.public.includes(publicIp))
        const matchCity = !city || (config.city && config.city.includes(city))
        const matchUser = !user || (config.user && config.user.includes(user))
        const matchInnerIp = !inner_ip || (config.inner_ip && config.inner_ip.includes(inner_ip))
        return matchPublic && matchCity && matchUser && matchInnerIp
      })

      if (filtered.length > 0) {
        filteredConfigs[macAddr] = filtered
      }
    })
    return { filteredMacs: Object.keys(filteredConfigs), filteredConfigs }
  }

  // 矩阵数据构建函数
  const buildMatrixData = async (
    macList: string[],
    configData: { [mac: string]: GatewayConfig[] } = {},
    useLocalData: boolean = false,
  ) => {
    setLoading(true)
    try {
      let macConfigMap: { [mac: string]: GatewayConfig[] } = {}

      if (useLocalData) {
        // 使用本地数据
        macConfigMap = configData
      }
      else {
        // 调用接口获取数据
        const configPromises = macList.map(mac => fetchConfigForMac(mac, {}))
        const configResults = await Promise.all(configPromises)

        // 创建MAC地址到配置数据的映射
        macList.forEach((mac, index) => {
          macConfigMap[mac] = configResults[index] || []
        })
      }

      const allPortLines = Array.from(
        new Set(
          Object.values(macConfigMap)
            .flat()
            .map(item => item.inner_ip)// 获取端口和线路
            .filter(Boolean),
        ),
      )
      const portLineConfigMap: { [key: string]: GatewayConfig } = {}
      Object.values(macConfigMap).forEach((configs) => {
        configs.forEach((config) => {
          const key = config.inner_ip
          if (!portLineConfigMap[key]) {
            portLineConfigMap[key] = config
          }
        })
      })
      // 按端口号排序
      const sortedPortLines = allPortLines.sort((a, b) => {
        const portA = getLastOctet(a.split('|')[0])
        const portB = getLastOctet(b.split('|')[0])
        return portA - portB
      })

      // 构建矩阵数据
      const matrix = sortedPortLines.map((portLine) => {
        const [inner_ip] = portLine.split('|')
        const config = portLineConfigMap[portLine]

        const row = {
          inner_ip: inner_ip || '',
          devices: {} as { [macaddr: string]: GatewayConfig[] },
        }

        // 为每个MAC地址填充该城市的配置数据
        macList.forEach((mac) => {
          const configsForPortLine = macConfigMap[mac]
            .filter(item => item.inner_ip === inner_ip)
            .sort(sortByInnerIp)
          row.devices[mac] = configsForPortLine
        })
        return row
      })

      setMatrixData(matrix)
      setMacAddresses(macList)
      setCurrentTotal(matrix.length)

      // 计算总记录数
      const total = Object.values(macConfigMap).reduce((sum, configs) => sum + configs.length, 0)
      setTotalCount(total)
    }
    catch (error) {
      toast.error('构建矩阵数据失败')
      console.error('构建矩阵数据错误:', error)
    }
    finally {
      setLoading(false)
    }
  }
  // 初始化调用
  useEffect(() => {
    const initData = async () => {
      setLoading(true)
      try {
        // 获取网关基本信息
        const infoResult = await getGatewayInfo()

        if (!infoResult.success) {
          throw new Error(infoResult.error || '查询网关信息失败')
        }
        setInfoData(infoResult.data)
        // 获取所有MAC地址
        const allMacAddresses = Array.from(
          new Set(infoResult.data.map(item => item.macaddr).filter(Boolean)),
        ).sort() as string[]
        setInitialMacAddresses(allMacAddresses)
        setMacAddresses(allMacAddresses)
        const configPromises = allMacAddresses.map(mac => fetchConfigForMac(mac, {}))
        const configResults = await Promise.all(configPromises)

        const initialConfig: { [mac: string]: GatewayConfig[] } = {}
        allMacAddresses.forEach((mac, index) => {
          initialConfig[mac] = configResults[index] || []
        })

        setInitialConfigData(initialConfig)
        setIsInitialDataLoaded(true)
        // 每个MAC地址调用接口
        await buildMatrixData(allMacAddresses, initialConfig, true)
      }
      catch (error) {
        toast.error((error as Error).message || '获取数据失败')
      }
      finally {
        setLoading(false)
      }
    }

    initData()
  }, [])

  // 网关配置数据查询函数（用于表单查询）
  const fetchData = async (filters: {
    mac?: string
    public?: string
    city?: string
    user?: string
    inner_ip?: string
  }, page: number = 1) => {
    setLoading(true)
    try {
      // 如果有初始数据，就本地筛选
      if (isInitialDataLoaded) {
        const { filteredMacs, filteredConfigs } = filterLocalData(filters)

        // 更新表格数据（扁平化所有配置数据）
        const allFilteredData = Object.values(filteredConfigs).flat()
        setData(allFilteredData)
        setTotalCount(allFilteredData.length)

        // 构建矩阵数据
        await buildMatrixData(filteredMacs, filteredConfigs, true)
      }
      else {
        // 如果没有初始数据，就接口查询
        const result = await getGatewayConfig(page, filters)

        if (!result.success) {
          throw new Error(result.error || '查询网关配置失败')
        }
        const processedData = processCityNames(result.data.items)
        const sortedData = [...processedData].sort(sortByInnerIp)

        setData(sortedData)
        setTotalCount(result.data.total)

        const filteredMacs = Array.from(
          new Set(sortedData.map(item => item.edge).filter(Boolean)),
        ).sort() as string[]

        await buildMatrixData(filteredMacs, {}, false)
      }
    }
    catch (error) {
      toast.error((error as Error).message || '获取网关配置失败')
    }
    finally {
      setLoading(false)
    }
  }

  const onSubmit = async (formData: FilterFormValues) => {
    const filters = {
      mac: formData.macaddr || '',
      public: formData.public || '',
      city: formData.city || '',
      user: formData.user || '',
      inner_ip: formData.inner_ip || '',
    }
    await fetchData(filters, 1)
  }
  return (
    <div className="flex flex-col bg-white shadow p-6 overflow-hidden">
      {/* 查询表单 */}
      <div className="flex gap-6">
        <div className="flex flex-3 rounded-lg bg-white">
          <Form {...form}>
            <form onSubmit={formHandleSubmit(onSubmit)}>
              <div className="flex gap-4">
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
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="text-gray-400 text-4xl mb-4">⏳</div>
          <p className="text-gray-600">正在查询网关配置信息...</p>
        </div>
      ) : matrixData.length > 0 ? (
        <>
          <div className="flex gap-6 overflow-hidden">
            {/* 二维矩阵表格 */}
            <div className="flex-3 flex flex-col overflow-hidden">
              <div className="flex gap-6 p-2 items-center justify-between text-sm">
                <div className="flex gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-blue-100 border border-blue-300 rounded"></div>
                    <span className="text-xs font-medium">蓝色：在用</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-green-100 border border-green-300 rounded"></div>
                    <span className="text-xs font-medium">绿色：空闲</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-yellow-100 border border-yellow-300 rounded"></div>
                    <span className="text-xs font-medium">黄色：更新</span>
                  </div>
                </div>
                <div className="flex items-center">
                  <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                  <span className="text-sm font-medium">在线 {infoData.filter(item => item.enable === 1).length}</span>
                </div>
                <div className="flex items-center">
                  <div className="w-3 h-3 bg-red-500 rounded-full mr-2"></div>
                  <span className="text-sm font-medium">离线 {infoData.filter(item => item.enable === 0).length}</span>
                </div>
                <div className="flex items-center">
                  <div className="text-sm text-gray-600">
                    当前<span className="font-semibold text-blue-600">{currentTotal}</span> 条 |
                    共 <span className="font-semibold text-blue-600">{totalCount}</span> 条记录
                  </div>
                </div>
              </div>

              <div className="flex border rounded-lg overflow-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50">
                      <TableHead className="text-xs text-gray-500 bg-gray-50 uppercase tracking-wider sticky top-0 left-0 z-50  border-r min-w-[110px] shadow-md">
                        端口
                      </TableHead>
                      {macAddresses.map((macaddr, index) => (
                        <TableHead
                          key={index}
                          className="text-xs text-gray-500 uppercase tracking-wider sticky top-0 z-30 bg-gray-50 text-center min-w-[110px] border-r"
                        >
                          {macaddr}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {matrixData.map((row, rowIndex) => (
                      <TableRow key={rowIndex} className="border-b">
                        <TableCell className="px-4 py-2 font-medium sticky left-0 z-40 border-r bg-white shadow-[2px_0_0_0_rgba(0,0,0,0.1)] min-w-[110px]">
                          <div className="flex justify-between items-center">
                            <span className="text-sm font-medium">{row.inner_ip || 'N/A'}</span>
                          </div>
                        </TableCell>
                        {macAddresses.map((macaddr, colIndex) => {
                          const configs = row.devices[macaddr] || []
                          if (configs.length === 0) {
                            return (
                              <TableCell
                                key={`${rowIndex}-${colIndex}`}
                                className="px-2 py-3 text-center min-w-[110px] border-r"
                              >
                                <div className="text-gray-400 text-sm py-6">-</div>
                              </TableCell>
                            )
                          }

                          return (
                            <TableCell
                              key={`${rowIndex}-${colIndex}`}
                              // className="p-2 min-w-[110px] border-r text-center hover:bg-blue-50"
                              className="px-2 py-3 text-center min-w-[110px] border-r"
                            >
                              <div className="space-y-2">
                                {configs.map((item, itemIndex) => {
                                  const statusConfig = {
                                    ischange: item.ischange === 0
                                      ? { bg: 'bg-green-100', border: 'border-green-200', text: 'text-green-800', label: '正常' }
                                      : { bg: 'bg-yellow-100', border: 'border-yellow-200', text: 'text-yellow-800', label: '更新' },
                                    isonline: item.isonline === 0
                                      ? { bg: 'bg-green-100', border: 'border-green-200', text: 'text-green-800', label: '空闲' }
                                      : { bg: 'bg-blue-100', border: 'border-blue-200', text: 'text-blue-800', label: '在用' },
                                  }

                                  return (
                                    <div key={itemIndex} className="flex flex-col gap-1 transition-shadow">
                                      <div className="flex justify-between items-center">
                                        <span className="text-sm font-medium">{item.public || 'N/A'}</span>
                                      </div>
                                      <div className="flex justify-between items-center">
                                        <span className="text-xs font-medium">{item.city || 'N/A'}</span>
                                      </div>
                                      <div className="flex justify-between items-center">
                                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${statusConfig.ischange.bg} ${statusConfig.ischange.text}`}>
                                          {statusConfig.ischange.label}
                                        </span>
                                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${statusConfig.isonline.bg} ${statusConfig.isonline.text}`}>
                                          {statusConfig.isonline.label}
                                        </span>
                                      </div>
                                    </div>
                                  )
                                })}
                              </div>
                            </TableCell>
                          )
                        })}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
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

export default function GatewayConfigs() {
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
