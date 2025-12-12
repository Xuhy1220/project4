<template>
  <div class="dashboard-container">
    <!-- 顶部导航栏 -->
    <header class="dashboard-header">
      <div class="header-left">
        <h1 class="dashboard-title">餐饮连锁门店实时运营大屏</h1>
      </div>
      <div class="header-right">
        <div class="current-time">{{ currentTime }}</div>
        <AutoRefresh
          :default-active="true"
          :default-interval="30"
          :on-refresh="handleAutoRefresh"
        />
      </div>
    </header>

    <!-- 筛选面板 -->
    <div class="filter-panel-container">
      <FilterPanel
        :store-options="storeOptions"
        :default-stores="selectedStores"
        :default-time-range="selectedTimeRange"
        :default-data-types="selectedDataTypes"
        @apply="handleFilterApply"
        @reset="handleFilterReset"
      />
    </div>

    <!-- 主要内容区域 -->
    <main class="dashboard-main">
      <!-- 第一行：核心指标 -->
      <section class="dashboard-section">
        <CoreMetrics :metrics="coreMetrics" />
      </section>

      <!-- 第二行：区域 热力图 + 客流趋势 -->
      <section class="dashboard-section">
        <div class="section-card">
          <RegionHeatmap
            :data="regionHeatmapData"
            title="区域热力图"
            :show-legend="true"
            :show-growth="true"
            :grid-rows="3"
            :grid-cols="3"
            @region-click="handleRegionClick"
            @metric-change="handleMetricChange"
          />
        </div>
        <div class="section-card">
          <CustomerTrend
            :data="customerTrendData"
            title="客流趋势"
            :show-time-range="true"
            :show-metric-selector="true"
            :show-comparison="true"
            :show-statistics="true"
            @time-range-change="handleTimeRangeChange"
            @metric-change="handleMetricChange"
          />
        </div>
      </section>

      <!-- 第三行：菜品排行 + 异常订单监控 -->
      <section class="dashboard-section">
        <div class="section-card">
          <DishRanking
            :data="dishRankingData"
            title="菜品排行"
            :show-time-range="true"
            :show-metric-selector="true"
            :show-growth="true"
            :default-metric="selectedMetric"
            :default-page-size="10"
            @time-range-change="handleTimeRangeChange"
            @metric-change="handleMetricChange"
          />
        </div>
        <div class="section-card">
          <AbnormalOrderMonitor
            :data="abnormalOrderData"
            title="异常订单监控"
            :default-page-size="10"
            @filter-change="handleFilterChange"
            @refresh="handleAbnormalOrderRefresh"
            @process-order="handleProcessOrder"
            @ignore-order="handleIgnoreOrder"
          />
        </div>
      </section>

      <!-- 第四行：其他图表（可选） -->
      <section class="dashboard-section" v-if="showAdditionalCharts">
        <div class="section-card">
          <!-- 可以添加更多图表组件 -->
        </div>
        <div class="section-card">
          <!-- 可以添加更多图表组件 -->
        </div>
      </section>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import CoreMetrics from '@/components/CoreMetrics.vue'
import RegionHeatmap from '@/components/RegionHeatmap.vue'
import CustomerTrend from '@/components/CustomerTrend.vue'
import DishRanking from '@/components/DishRanking.vue'
import FilterPanel from '@/components/FilterPanel.vue'
import AbnormalOrderMonitor from '@/components/AbnormalOrderMonitor.vue'
import AutoRefresh from '@/components/AutoRefresh.vue'
import { generateDashboardData, getStoreList } from '@/mock/data.js'
import { debounce } from '@/utils/screen.js'

// Refs
const currentTime = ref('')
const storeOptions = ref([])
const selectedStores = ref([])
const selectedTimeRange = ref('today')
const selectedDataTypes = ref(['sales', 'customers', 'orders', 'dishes'])
const selectedMetric = ref('salesVolume')
const showAdditionalCharts = ref(false)
const dashboardData = ref(null)
const isLoading = ref(false)

// 计算属性
const coreMetrics = computed(() => {
  if (!dashboardData.value?.coreMetrics) return []

  const { coreMetrics } = dashboardData.value

  return [
    {
      key: 'salesAmount',
      label: '总销售额',
      value: coreMetrics.salesAmount,
      format: 'currency',
      unit: '元',
      growth: coreMetrics.salesGrowth,
      icon: 'Money'
    },
    {
      key: 'customerCount',
      label: '总客流量',
      value: coreMetrics.customerCount,
      format: 'number',
      unit: '人',
      growth: coreMetrics.customerGrowth,
      icon: 'User'
    },
    {
      key: 'orderCount',
      label: '总订单数',
      value: coreMetrics.orderCount,
      format: 'number',
      unit: '单',
      growth: coreMetrics.orderGrowth,
      icon: 'ShoppingCart'
    },
    {
      key: 'avgOrderAmount',
      label: '平均客单价',
      value: coreMetrics.avgOrderAmount,
      format: 'decimal',
      unit: '元/单',
      icon: 'DollarSign'
    },
    {
      key: 'avgCustomerAmount',
      label: '平均每人消费',
      value: coreMetrics.avgCustomerAmount,
      format: 'decimal',
      unit: '元/人',
      icon: 'CreditCard'
    },
    {
      key: 'orderCustomerRatio',
      label: '订单客户比例',
      value: coreMetrics.orderCount > 0 ? parseFloat((coreMetrics.orderCount / coreMetrics.customerCount).toFixed(2)) : 0,
      format: 'percent',
      unit: '',
      icon: 'Percent'
    }
  ]
})

const regionHeatmapData = computed(() => {
  return dashboardData.value?.regionHeatmap || []
})

const customerTrendData = computed(() => {
  return dashboardData.value?.customerTrend || []
})

const dishRankingData = computed(() => {
  return dashboardData.value?.dishRanking || []
})

const abnormalOrderData = computed(() => {
  return dashboardData.value?.abnormalOrders || []
})

// 方法
const updateCurrentTime = () => {
  const now = new Date()
  const hours = String(now.getHours()).padStart(2, '0')
  const minutes = String(now.getMinutes()).padStart(2, '0')
  const seconds = String(now.getSeconds()).padStart(2, '0')
  currentTime.value = `${hours}:${minutes}:${seconds}`
}

const loadDashboardData = async () => {
  isLoading.value = true
  try {
    // 模拟 API 延迟
    await new Promise(resolve => setTimeout(resolve, 500))

    // 生成 Mock 数据
    const data = generateDashboardData(
      selectedStores.value.length > 0 ? selectedStores.value : null,
      selectedTimeRange.value
    )

    dashboardData.value = data
  } catch (error) {
    console.error('加载仪表板数据失败:', error)
  } finally {
    isLoading.value = false
  }
}

const loadStoreOptions = async () => {
  try {
    // 模拟 API 延迟
    await new Promise(resolve => setTimeout(resolve, 300))

    // 获取门店列表
    const stores = getStoreList()
    storeOptions.value = stores

    // 默认选择第一个门店
    if (stores.length > 0 && selectedStores.value.length === 0) {
      selectedStores.value = [stores[0].id]
    }
  } catch (error) {
    console.error('加载门店列表失败:', error)
  }
}

const handleFilterApply = (filters) => {
  selectedStores.value = filters.stores || []
  selectedTimeRange.value = filters.timeRange || 'today'
  selectedDataTypes.value = filters.dataTypes || ['sales', 'customers', 'orders', 'dishes']

  // 加载新数据
  loadDashboardData()
}

const handleFilterReset = (filters) => {
  selectedStores.value = filters.stores || []
  selectedTimeRange.value = filters.timeRange || 'today'
  selectedDataTypes.value = filters.dataTypes || ['sales', 'customers', 'orders', 'dishes']

  // 加载默认数据
  loadDashboardData()
}

const handleTimeRangeChange = (timeRange) => {
  selectedTimeRange.value = timeRange
  loadDashboardData()
}

const handleMetricChange = (metric) => {
  selectedMetric.value = metric
}

const handleRegionClick = (region) => {
  console.log('点击区域:', region)
  // 可以添加区域点击后的处理逻辑，比如跳转到该区域的详细页面
}

const handleFilterChange = (filters) => {
  console.log('筛选条件变化:', filters)
  // 可以添加筛选条件变化后的处理逻辑
}

const handleAbnormalOrderRefresh = () => {
  console.log('刷新异常订单数据')
  // 可以添加刷新异常订单数据的逻辑
}

const handleProcessOrder = (orderData) => {
  console.log('处理异常订单:', orderData)
  // 可以添加处理异常订单的逻辑
}

const handleIgnoreOrder = (orderData) => {
  console.log('忽略异常订单:', orderData)
  // 可以添加忽略异常订单的逻辑
}

const handleAutoRefresh = async () => {
  console.log('自动刷新数据')
  await loadDashboardData()
}

const handleResize = debounce(() => {
  // 响应式调整布局
  const width = window.innerWidth
  if (width < 768) {
    showAdditionalCharts.value = false
  } else if (width < 1200) {
    showAdditionalCharts.value = false
  } else {
    showAdditionalCharts.value = true
  }
}, 200)

// 监听数据变化
watch(
  [selectedStores, selectedTimeRange],
  () => {
    loadDashboardData()
  },
  { deep: true }
)

// 组件挂载时
onMounted(() => {
  // 初始化时间
  updateCurrentTime()
  setInterval(updateCurrentTime, 1000)

  // 加载数据
  loadStoreOptions()
  loadDashboardData()

  // 监听窗口大小变化
  window.addEventListener('resize', handleResize)
  handleResize()
})

// 组件卸载时
onUnmounted(() => {
  // 清除定时器
  window.removeEventListener('resize', handleResize)
})
</script>

<style lang="scss" scoped>
.dashboard-container {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: linear-gradient(135deg, #0a0e27 0%, #1a1f3a 100%);
  overflow: hidden;
  position: relative;

  // 背景装饰
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background:
      radial-gradient(ellipse at top, rgba(102, 126, 234, 0.15) 0%, transparent 50%),
      radial-gradient(ellipse at bottom, rgba(118, 75, 162, 0.15) 0%, transparent 50%),
      url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23667eea' fill-opacity='0.05'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E");
    pointer-events: none;
    z-index: 0;
  }
}

.dashboard-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1.5rem 2rem;
  background: rgba(10, 14, 39, 0.8);
  border-bottom: 1px solid rgba(102, 126, 234, 0.3);
  backdrop-filter: blur(10px);
  flex-shrink: 0;
  position: relative;
  z-index: 10;

  @media (max-width: 1400px) {
    padding: 1.2rem 1.8rem;
  }

  @media (max-width: 1200px) {
    padding: 1rem 1.5rem;
  }

  @media (max-width: 768px) {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
    padding: 1rem;
  }
}

.header-left {
  flex: 1;

  @media (max-width: 768px) {
    width: 100%;
  }
}

.dashboard-title {
  font-size: 2.2rem;
  font-weight: 700;
  color: #e2e8f0;
  margin: 0;
  background: linear-gradient(90deg, #667eea, #764ba2);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  letter-spacing: 1px;

  @media (max-width: 1400px) {
    font-size: 1.9rem;
  }

  @media (max-width: 1200px) {
    font-size: 1.6rem;
  }

  @media (max-width: 768px) {
    font-size: 1.3rem;
  }
}

.header-right {
  display: flex;
  align-items: center;
  gap: 2rem;

  @media (max-width: 1400px) {
    gap: 1.5rem;
  }

  @media (max-width: 1200px) {
    gap: 1rem;
  }

  @media (max-width: 768px) {
    width: 100%;
    justify-content: space-between;
    flex-wrap: wrap;
  }
}

.current-time {
  font-size: 1.2rem;
  font-weight: 600;
  color: #667eea;
  font-family: 'Courier New', monospace;
  padding: 0.5rem 1rem;
  background: rgba(10, 14, 39, 0.6);
  border-radius: 6px;
  border: 1px solid rgba(102, 126, 234, 0.3);

  @media (max-width: 1400px) {
    font-size: 1.1rem;
    padding: 0.4rem 0.9rem;
  }

  @media (max-width: 1200px) {
    font-size: 1rem;
    padding: 0.35rem 0.8rem;
  }

  @media (max-width: 768px) {
    order: 2;
    margin-left: auto;
  }
}

.filter-panel-container {
  padding: 1rem 2rem;
  flex-shrink: 0;
  position: relative;
  z-index: 10;

  @media (max-width: 1400px) {
    padding: 0.9rem 1.8rem;
  }

  @media (max-width: 1200px) {
    padding: 0.8rem 1.5rem;
  }

  @media (max-width: 768px) {
    padding: 0.7rem 1rem;
  }
}

.dashboard-main {
  flex: 1;
  padding: 0 2rem 2rem;
  overflow-y: auto;
  position: relative;
  z-index: 10;

  // 自定义滚动条
  &::-webkit-scrollbar {
    width: 8px;
  }

  &::-webkit-scrollbar-track {
    background: rgba(10, 14, 39, 0.3);
    border-radius: 4px;
  }

  &::-webkit-scrollbar-thumb {
    background: rgba(102, 126, 234, 0.5);
    border-radius: 4px;

    &:hover {
      background: rgba(102, 126, 234, 0.8);
    }
  }

  @media (max-width: 1400px) {
    padding: 0 1.8rem 1.8rem;
  }

  @media (max-width: 1200px) {
    padding: 0 1.5rem 1.5rem;
  }

  @media (max-width: 768px) {
    padding: 0 1rem 1rem;
  }
}

.dashboard-section {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
  gap: 1.5rem;
  margin-bottom: 1.5rem;

  &:last-child {
    margin-bottom: 0;
  }

  // 第一行：核心指标
  &:nth-child(1) {
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: 1.2rem;
  }

  // 第二行：区域热力图 + 客流趋势
  &:nth-child(2) {
    grid-template-columns: repeat(2, 1fr);
    gap: 1.5rem;
  }

  // 第三行：菜品排行 + 异常订单监控
  &:nth-child(3) {
    grid-template-columns: repeat(2, 1fr);
    gap: 1.5rem;
  }

  @media (max-width: 1400px) {
    gap: 1.2rem;
    margin-bottom: 1.2rem;

    &:nth-child(1) {
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 1rem;
    }

    &:nth-child(2),
    &:nth-child(3) {
      grid-template-columns: repeat(2, 1fr);
      gap: 1.2rem;
    }
  }

  @media (max-width: 1200px) {
    gap: 1rem;
    margin-bottom: 1rem;

    &:nth-child(1) {
      grid-template-columns: repeat(2, 1fr);
    }

    &:nth-child(2),
    &:nth-child(3) {
      grid-template-columns: 1fr;
    }
  }

  @media (max-width: 768px) {
    gap: 0.8rem;
    margin-bottom: 0.8rem;

    &:nth-child(1) {
      grid-template-columns: 1fr;
      gap: 0.8rem;
    }

    &:nth-child(2),
    &:nth-child(3) {
      grid-template-columns: 1fr;
      gap: 0.8rem;
    }
  }
}

.section-card {
  background: rgba(10, 14, 39, 0.6);
  border-radius: 8px;
  padding: 1.5rem;
  border: 1px solid rgba(102, 126, 234, 0.3);
  backdrop-filter: blur(10px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
  min-height: 350px;
  display: flex;
  flex-direction: column;

  &:hover {
    border-color: rgba(102, 126, 234, 0.6);
    box-shadow: 0 8px 24px rgba(102, 126, 234, 0.2);
    transform: translateY(-2px);
  }

  // 装饰边框
  &::before {
    content: '';
    position: absolute;
    top: -1px;
    left: -1px;
    right: -1px;
    bottom: -1px;
    border-radius: 8px;
    padding: 1px;
    background: linear-gradient(135deg, rgba(102, 126, 234, 0.6), rgba(118, 75, 162, 0.6));
    -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
    -webkit-mask-composite: xor;
    mask-composite: exclude;
    opacity: 0;
    transition: opacity 0.3s ease;
  }

  &:hover::before {
    opacity: 1;
  }

  @media (max-width: 1400px) {
    padding: 1.2rem;
    min-height: 320px;
  }

  @media (max-width: 1200px) {
    padding: 1rem;
    min-height: 300px;
  }

  @media (max-width: 768px) {
    padding: 0.8rem;
    min-height: 280px;
  }
}

// 加载状态
.loading-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(10, 14, 39, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  z-index: 100;
  backdrop-filter: blur(5px);
}

.loading-spinner {
  width: 50px;
  height: 50px;
  border: 3px solid rgba(102, 126, 234, 0.3);
  border-top-color: #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>
