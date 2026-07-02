import { createBrowserRouter, Navigate } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import AuthLayout from '@/components/layout/AuthLayout'
import PageLoader from '@/components/ui/PageLoader'

// Lazy-load all pages for optimal code splitting
const Dashboard     = lazy(() => import('@/pages/Dashboard'))
const Portfolio     = lazy(() => import('@/pages/Portfolio'))
const Analysis      = lazy(() => import('@/pages/Analysis'))
const Charts        = lazy(() => import('@/pages/Charts'))
const AIAdvisor     = lazy(() => import('@/pages/AIAdvisor'))
const AIChat        = lazy(() => import('@/pages/AIChat'))
const Watchlist     = lazy(() => import('@/pages/Watchlist'))
const Dividends     = lazy(() => import('@/pages/Dividends'))
const Alerts        = lazy(() => import('@/pages/Alerts'))
const Reports       = lazy(() => import('@/pages/Reports'))
const History       = lazy(() => import('@/pages/History'))
const Settings      = lazy(() => import('@/pages/Settings'))
const MonteCarlo    = lazy(() => import('@/pages/MonteCarlo'))
const Login         = lazy(() => import('@/pages/auth/Login'))
const Register      = lazy(() => import('@/pages/auth/Register'))
const NotFound      = lazy(() => import('@/pages/NotFound'))

const Wrap = ({ children }: { children: React.ReactNode }) => (
  <Suspense fallback={<PageLoader />}>{children}</Suspense>
)

export const router = createBrowserRouter([
  {
    path: '/auth',
    element: <AuthLayout />,
    children: [
      { path: 'login',    element: <Wrap><Login /></Wrap> },
      { path: 'register', element: <Wrap><Register /></Wrap> },
    ],
  },
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true,           element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard',     element: <Wrap><Dashboard /></Wrap> },
      { path: 'portfolio',     element: <Wrap><Portfolio /></Wrap> },
      { path: 'analysis',      element: <Wrap><Analysis /></Wrap> },
      { path: 'charts',        element: <Wrap><Charts /></Wrap> },
      { path: 'ai-advisor',    element: <Wrap><AIAdvisor /></Wrap> },
      { path: 'ai-chat',       element: <Wrap><AIChat /></Wrap> },
      { path: 'monte-carlo',   element: <Wrap><MonteCarlo /></Wrap> },
      { path: 'watchlist',     element: <Wrap><Watchlist /></Wrap> },
      { path: 'dividends',     element: <Wrap><Dividends /></Wrap> },
      { path: 'alerts',        element: <Wrap><Alerts /></Wrap> },
      { path: 'reports',       element: <Wrap><Reports /></Wrap> },
      { path: 'history',       element: <Wrap><History /></Wrap> },
      { path: 'settings',      element: <Wrap><Settings /></Wrap> },
    ],
  },
  { path: '*', element: <Wrap><NotFound /></Wrap> },
])
