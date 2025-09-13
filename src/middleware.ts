import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  const session = request.cookies.get('session')
  console.log(session, 'sessionsessionsession');

  // 保护的路由需要验证会话
  if (request.nextUrl.pathname.startsWith('/dashboard')) {
    if (!session?.value) {
      return NextResponse.redirect(new URL('/login', request.url))
    }
  }

  // 已登录用户重定向
  if (session?.value && (
    request.nextUrl.pathname === '/login' ||
    request.nextUrl.pathname === '/register'
  )) {
    console.log(session, 'sessionsessionsession');
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/dashboard/:path*', '/login', '/register']
}