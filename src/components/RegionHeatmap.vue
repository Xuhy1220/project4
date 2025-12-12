<template>
  <div class="region-heatmap">
    <div class="heatmap-header">
      <h3 class="heatmap-title">{{ title }}</h3>
      <div class="heatmap-controls">
        <el-select
          v-model="selectedMetric"
          size="small"
          @change="updateChart"
          class="metric-select"
        >
          <el-option label="销售额" value="salesAmount" />
          <el-option label="客流数" value="customerCount" />
          <el-option label="订单数" value="value" />
        </el-select>
      </div>
    </div>
    <div class="heatmap-container">
      <div
        v-for="region in heatmapData"
        :key="region.name"
        class="heatmap-region"
        :class="{ active: isRegionActive(region) }"
        :style="getRegionStyle(region)"
        @click="handleRegionClick(region)"
        @mouseenter="handleRegionHover(region, true)"
        @mouseleave="handleRegionHover(region, false)"
      >
        <div class="region-name">{{ region.name }}</div>
        <div class="region-value">
          {{ formatValue(region[selectedMetric], selectedMetric) }}
        </div>
        <div v-if="showGrowth && region.growth !== undefined" class="region-growth">
          <el-icon class="growth-arrow" :class="{ 'up': region.growth > 0, 'down': region.growth < 0 }">
            <ArrowUp v-if="region.growth > 0" />
            <ArrowDown v-if="region.growth < 0" />
          </el-icon>
          <span class="growth-text" :class="{ 'up': region.growth > 0, 'down': region.growth < 0 }">
            {{ Math.abs(region.growth * 100).toFixed(1) }}%
          </span>
        </div>
      </div>
    </div>
    <div v-if="showLegend" class="heatmap-legend">
      <div class="legend-item" v-for="(item, index) in legendItems" :key="index">
        <div class="legend-color" :style="{ background: item.color }"></div>
        <div class="legend-label">{{ item.label }}</div>
      </div>
    </div>
    <!-- 悬浮详情卡片 -->
    <div v-if="hoveredRegion" class="region-detail" :style="detailCardStyle">
      <div class="detail-header">
        <span class="detail-region">{{ hoveredRegion.name }}</span>
        <el-icon class="close-icon" @click="hoveredRegion = null"><Close /></el-icon>
      </div>
      <div class="detail-content">
        <div class="detail-item">
          <span class="item-label">销售额：</span>
          <span class="item-value">{{ formatValue(hoveredRegion.salesAmount, 'salesAmount') }}</span>
        </div>
        <div class="detail-item">
          <span class="item-label">客流数：</span>
          <span class="item-value">{{ formatValue(hoveredRegion.customerCount, 'customerCount') }}</span>
        </div>
        <div class="detail-item">
          <span class="item-label">订单数：</span>
          <span class="item-value">{{ formatValue(hoveredRegion.value, 'value') }}</span>
        </div>
        <div v-if="hoveredRegion.growth !== undefined" class="detail-item">
          <span class="item-label">环比增长：</span>
          <span class="item-value" :class="{ 'up': hoveredRegion.growth > 0, 'down': hoveredRegion.growth < 0 }">
            {{ hoveredRegion.growth > 0 ? '+' : '' }}{{ (hoveredRegion.growth * 100).toFixed(2) }}%
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { ArrowUp, ArrowDown, Close } from '@element-plus/icons-vue'

// Props
const props = defineProps({
  // 热力图数据
  data: {
    type: Array,
    default: () => []
  },
  // 标题
  title: {
    type: String,
    default: '区域热力图'
  },
  // 是否显示图例
  showLegend: {
    type: Boolean,
    default: true
  },
  // 是否显示增长率
  showGrowth: {
    type: Boolean,
    default: true
  },
  // 网格行数
  gridRows: {
    type: Number,
    default: 3
  },
  // 网格列数
  gridCols: {
    type: Number,
    default: 3
  },
  // 颜色梯度
  colorGradient: {
    type: Array,
    default: () => [
      '#364d79',
      '#4b6cb7',
      '#6c5ce7',
      '#a29bfe',
      '#fdcb6e',
      '#fd79a8',
      '#e17055'
    ]
  }
})

// Refs
const selectedMetric = ref('salesAmount')
const hoveredRegion = ref(null)
const hoverPosition = ref({ x: 0, y: 0 })
const activeRegions = ref(new Set())

// 计算热力图数据（确保有固定数量的区域用于布局）
const heatmapData = computed(() => {
  const result = [...props.data]

  // 如果数据不足，填充空数据以保持布局
  const totalCells = props.gridRows * props.gridCols
  while (result.length < totalCells) {
    result.push({
      name: `未分配区域${result.length + 1}`,
      value: 0,
      salesAmount: 0,
      customerCount: 0,
      growth: 0
    })
  }

  return result
})

// 计算最大值和最小值
const metricRange = computed(() => {
  const values = heatmapData.value.map(item => item[selectedMetric.value] || 0)
  return {
    min: Math.min(...values),
    max: Math.max(...values)
  }
})

// 计算图例项
const legendItems = computed(() => {
  const { min, max } = metricRange.value
  const range = max - min || 1 // 避免除零
  const step = range / (props.colorGradient.length - 1)

  return props.colorGradient.map((color, index) => {
    const value = min + step * index
    return {
      color,
      label: formatValue(value, selectedMetric.value)
    }
  })
})

// 计算详情卡片样式
const detailCardStyle = computed(() => {
  if (!hoveredRegion.value) return {}

  const margin = 20
  let { x, y } = hoverPosition.value

  // 确保卡片不超出视口
  const cardWidth = 280
  const cardHeight = 180
  const viewportWidth = window.innerWidth
  const viewportHeight = window.innerHeight

  if (x + cardWidth + margin > viewportWidth) {
    x = viewportWidth - cardWidth - margin
  }

  if (y + cardHeight + margin > viewportHeight) {
    y = viewportHeight - cardHeight - margin
  }

  return {
    left: `${x + margin}px`,
    top: `${y + margin}px`
  }
})

// 获取区域样式
const getRegionStyle = (region) => {
  const { min, max } = metricRange.value
  const value = region[selectedMetric.value] || 0
  const range = max - min || 1 // 避免除零
  const normalizedValue = (value - min) / range

  // 根据归一化值选择颜色
  const colorIndex = Math.min(
    Math.floor(normalizedValue * (props.colorGradient.length - 1)),
    props.colorGradient.length - 1
  )
  const backgroundColor = props.colorGradient[colorIndex]

  // 根据值大小调整透明度
  const opacity = Math.min(0.3 + normalizedValue * 0.7, 1)

  return {
    backgroundColor: backgroundColor,
    opacity: opacity
  }
}

// 检查区域是否激活
const isRegionActive = (region) => {
  return activeRegions.value.has(region.name)
}

// 格式化数值
const formatValue = (value, metric) => {
  if (value === undefined || value === null) return '-'

  switch (metric) {
    case 'salesAmount':
      return Number(value).toLocaleString('zh-CN', {
        style: 'currency',
        currency: 'CNY',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
      })
    case 'customerCount':
    case 'value':
      return Number(value).toLocaleString('zh-CN')
    default:
      return Number(value).toLocaleString('zh-CN')
  }
}

// 更新图表
const updateChart = () => {
  // 清除激活状态
  activeRegions.value.clear()
  // 隐藏详情卡片
  hoveredRegion.value = null
}

// 处理区域点击
const handleRegionClick = (region) => {
  if (activeRegions.value.has(region.name)) {
    activeRegions.value.delete(region.name)
  } else {
    activeRegions.value.clear()
    activeRegions.value.add(region.name)
  }

  // 触发点击事件
  emit('region-click', region)
}

// 处理区域悬停
const handleRegionHover = (region, isEntering) => {
  if (isEntering) {
    hoveredRegion.value = region
    // 获取鼠标位置
    const updatePosition = (e) => {
      hoverPosition.value = { x: e.clientX, y: e.clientY }
    }
    document.addEventListener('mousemove', updatePosition)
    // 移除事件监听器
    hoveredRegion.value._positionListener = () => {
      document.removeEventListener('mousemove', updatePosition)
    }
  } else {
    if (hoveredRegion.value && hoveredRegion.value.name === region.name) {
      hoveredRegion.value = null
      // 移除位置监听器
      if (hoveredRegion.value && hoveredRegion.value._positionListener) {
        hoveredRegion.value._positionListener()
      }
    }
  }
}

// 监听数据变化
watch(
  () => props.data,
  () => {
    // 数据变化时重置状态
    activeRegions.value.clear()
    hoveredRegion.value = null
  },
  { deep: true }
)

// Emits
const emit = defineEmits(['region-click', 'metric-change'])

// 监听指标变化
watch(selectedMetric, (newMetric) => {
  emit('metric-change', newMetric)
})

// 默认导出
defineExpose({
  selectedMetric,
  heatmapData,
  handleRegionClick
})
</script>

<style lang="scss" scoped>
.region-heatmap {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: rgba(10, 14, 39, 0.6);
  border-radius: 8px;
  padding: 1.5rem;
  border: 1px solid rgba(102, 126, 234, 0.3);
  backdrop-filter: blur(10px);
}

.heatmap-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.5rem;
  flex-shrink: 0;
}

.heatmap-title {
  font-size: 1.3rem;
  font-weight: 600;
  color: #e2e8f0;
  margin: 0;
  position: relative;
  padding-left: 1rem;

  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 50%;
    transform: translateY(-50%);
    width: 4px;
    height: 70%;
    background: linear-gradient(180deg, #667eea, #764ba2);
    border-radius: 2px;
  }
}

.heatmap-controls {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.metric-select {
  width: 120px;

  :deep(.el-input__wrapper) {
    background: rgba(10, 14, 39, 0.8);
    border: 1px solid rgba(102, 126, 234, 0.5);

    &:focus-within {
      box-shadow: 0 0 10px rgba(102, 126, 234, 0.3);
      border-color: #667eea;
    }
  }

  :deep(.el-input__inner) {
    color: #e2e8f0;
    font-size: 0.9rem;
  }

  :deep(.el-select-dropdown) {
    background: rgba(10, 14, 39, 0.95);
    border: 1px solid rgba(102, 126, 234, 0.5);
    backdrop-filter: blur(10px);

    .el-select-dropdown__item {
      color: #e2e8f0;

      &:hover {
        background: rgba(102, 126, 234, 0.1);
      }

      &.selected {
        background: rgba(102, 126, 234, 0.2);
        color: #667eea;
      }
    }
  }
}

.heatmap-container {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-template-rows: repeat(3, 1fr);
  gap: 1rem;
  flex: 1;
  min-height: 0;

  @media (max-width: 1200px) {
    grid-template-columns: repeat(2, 1fr);
    grid-template-rows: repeat(5, 1fr);
  }

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
    grid-template-rows: repeat(9, 1fr);
  }
}

.heatmap-region {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
  border: 2px solid transparent;
  min-height: 0;

  &:hover {
    transform: scale(1.05);
    box-shadow: 0 0 20px rgba(102, 126, 234, 0.5);
    border-color: rgba(102, 126, 234, 0.5);
    z-index: 10;
  }

  &.active {
    border-color: #667eea;
    box-shadow: 0 0 30px rgba(102, 126, 234, 0.7);
    transform: scale(1.08);
    z-index: 20;
  }
}

.region-name {
  font-size: 0.9rem;
  font-weight: 600;
  color: #ffffff;
  text-align: center;
  margin-bottom: 0.5rem;
  text-shadow: 0 0 5px rgba(0, 0, 0, 0.5);
}

.region-value {
  font-size: 1.2rem;
  font-weight: 700;
  color: #ffffff;
  text-align: center;
  font-family: 'DIN', 'Arial Black', sans-serif;
  text-shadow: 0 0 5px rgba(0, 0, 0, 0.5);
}

.region-growth {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.3rem;
  margin-top: 0.3rem;
  font-size: 0.8rem;

  .growth-arrow {
    font-size: 0.7rem;
  }

  .growth-text {
    font-weight: 600;

    &.up {
      color: #48bb78;
    }

    &.down {
      color: #f56565;
    }
  }
}

.heatmap-legend {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1.5rem;
  margin-top: 1.5rem;
  padding-top: 1rem;
  border-top: 1px solid rgba(102, 126, 234, 0.3);
  flex-shrink: 0;

  @media (max-width: 768px) {
    gap: 1rem;
    flex-wrap: wrap;
  }
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.legend-color {
  width: 30px;
  height: 6px;
  border-radius: 3px;
}

.legend-label {
  font-size: 0.85rem;
  color: #a0aec0;
  font-weight: 500;
}

.region-detail {
  position: fixed;
  z-index: 1000;
  width: 280px;
  padding: 1rem;
  background: rgba(10, 14, 39, 0.95);
  border: 1px solid rgba(102, 126, 234, 0.5);
  border-radius: 8px;
  box-shadow: 0 0 30px rgba(102, 126, 234, 0.5);
  backdrop-filter: blur(10px);
  animation: fadeIn 0.3s ease-out;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(10px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.detail-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid rgba(102, 126, 234, 0.3);
}

.detail-region {
  font-size: 1rem;
  font-weight: 600;
  color: #e2e8f0;
}

.close-icon {
  color: #a0aec0;
  cursor: pointer;
  transition: color 0.3s ease;

  &:hover {
    color: #e2e8f0;
  }
}

.detail-content {
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
}

.detail-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.item-label {
  font-size: 0.9rem;
  color: #a0aec0;
}

.item-value {
  font-size: 0.95rem;
  font-weight: 600;
  color: #e2e8f0;

  &.up {
    color: #48bb78;
  }

  &.down {
    color: #f56565;
  }
}

// 响应式调整
@media (max-width: 1400px) {
  .region-heatmap {
    padding: 1.2rem;
  }

  .heatmap-title {
    font-size: 1.2rem;
  }

  .region-name {
    font-size: 0.85rem;
  }

  .region-value {
    font-size: 1.1rem;
  }

  .heatmap-legend {
    gap: 1.2rem;
  }
}

@media (max-width: 1200px) {
  .heatmap-container {
    gap: 0.8rem;
  }

  .heatmap-region {
    padding: 0.8rem;
  }

  .region-name {
    font-size: 0.8rem;
  }

  .region-value {
    font-size: 1rem;
  }

  .region-growth {
    font-size: 0.75rem;
  }

  .heatmap-legend {
    gap: 1rem;
    margin-top: 1.2rem;
  }
}

@media (max-width: 768px) {
  .region-heatmap {
    padding: 1rem;
  }

  .heatmap-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
  }

  .heatmap-title {
    font-size: 1.1rem;
  }

  .heatmap-container {
    gap: 0.7rem;
  }

  .heatmap-region {
    padding: 0.7rem;
  }

  .region-name {
    font-size: 0.75rem;
    margin-bottom: 0.3rem;
  }

  .region-value {
    font-size: 0.95rem;
  }

  .region-growth {
    font-size: 0.7rem;
    margin-top: 0.2rem;
  }

  .heatmap-legend {
    gap: 0.8rem;
    margin-top: 1rem;
  }

  .legend-label {
    font-size: 0.8rem;
  }

  .region-detail {
    width: 260px;
    padding: 0.8rem;
  }
}
</style>
