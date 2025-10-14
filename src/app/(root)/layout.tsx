'use client'

import { ReactNode, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { logout } from '@/actions/auth'
import { LogOut } from 'lucide-react'
import Link from 'next/link'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()
  const pathname = usePathname()

  const handleLogout = async () => {
    setIsLoading(true)
    try {
      const response = await logout()
      if (response) {
        router.push('/login')
        router.refresh()
      }
    }
    catch (error) {
      console.error('退出错误:', error)
    }
    finally {
      setIsLoading(false)
    }
  }

  const isActive = (path: string) => {
    return pathname === path
  }

  return (
    <div className="bg-gray-100 w-screen h-screen flex flex-col overflow-hidden">
      {/* 顶部导航栏 */}
      <nav className="bg-white flex-none border-b h-16 shadow-sm">
        <div className="px-4 sm:px-6">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center">
              <h1 className="text-xl font-bold text-gray-900">网络节点管理系统</h1>
            </div>

            {/* 简化的退出按钮 */}
            <button
              onClick={handleLogout}
              disabled={isLoading}
              className="flex items-center space-x-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 disabled:opacity-50 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              <span>{isLoading ? '退出中...' : '退出登录'}</span>
            </button>
          </div>
        </div>
      </nav>

      {/* 主要内容区域 */}
      <div className="flex flex-1 overflow-hidden">
        {/* 侧边栏 */}
        <div className="w-64 bg-gray-100 border-r border-gray-200 flex flex-col">
          <nav className="flex-1 p-4 space-y-2">
            <NavbarItem href="/gatewayinfo" active={isActive('/gatewayinfo')}>网关信息</NavbarItem>
            <NavbarItem href="/gatewayConfig" active={isActive('/gatewayConfig')}>网关配置</NavbarItem>
            <NavbarItem href="/gatewayMonitor" active={isActive('/gatewayMonitor')}>网关查询</NavbarItem>
            <NavbarItem href="/cityNodeStats" active={isActive('/cityNodeStats')}>城市信息</NavbarItem>
            <NavbarItem href="/allocationStatus" active={isActive('/allocationStatus')}>分配状态</NavbarItem>
            <NavbarItem href="/edge" active={isActive('/edge')}>节点信息</NavbarItem>
            <NavbarItem href="/settings" active={isActive('/settings')}>设置</NavbarItem>
          </nav>
        </div>

        {/* 内容区域 */}
        <div className="flex flex-3 w-full overflow-hidden">
          {children}
        </div>
      </div>
    </div>
  )
}

function NavbarItem(props: {
  href: string
  active: boolean
  children: ReactNode
}) {
  return (
    <Link
      href={props.href}
      className={`block px-3 py-2 rounded-md text-sm font-medium transition-colors ${
        props.active
          ? 'border-blue-500 text-blue-600'
          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
      }`}
    >
      {props.children}
    </Link>
  )
}
