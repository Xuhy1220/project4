// Mock 接口配置
import { rest } from 'msw'
import { setupWorker } from 'msw/browser'
import {
  fetchDashboardData,
  getStoreList,
  generateAbnormalOrders,
  generateRealTimeOrders
} from './data'

// API 基础路径
const API_BASE_URL = '/api'

// Mock 接口定义
const handlers = [
  // 获取仪表板数据
  rest.get(`${API_BASE_URL}/dashboard`, async (req, res, ctx) => {
    const storeId = req.url.searchParams.get('storeId')
    const timeRange = req.url.searchParams.get('timeRange') || 'today'

    try {
      const data = await fetchDashboardData(
        storeId ? parseInt(storeId) : null,
        timeRange
      )

      return res(
        ctx.status(200),
        ctx.json({
          code: 200,
          message: 'success',
          data: data
        })
      )
    } catch (error) {
      return res(
        ctx.status(500),
        ctx.json({
          code: 500,
          message: 'Internal Server Error',
          error: error.message
        })
      )
    }
  }),

  // 获取门店列表
  rest.get(`${API_BASE_URL}/stores`, async (req, res, ctx) => {
    try {
      const stores = getStoreList()

      return res(
        ctx.status(200),
        ctx.json({
          code: 200,
          message: 'success',
          data: stores
        })
      )
    } catch (error) {
      return res(
        ctx.status(500),
        ctx.json({
          code: 500,
          message: 'Internal Server Error',
          error: error.message
        })
      )
    }
  }),

  // 获取异常订单
  rest.get(`${API_BASE_URL}/abnormal-orders`, async (req, res, ctx) => {
    const storeId = req.url.searchParams.get('storeId')
    const limit = parseInt(req.url.searchParams.get('limit')) || 10

    try {
      const orders = generateAbnormalOrders(
        storeId ? parseInt(storeId) : null,
        limit
      )

      return res(
        ctx.status(200),
        ctx.json({
          code: 200,
          message: 'success',
          data: orders,
          pagination: {
            total: orders.length,
            page: 1,
            size: limit
          }
        })
      )
    } catch (error) {
      return res(
        ctx.status(500),
        ctx.json({
          code: 500,
          message: 'Internal Server Error',
          error: error.message
        })
      )
    }
  }),

  // 获取实时订单
  rest.get(`${API_BASE_URL}/realtime-orders`, async (req, res, ctx) => {
    const storeId = req.url.searchParams.get('storeId')
    const limit = parseInt(req.url.searchParams.get('limit')) || 10

    try {
      const orders = generateRealTimeOrders(
        storeId ? parseInt(storeId) : null,
        limit
      )

      return res(
        ctx.status(200),
        ctx.json({
          code: 200,
          message: 'success',
          data: orders
        })
      )
    } catch (error) {
      return res(
        ctx.status(500),
        ctx.json({
          code: 500,
          message: 'Internal Server Error',
          error: error.message
        })
      )
    }
  }),

  // 处理异常订单
  rest.post(`${API_BASE_URL}/abnormal-orders/:id/process`, async (req, res, ctx) => {
    const orderId = req.params.id
    const { action, notes } = await req.json()

    try {
      // 模拟处理逻辑
      await new Promise(resolve => setTimeout(resolve, 500))

      return res(
        ctx.status(200),
        ctx.json({
          code: 200,
          message: 'success',
          data: {
            id: orderId,
            action: action,
            notes: notes,
            processedAt: new Date().toISOString()
          }
        })
      )
    } catch (error) {
      return res(
        ctx.status(500),
        ctx.json({
          code: 500,
          message: 'Internal Server Error',
          error: error.message
        })
      )
    }
  }),

  // 获取核心指标
  rest.get(`${API_BASE_URL}/core-metrics`, async (req, res, ctx) => {
    const storeId = req.url.searchParams.get('storeId')
    const timeRange = req.url.searchParams.get('timeRange') || 'today'

    try {
      const { generateCoreMetrics } = await import('./data')
      const metrics = generateCoreMetrics(
        storeId ? parseInt(storeId) : null,
        timeRange
      )

      return res(
        ctx.status(200),
        ctx.json({
          code: 200,
          message: 'success',
          data: metrics
        })
      )
    } catch (error) {
      return res(
        ctx.status(500),
        ctx.json({
          code: 500,
          message: 'Internal Server Error',
          error: error.message
        })
      )
    }
  }),

  // 获取菜品排行
  rest.get(`${API_BASE_URL}/dish-ranking`, async (req, res, ctx) => {
    const storeId = req.url.searchParams.get('storeId')
    const timeRange = req.url.searchParams.get('timeRange') || 'today'
    const limit = parseInt(req.url.searchParams.get('limit')) || 10

    try {
      const { generateDishRankingData } = await import('./data')
      const ranking = generateDishRankingData(
        storeId ? parseInt(storeId) : null,
        timeRange,
        limit
      )

      return res(
        ctx.status(200),
        ctx.json({
          code: 200,
          message: 'success',
          data: ranking
        })
      )
    } catch (error) {
      return res(
        ctx.status(500),
        ctx.json({
          code: 500,
          message: 'Internal Server Error',
          error: error.message
        })
      )
    }
  }),

  // 获取客流趋势
  rest.get(`${API_BASE_URL}/customer-trend`, async (req, res, ctx) => {
    const storeId = req.url.searchParams.get('storeId')
    const timeRange = req.url.searchParams.get('timeRange') || 'today'

    try {
      const { generateCustomerTrendData } = await import('./data')
      const trend = generateCustomerTrendData(
        storeId ? parseInt(storeId) : null,
        timeRange
      )

      return res(
        ctx.status(200),
        ctx.json({
          code: 200,
          message: 'success',
          data: trend
        })
      )
    } catch (error) {
      return res(
        ctx.status(500),
        ctx.json({
          code: 500,
          message: 'Internal Server Error',
          error: error.message
        })
      )
    }
  })
]

// 创建 Mock Service Worker
export const worker = setupWorker(...handlers)

// 启动 Mock Server（开发环境）
if (process.env.NODE_ENV === 'development') {
  worker.start({
    onUnhandledRequest: 'bypass', // 绕过未处理的请求
    quiet: true // 静默模式，不显示控制台日志
  }).then(() => {
    console.log('[MSW] Mock Service Worker 已启动')
  }).catch(error => {
    console.error('[MSW] Mock Service Worker 启动失败:', error)
  })
}

// 导出 handlers 供其他地方使用
export { handlers }
