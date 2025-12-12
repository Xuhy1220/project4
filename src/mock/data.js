// Mock 数据生成模块
import { faker } from '@faker-js/faker'

// 设置区域设置为中文
faker.locale = 'zh_CN'

// 门店列表
const storeList = [
  { id: 1, name: '朝阳门店', region: '朝阳区', address: '朝阳区建国路88号', manager: '张经理', phone: '13800138001' },
  { id: 2, name: '海淀黄庄店', region: '海淀区', address: '海淀区中关村大街1号', manager: '李经理', phone: '13800138002' },
  { id: 3, name: '西直门凯德店', region: '西城区', address: '西城区西直门外大街1号', manager: '王经理', phone: '13800138003' },
  { id: 4, name: '东直门来福士店', region: '东城区', address: '东城区东直门南大街1号', manager: '赵经理', phone: '13800138004' },
  { id: 5, name: '五道口店', region: '海淀区', address: '海淀区成府路28号', manager: '刘经理', phone: '13800138005' },
  { id: 6, name: '三里屯SOHO店', region: '朝阳区', address: '朝阳区工体北路8号', manager: '陈经理', phone: '13800138006' },
  { id: 7, name: '国贸店', region: '朝阳区', address: '朝阳区建国门外大街1号', manager: '杨经理', phone: '13800138007' },
  { id: 8, name: '王府井店', region: '东城区', address: '东城区王府井大街138号', manager: '黄经理', phone: '13800138008' },
  { id: 9, name: '西单大悦城店', region: '西城区', address: '西城区西单北大街131号', manager: '周经理', phone: '13800138009' },
  { id: 10, name: '上地嘉华店', region: '海淀区', address: '海淀区农大南路1号', manager: '吴经理', phone: '13800138010' }
]

// 菜品列表
const dishList = [
  { id: 1, name: '招牌红烧肉', category: '荤菜', price: 48.00 },
  { id: 2, name: '宫保鸡丁', category: '荤菜', price: 32.00 },
  { id: 3, name: '麻婆豆腐', category: '素菜', price: 18.00 },
  { id: 4, name: '清蒸鲈鱼', category: '海鲜', price: 68.00 },
  { id: 5, name: '糖醋排骨', category: '荤菜', price: 38.00 },
  { id: 6, name: '白灼虾', category: '海鲜', price: 58.00 },
  { id: 7, name: '红烧狮子头', category: '荤菜', price: 42.00 },
  { id: 8, name: '清炒时蔬', category: '素菜', price: 15.00 },
  { id: 9, name: '蒜蓉粉丝扇贝', category: '海鲜', price: 52.00 },
  { id: 10, name: '干煸四季豆', category: '素菜', price: 16.00 },
  { id: 11, name: '水煮牛肉', category: '荤菜', price: 45.00 },
  { id: 12, name: '香煎小黄鱼', category: '海鲜', price: 36.00 },
  { id: 13, name: '土豆烧牛腩', category: '荤菜', price: 55.00 },
  { id: 14, name: '地三鲜', category: '素菜', price: 20.00 },
  { id: 15, name: '红烧带鱼', category: '海鲜', price: 38.00 }
]

// 区域列表
const regionList = [
  '朝阳区', '海淀区', '西城区', '东城区', '丰台区', '石景山区', '昌平区', '大兴区', '通州区'
]

/**
 * 生成随机日期
 * @param {number} days - 过去几天
 */
function randomDate(days = 30) {
  const end = new Date()
  const start = new Date()
  start.setDate(end.getDate() - days)
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()))
}

/**
 * 生成随机金额
 * @param {number} min - 最小值
 * @param {number} max - 最大值
 * @param {number} decimals - 小数位数
 */
function randomAmount(min, max, decimals = 2) {
  const amount = Math.random() * (max - min) + min
  return parseFloat(amount.toFixed(decimals))
}

/**
 * 生成核心指标数据
 * @param {number} storeId - 门店ID（可选）
 * @param {string} timeRange - 时间范围：'today' | 'week' | 'month'
 */
export function generateCoreMetrics(storeId = null, timeRange = 'today') {
  let baseAmount = 0
  let baseCustomers = 0
  let baseOrderCount = 0

  // 根据时间范围设置基数
  switch (timeRange) {
    case 'today':
      baseAmount = storeId ? 5000 : 50000
      baseCustomers = storeId ? 150 : 1500
      baseOrderCount = storeId ? 120 : 1200
      break
    case 'week':
      baseAmount = storeId ? 35000 : 350000
      baseCustomers = storeId ? 1000 : 10000
      baseOrderCount = storeId ? 850 : 8500
      break
    case 'month':
      baseAmount = storeId ? 150000 : 1500000
      baseCustomers = storeId ? 4500 : 45000
      baseOrderCount = storeId ? 3800 : 38000
      break
  }

  // 添加随机波动（±15%）
  const fluctuation = 0.15
  const salesAmount = baseAmount * (1 + (Math.random() - 0.5) * fluctuation * 2)
  const customerCount = Math.floor(baseCustomers * (1 + (Math.random() - 0.5) * fluctuation * 2))
  const orderCount = Math.floor(baseOrderCount * (1 + (Math.random() - 0.5) * fluctuation * 2))
  const avgOrderAmount = orderCount > 0 ? salesAmount / orderCount : 0
  const avgCustomerAmount = customerCount > 0 ? salesAmount / customerCount : 0

  // 计算同比增长（随机 ±20%）
  const salesGrowth = (Math.random() - 0.5) * 0.4
  const customerGrowth = (Math.random() - 0.5) * 0.4
  const orderGrowth = (Math.random() - 0.5) * 0.4

  return {
    salesAmount: parseFloat(salesAmount.toFixed(2)),
    salesGrowth: parseFloat(salesGrowth.toFixed(4)),
    customerCount,
    customerGrowth: parseFloat(customerGrowth.toFixed(4)),
    orderCount,
    orderGrowth: parseFloat(orderGrowth.toFixed(4)),
    avgOrderAmount: parseFloat(avgOrderAmount.toFixed(2)),
    avgCustomerAmount: parseFloat(avgCustomerAmount.toFixed(2))
  }
}

/**
 * 生成区域热力图数据
 * @param {string} timeRange - 时间范围
 */
export function generateRegionHeatmapData(timeRange = 'today') {
  const baseValue = timeRange === 'today' ? 100 : timeRange === 'week' ? 700 : 3000

  return regionList.map(region => {
    // 朝阳、海淀、西城、东城作为核心区域，值更高
    const isCoreRegion = ['朝阳区', '海淀区', '西城区', '东城区'].includes(region)
    const multiplier = isCoreRegion ? 1.8 : Math.random() * 1.2 + 0.3

    return {
      name: region,
      value: Math.floor(baseValue * multiplier),
      salesAmount: parseFloat((baseValue * multiplier * randomAmount(30, 80)).toFixed(2)),
      customerCount: Math.floor(baseValue * multiplier * randomAmount(0.8, 1.2))
    }
  }).sort((a, b) => b.value - a.value)
}

/**
 * 生成客流趋势数据
 * @param {number} storeId - 门店ID（可选）
 * @param {string} timeRange - 时间范围：'today' | 'week' | 'month'
 */
export function generateCustomerTrendData(storeId = null, timeRange = 'today') {
  let dataPoints = 0
  let timeFormat = ''
  let baseValue = 0

  switch (timeRange) {
    case 'today':
      dataPoints = 24 // 按小时
      timeFormat = 'HH:00'
      baseValue = storeId ? 15 : 150
      break
    case 'week':
      dataPoints = 7 // 按天
      timeFormat = 'MM-DD'
      baseValue = storeId ? 150 : 1500
      break
    case 'month':
      dataPoints = 30 // 按天
      timeFormat = 'MM-DD'
      baseValue = storeId ? 50 : 500
      break
  }

  const now = new Date()
  const data = []

  for (let i = 0; i < dataPoints; i++) {
    const time = new Date(now)
    let timeLabel = ''

    switch (timeRange) {
      case 'today':
        time.setHours(time.getHours() - (dataPoints - 1 - i))
        timeLabel = `${String(time.getHours()).padStart(2, '0')}:00`
        break
      case 'week':
        time.setDate(time.getDate() - (dataPoints - 1 - i))
        timeLabel = `${String(time.getMonth() + 1).padStart(2, '0')}-${String(time.getDate()).padStart(2, '0')}`
        break
      case 'month':
        time.setDate(time.getDate() - (dataPoints - 1 - i))
        timeLabel = `${String(time.getMonth() + 1).padStart(2, '0')}-${String(time.getDate()).padStart(2, '0')}`
        break
    }

    // 添加周期性波动
    let fluctuation = 0
    if (timeRange === 'today') {
      // 一天内的波动：早餐(7-9)、午餐(11-13)、晚餐(17-19)高峰期
      const hour = time.getHours()
      if ((hour >= 7 && hour <= 9) || (hour >= 11 && hour <= 13) || (hour >= 17 && hour <= 19)) {
        fluctuation = Math.random() * 0.8 + 0.8 // 高峰期1.6-2.4倍
      } else if (hour >= 22 || hour <= 6) {
        fluctuation = Math.random() * 0.3 + 0.05 // 深夜凌晨低峰期0.05-0.35倍
      } else {
        fluctuation = Math.random() * 0.6 + 0.3 // 其他时间0.3-0.9倍
      }
    } else if (timeRange === 'week') {
      // 一周内的波动：周末(5-6)比工作日高
      const day = time.getDay() // 0-6，0是周日
      const isWeekend = day === 0 || day === 6
      fluctuation = isWeekend ? Math.random() * 0.5 + 1.2 : Math.random() * 0.4 + 0.8
    } else {
      // 一月内的随机波动
      fluctuation = Math.random() * 0.8 + 0.4
    }

    const value = Math.max(0, Math.floor(baseValue * fluctuation))

    data.push({
      time: timeLabel,
      value,
      growth: parseFloat((Math.random() - 0.5) * 0.6).toFixed(4) // 随机增长率 ±30%
    })
  }

  return data
}

/**
 * 生成菜品排行数据
 * @param {number} storeId - 门店ID（可选）
 * @param {string} timeRange - 时间范围
 * @param {number} limit - 返回数量
 */
export function generateDishRankingData(storeId = null, timeRange = 'today', limit = 10) {
  const baseSales = timeRange === 'today' ? 20 : timeRange === 'week' ? 150 : 600

  // 随机打乱菜品列表
  const shuffledDishes = [...dishList].sort(() => Math.random() - 0.5)

  return shuffledDishes.slice(0, limit).map((dish, index) => {
    // 前3名销量更高
    const multiplier = index < 3 ? Math.random() * 1.5 + 1.5 : Math.random() * 1.2 + 0.4
    const salesVolume = Math.floor(baseSales * multiplier)
    const totalAmount = parseFloat((salesVolume * dish.price).toFixed(2))
    const salesGrowth = parseFloat((Math.random() - 0.5) * 0.6).toFixed(4) // ±30%

    return {
      rank: index + 1,
      dishId: dish.id,
      dishName: dish.name,
      category: dish.category,
      price: dish.price,
      salesVolume,
      totalAmount,
      salesGrowth
    }
  }).sort((a, b) => b.salesVolume - a.salesVolume)
}

/**
 * 生成异常订单数据
 * @param {number} storeId - 门店ID（可选）
 * @param {number} limit - 返回数量
 */
export function generateAbnormalOrders(storeId = null, limit = 10) {
  const abnormalTypes = [
    { type: 'price_anomaly', name: '价格异常', severity: 'high' },
    { type: 'quantity_anomaly', name: '数量异常', severity: 'medium' },
    { type: 'time_anomaly', name: '超时未支付', severity: 'medium' },
    { type: 'refund_anomaly', name: '异常退款', severity: 'high' },
    { type: 'suspicious_activity', name: '可疑交易', severity: 'high' }
  ]

  const orders = []
  const count = storeId ? Math.min(limit, 5) : limit

  for (let i = 0; i < count; i++) {
    const orderTime = randomDate(1) // 最近1天
    const abnormalType = abnormalTypes[Math.floor(Math.random() * abnormalTypes.length)]
    const relatedStore = storeId ? storeList.find(s => s.id === storeId) : storeList[Math.floor(Math.random() * storeList.length)]

    // 生成异常描述
    let description = ''
    switch (abnormalType.type) {
      case 'price_anomaly':
        description = `订单金额异常，单价超出正常范围 ${randomAmount(100, 500).toFixed(2)}%`
        break
      case 'quantity_anomaly':
        description = `购买数量异常，单次购买 ${Math.floor(Math.random() * 50) + 20} 份，超出正常购买量`
        break
      case 'time_anomaly':
        description = `订单超时未支付，已超过 ${Math.floor(Math.random() * 24) + 1} 小时`
        break
      case 'refund_anomaly':
        description = `异常退款申请，订单完成后 ${Math.floor(Math.random() * 72) + 1} 小时申请退款`
        break
      case 'suspicious_activity':
        description = `可疑交易行为，短时间内多次下单并取消，已检测到 ${Math.floor(Math.random() * 10) + 3} 次异常操作`
        break
    }

    orders.push({
      id: `ABN${Date.now()}${String(i).padStart(3, '0')}`,
      orderId: `ORD${Date.now()}${String(i).padStart(3, '0')}`,
      storeId: relatedStore.id,
      storeName: relatedStore.name,
      customerName: faker.name.findName(),
      customerPhone: faker.phone.phoneNumber('13#########'),
      orderTime: orderTime.toISOString(),
      amount: randomAmount(50, 1000).toFixed(2),
      abnormalType: abnormalType.type,
      abnormalTypeName: abnormalType.name,
      severity: abnormalType.severity, // 'low' | 'medium' | 'high'
      description: description,
      status: Math.random() > 0.5 ? 'pending' : 'processing', // 'pending' | 'processing' | 'resolved' | 'dismissed'
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    })
  }

  // 按时间倒序排列
  return orders.sort((a, b) => new Date(b.orderTime) - new Date(a.orderTime))
}

/**
 * 生成实时订单数据
 * @param {number} storeId - 门店ID（可选）
 * @param {number} count - 生成数量
 */
export function generateRealTimeOrders(storeId = null, count = 5) {
  const orders = []

  for (let i = 0; i < count; i++) {
    const orderTime = new Date(Date.now() - Math.random() * 3600000) // 过去1小时内
    const relatedStore = storeId ? storeList.find(s => s.id === storeId) : storeList[Math.floor(Math.random() * storeList.length)]

    // 随机选择菜品
    const selectedDishes = []
    const dishCount = Math.floor(Math.random() * 4) + 1 // 1-4个菜品

    for (let j = 0; j < dishCount; j++) {
      const dish = dishList[Math.floor(Math.random() * dishList.length)]
      const quantity = Math.floor(Math.random() * 3) + 1 // 1-3份
      selectedDishes.push({
        dishId: dish.id,
        dishName: dish.name,
        price: dish.price,
        quantity: quantity,
        amount: (dish.price * quantity).toFixed(2)
      })
    }

    const totalAmount = selectedDishes.reduce((sum, item) => sum + parseFloat(item.amount), 0)

    orders.push({
      id: `ORD${Date.now()}${String(i).padStart(3, '0')}`,
      storeId: relatedStore.id,
      storeName: relatedStore.name,
      customerName: faker.name.findName(),
      customerPhone: faker.phone.phoneNumber('13#########'),
      orderTime: orderTime.toISOString(),
      dishes: selectedDishes,
      totalAmount: totalAmount.toFixed(2),
      paymentMethod: Math.random() > 0.5 ? 'wechat' : 'alipay',
      status: 'completed',
      createdAt: orderTime.toISOString()
    })
  }

  // 按时间倒序排列
  return orders.sort((a, b) => new Date(b.orderTime) - new Date(a.orderTime))
}

/**
 * 生成门店列表数据
 */
export function getStoreList() {
  return storeList.map(store => ({
    ...store,
    // 添加实时状态信息
    status: Math.random() > 0.1 ? 'online' : 'offline', // 90% 在线
    currentCustomers: Math.floor(Math.random() * 50) + 10, // 当前客流 10-60
    orderProcessing: Math.floor(Math.random() * 20) + 2, // 处理中订单 2-22
    avgWaitTime: Math.floor(Math.random() * 15) + 5 // 平均等待时间 5-20分钟
  }))
}

/**
 * 生成菜品分类统计数据
 * @param {number} storeId - 门店ID（可选）
 * @param {string} timeRange - 时间范围
 */
export function generateCategoryStatistics(storeId = null, timeRange = 'today') {
  const categories = ['荤菜', '素菜', '海鲜', '汤品', '主食', '饮品']
  const baseValue = timeRange === 'today' ? 50 : timeRange === 'week' ? 350 : 1500

  return categories.map(category => {
    const salesVolume = Math.floor(baseValue * (Math.random() * 1.2 + 0.4))
    const salesAmount = parseFloat((salesVolume * randomAmount(20, 60)).toFixed(2))
    const proportion = parseFloat((salesVolume / (baseValue * categories.length)).toFixed(4))

    return {
      category,
      salesVolume,
      salesAmount,
      proportion
    }
  }).sort((a, b) => b.salesAmount - a.salesAmount)
}

/**
 * 生成支付方式统计数据
 * @param {number} storeId - 门店ID（可选）
 * @param {string} timeRange - 时间范围
 */
export function generatePaymentStatistics(storeId = null, timeRange = 'today') {
  const paymentMethods = [
    { name: '微信支付', value: 'wechat' },
    { name: '支付宝', value: 'alipay' },
    { name: '现金', value: 'cash' },
    { name: '银行卡', value: 'card' },
    { name: '其他', value: 'other' }
  ]

  // 微信和支付宝占比更高
  const weights = [35, 30, 15, 12, 8]
  const totalOrders = storeId ? 200 : 2000

  return paymentMethods.map((method, index) => {
    const orderCount = Math.floor((weights[index] / 100) * totalOrders * (Math.random() * 0.2 + 0.9))
    const amount = parseFloat((orderCount * randomAmount(30, 80)).toFixed(2))
    const proportion = parseFloat((orderCount / totalOrders).toFixed(4))

    return {
      name: method.name,
      value: method.value,
      orderCount,
      amount,
      proportion
    }
  }).sort((a, b) => b.amount - a.amount)
}

/**
 * 生成时段分析数据
 * @param {number} storeId - 门店ID（可选）
 * @param {string} timeRange - 时间范围
 */
export function generateTimePeriodAnalysis(storeId = null, timeRange = 'today') {
  const timePeriods = [
    { name: '早餐(6-9)', start: 6, end: 9 },
    { name: '早茶(9-11)', start: 9, end: 11 },
    { name: '午餐(11-14)', start: 11, end: 14 },
    { name: '下午茶(14-17)', start: 14, end: 17 },
    { name: '晚餐(17-21)', start: 17, end: 21 },
    { name: '夜宵(21-24)', start: 21, end: 24 },
    { name: '深夜(0-6)', start: 0, end: 6 }
  ]

  return timePeriods.map(period => {
    // 午餐和晚餐是高峰期
    const isPeak = period.name.includes('午餐') || period.name.includes('晚餐')
    const multiplier = isPeak ? Math.random() * 0.8 + 1.5 : Math.random() * 0.6 + 0.3

    const baseOrders = storeId ? 50 : 500
    const orderCount = Math.floor(baseOrders * multiplier)
    const salesAmount = parseFloat((orderCount * randomAmount(30, 70)).toFixed(2))
    const customerCount = Math.floor(orderCount * randomAmount(0.9, 1.3))
    const avgOrderAmount = parseFloat((salesAmount / orderCount).toFixed(2))

    return {
      ...period,
      orderCount,
      salesAmount,
      customerCount,
      avgOrderAmount,
      peak: isPeak
    }
  }).sort((a, b) => b.salesAmount - a.salesAmount)
}

/**
 * 生成完整的仪表板数据
 * @param {number} storeId - 门店ID（可选）
 * @param {string} timeRange - 时间范围
 */
export function generateDashboardData(storeId = null, timeRange = 'today') {
  return {
    coreMetrics: generateCoreMetrics(storeId, timeRange),
    regionHeatmap: generateRegionHeatmapData(timeRange),
    customerTrend: generateCustomerTrendData(storeId, timeRange),
    dishRanking: generateDishRankingData(storeId, timeRange, 10),
    abnormalOrders: generateAbnormalOrders(storeId, 10),
    realTimeOrders: generateRealTimeOrders(storeId, 5),
    categoryStatistics: generateCategoryStatistics(storeId, timeRange),
    paymentStatistics: generatePaymentStatistics(storeId, timeRange),
    timePeriodAnalysis: generateTimePeriodAnalysis(storeId, timeRange),
    storeList: getStoreList(),
    timestamp: new Date().toISOString()
  }
}

/**
 * 模拟 API 延迟
 * @param {number} min - 最小延迟（毫秒）
 * @param {number} max - 最大延迟（毫秒）
 */
export function simulateApiDelay(min = 300, max = 1000) {
  return new Promise(resolve => {
    setTimeout(resolve, Math.random() * (max - min) + min)
  })
}

/**
 * 模拟获取数据的 API
 * @param {number} storeId - 门店ID（可选）
 * @param {string} timeRange - 时间范围
 */
export async function fetchDashboardData(storeId = null, timeRange = 'today') {
  await simulateApiDelay()
  return generateDashboardData(storeId, timeRange)
}

// 默认导出
export default {
  storeList,
  dishList,
  regionList,
  generateCoreMetrics,
  generateRegionHeatmapData,
  generateCustomerTrendData,
  generateDishRankingData,
  generateAbnormalOrders,
  generateRealTimeOrders,
  getStoreList,
  generateCategoryStatistics,
  generatePaymentStatistics,
  generateTimePeriodAnalysis,
  generateDashboardData,
  simulateApiDelay,
  fetchDashboardData
}
