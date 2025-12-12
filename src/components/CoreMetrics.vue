<template>
  <div class="core-metrics">
    <div class="metric-item" v-for="(metric, index) in metrics" :key="metric.key">
      <div class="metric-card">
        <div class="metric-header">
          <div class="metric-icon">
            <component :is="metric.icon" />
          </div>
          <div class="metric-label">{{ metric.label }}</div>
        </div>
        <div class="metric-value-wrapper">
          <span class="metric-value" :class="{ scrolling: isScrolling[metric.key] }">
            {{ formatValue(metric.value, metric.format) }}
          </span>
          <span v-if="metric.unit" class="metric-unit">{{ metric.unit }}</span>
        </div>
        <div v-if="metric.growth !== undefined" class="metric-trend">
          <el-icon class="trend-arrow" :class="{ 'up': metric.growth > 0, 'down': metric.growth < 0 }">
            <ArrowUp v-if="metric.growth > 0" />
            <ArrowDown v-if="metric.growth < 0" />
          </el-icon>
          <span class="trend-text" :class="{ 'up': metric.growth > 0, 'down': metric.growth < 0 }">
            {{ Math.abs(metric.growth * 100).toFixed(2) }}%
          </span>
          <span class="trend-compare">vs 昨日</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue'
import {
  ArrowUp,
  ArrowDown,
  Money,
  User,
  ShoppingCart,
  TrendingUp,
  Timer,
  Percentage,
  DollarSign
} from '@element-plus/icons-vue'

// 定义 icon 映射
const iconMap = {
  money: Money,
  user: User,
  order: ShoppingCart,
  trend: TrendingUp,
  time: Timer,
  percent: Percentage,
  dollar: DollarSign
}

// Props
const props = defineProps({
  // 指标数据数组
  metrics: {
    type: Array,
    default: () => []
  },
  // 是否启用数字滚动动画
  enableScroll: {
    type: Boolean,
    default: true
  },
  // 滚动动画持续时间（毫秒）
  scrollDuration: {
    type: Number,
    default: 800
  }
})

// Refs
const isScrolling = ref({})

// 格式化数值
const formatValue = (value, format = 'number') => {
  if (value === undefined || value === null) return '-'

  switch (format) {
    case 'currency':
      return Number(value).toLocaleString('zh-CN', {
        style: 'currency',
        currency: 'CNY',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })
    case 'decimal':
      return Number(value).toLocaleString('zh-CN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })
    case 'percent':
      return `${Number(value).toFixed(2)}%`
    case 'number':
    default:
      return Number(value).toLocaleString('zh-CN')
  }
}

// 触发滚动动画
const triggerScroll = (key) => {
  isScrolling.value[key] = true
  setTimeout(() => {
    isScrolling.value[key] = false
  }, props.scrollDuration)
}

// 监听数据变化，触发滚动动画
watch(
  () => props.metrics,
  (newMetrics, oldMetrics) => {
    if (!props.enableScroll || !oldMetrics || oldMetrics.length === 0) return

    nextTick(() => {
      newMetrics.forEach((newMetric, index) => {
        const oldMetric = oldMetrics[index]
        if (oldMetric && newMetric.key === oldMetric.key && newMetric.value !== oldMetric.value) {
          triggerScroll(newMetric.key)
        }
      })
    })
  },
  { deep: true }
)

// 默认导出
defineExpose({
  formatValue,
  triggerScroll
})
</script>

<style lang="scss" scoped>
.core-metrics {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1.5rem;
  width: 100%;
  height: 100%;

  @media (max-width: 1400px) {
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 1rem;
  }

  @media (max-width: 1200px) {
    grid-template-columns: repeat(2, 1fr);
  }

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
  }
}

.metric-item {
  height: 100%;
}

.metric-card {
  position: relative;
  height: 100%;
  padding: 1.5rem;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%);
  border: 1px solid rgba(102, 126, 234, 0.4);
  border-radius: 8px;
  box-shadow: 0 0 20px rgba(102, 126, 234, 0.3);
  display: flex;
  flex-direction: column;
  transition: all 0.3s ease;

  &:hover {
    border-color: rgba(102, 126, 234, 0.7);
    box-shadow: 0 0 30px rgba(102, 126, 234, 0.5);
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
}

.metric-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
}

.metric-icon {
  font-size: 1.8rem;
  color: #667eea;
  opacity: 0.8;
}

.metric-label {
  font-size: 0.95rem;
  color: #a0aec0;
  font-weight: 500;
}

.metric-value-wrapper {
  display: flex;
  align-items: baseline;
  justify-content: center;
  margin: 1rem 0;
  flex: 1;
}

.metric-value {
  font-size: 2.5rem;
  font-weight: 700;
  color: #667eea;
  text-align: center;
  font-family: 'DIN', 'Arial Black', sans-serif;
  text-shadow: 0 0 10px rgba(102, 126, 234, 0.5);
  overflow: hidden;
  display: inline-block;
  vertical-align: bottom;

  &.scrolling {
    animation: number-scroll 0.8s ease-out;
  }
}

.metric-unit {
  font-size: 1rem;
  color: #a0aec0;
  margin-left: 0.3rem;
  font-weight: 500;
}

.metric-trend {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.3rem;
  margin-top: 0.5rem;
  font-size: 0.9rem;

  .trend-arrow {
    font-size: 0.8rem;
  }

  .trend-text {
    font-weight: 600;

    &.up {
      color: #48bb78;
    }

    &.down {
      color: #f56565;
    }
  }

  .trend-compare {
    color: #a0aec0;
    opacity: 0.8;
    margin-left: 0.2rem;
  }
}

// 数字滚动动画
@keyframes number-scroll {
  0% {
    transform: translateY(0);
    opacity: 1;
  }
  50% {
    transform: translateY(-15%);
    opacity: 0.8;
  }
  100% {
    transform: translateY(0);
    opacity: 1;
  }
}

// 响应式调整
@media (max-width: 1400px) {
  .metric-card {
    padding: 1.2rem;
  }

  .metric-icon {
    font-size: 1.6rem;
  }

  .metric-label {
    font-size: 0.9rem;
  }

  .metric-value {
    font-size: 2.2rem;
  }

  .metric-unit {
    font-size: 0.9rem;
  }
}

@media (max-width: 1200px) {
  .metric-value {
    font-size: 2rem;
  }
}

@media (max-width: 768px) {
  .core-metrics {
    gap: 1rem;
  }

  .metric-card {
    padding: 1rem;
  }

  .metric-icon {
    font-size: 1.4rem;
  }

  .metric-label {
    font-size: 0.85rem;
  }

  .metric-value {
    font-size: 1.8rem;
  }

  .metric-unit {
    font-size: 0.85rem;
  }

  .metric-trend {
    font-size: 0.85rem;
  }
}
</style>
