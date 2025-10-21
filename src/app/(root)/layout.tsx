'use client'

import { ReactNode, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { logout } from '@/actions/auth'
import { LayoutDashboardIcon, LogOutIcon, User2Icon } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { DoorClosedIcon } from 'lucide-react'
import { DoorClosedLockedIcon } from 'lucide-react'
import { DoorOpenIcon } from 'lucide-react'
import { MapPinnedIcon } from 'lucide-react'
import { ContainerIcon } from 'lucide-react'
import { GitForkIcon } from 'lucide-react'
import { SettingsIcon } from 'lucide-react'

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
    <div className="w-screen h-screen flex flex-col">

      {/* 顶部导航栏 */}
      <header className="flex-none basis-16 border-b">
        <div className="px-4 sm:px-6">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center">
              <h1 className="text-xl font-bold text-gray-900">网络节点管理系统</h1>
            </div>

            <button
              onClick={handleLogout}
              disabled={isLoading}
              className="flex items-center space-x-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 disabled:opacity-50 transition-colors"
            >
              <LogOutIcon className="h-4 w-4" />
              <span>{isLoading ? '退出中...' : '退出登录'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* 主要内容区域 */}
      <div className="flex-auto overflow-hidden flex">
        {/* 侧边栏 */}
        <nav className="flex-none basis-64 border-r flex flex-col p-3">
          <NavbarTitle>路由节点</NavbarTitle>
          <NavbarItem href="/cityNodeStats" active={isActive('/cityNodeStats')}><MapPinnedIcon size={20} />城市信息</NavbarItem>
          <NavbarTitle>代理网关</NavbarTitle>
          <NavbarItem href="/gatewayinfo" active={isActive('/gatewayinfo')}><DoorClosedIcon size={20} />网关列表</NavbarItem>
          <NavbarItem href="/gatewayConfig" active={isActive('/gatewayConfig')}><DoorClosedLockedIcon size={20} />网关配置</NavbarItem>
          <NavbarItem href="/gatewayMonitor" active={isActive('/gatewayMonitor')}><LayoutDashboardIcon size={20} />配置总览</NavbarItem>
          <NavbarTitle>边缘节点</NavbarTitle>
          <NavbarItem href="/edge" active={isActive('/edge')}><GitForkIcon size={20} />节点列表</NavbarItem>
          <NavbarItem href="/allocationStatus" active={isActive('/allocationStatus')}><ContainerIcon size={20} />分配状态</NavbarItem>
          <NavbarTitle>其他</NavbarTitle>
          <NavbarItem href="/settings" active={isActive('/settings')}><User2Icon size={20} />用户管理</NavbarItem>
        </nav>

        {/* 内容区域 */}
        <main className="flex-auto overflow-hidden">
          {children}
        </main>
      </div>
    </div>
  )
}

function NavbarTitle(props: {
  children: ReactNode
}) {
  return (
    <h3 className="text-sm text-weak h-8 flex items-end px-2 pb-1">
      {props.children}
    </h3>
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
      className={cn(
        'transition-colors duration-150 ease-in-out',
        'h-10 rounded-md text-sm flex items-center p-2 gap-2',
        props.active
          ? 'text-primary bg-primary/10'
          : 'hover:bg-muted',
      )}
    >
      {props.children}
    </Link>
  )
}
