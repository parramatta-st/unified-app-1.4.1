import { NextRequest, NextResponse } from 'next/server';

export function middleware(req: NextRequest) {
  const url = req.nextUrl;
  const isApi = url.pathname.startsWith('/api/');
  const isLogin = url.pathname.startsWith('/login');
  const isStatic = url.pathname.startsWith('/_next') || url.pathname === '/favicon.ico';

  if (isApi || isLogin || isStatic) return NextResponse.next();

  const session = req.cookies.get('st_session')?.value;
  if (!session) {
    const redirectUrl = new URL('/login', req.url);
    if (url.pathname && url.pathname !== '/') redirectUrl.searchParams.set('next', url.pathname);
    return NextResponse.redirect(redirectUrl);
  }
  return NextResponse.next();
}
