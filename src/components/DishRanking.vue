<template>
  <div class="dish-ranking">
    <div class="ranking-header">
      <h3 class="ranking-title">{{ title }}</h3>
      <div class="ranking-controls">
        <el-select
          v-model="selectedTimeRange"
          size="small"
          @change="handleTimeRangeChange"
          class="time-range-select"
        >
          <el-option label="今日" value="today" />
          <el-option label="本周" value="week" />
          <el-option label="本月" value="month" />
        </el-select>
        <el-select
          v-model="selectedMetric"
          size="small"
          @change="handleMetricChange"
          class="metric-select"
        >
          <el-option label="销量" value="salesVolume" />
          <el-option label="销售额" value="totalAmount" />
        </el-select>
        <el-button
          :type="showGrowth ? 'primary' : ''"
          size="small"
          @click="showGrowth = !showGrowth"
          class="growth-button"
        >
          {{ showGrowth ? '隐藏增长' : '显示增长' }}
        </el-button>
      </div>
    </div>
    <div class="ranking-container">
      <div
        v-for="item in paginatedData"
        :key="item.dishId"
        class="ranking-item"
        :class="{ 'top-three': item.rank <= 3 }"
      >
        <div class="rank-number">
          <span v-if="item.rank <= 3" class="medal">
            <component :is="getMedalIcon(item.rank)" />
          </span>
          <span v-else>{{ item.rank }}</span>
        </div>
        <div class="dish-info">
          <div class="dish-name">{{ item.dishName }}</div>
          <div class="dish-category">
            <el-tag :type="getCategoryType(item.category)" size="small">
              {{ item.category }}
            </el-tag>
          </div>
        </div>
        <div class="dish-stats">
          <div class="stat-main">
            <span class="stat-value">{{ formatValue(item[selectedMetric], selectedMetric) }}</span>
            <span class="stat-unit">{{ getMetricUnit(selectedMetric) }}</span>
          </div>
          <div v-if="showGrowth && item.salesGrowth !== undefined" class="stat-growth">
            <el-icon class="growth-arrow" :class="{ 'up': item.salesGrowth > 0, 'down': item.salesGrowth < 0 }">
              <ArrowUp v-if="item.salesGrowth > 0" />
              <ArrowDown v-if="item.salesGrowth < 0" />
            </el-icon>
            <span class="growth-text" :class="{ 'up': item.salesGrowth > 0, 'down': item.salesGrowth < 0 }">
              {{ Math.abs(item.salesGrowth * 100).toFixed(1) }}%
            </span>
          </div>
        </div>
      </div>
    </div>
    <div v-if="total > pageSize" class="ranking-pagination">
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 50]"
        :total="total"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
        class="pagination"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { ArrowUp, ArrowDown, Trophy, Medal, Circle } from '@element-plus/icons-vue'

// Props
const props = defineProps({
  // 菜品排行数据
  data: {
    type: Array,
    default: () => []
  },
  // 标题
  title: {
    type: String,
    default: '菜品排行'
  },
  // 是否显示时间范围选择器
  showTimeRange: {
    type: Boolean,
    default: true
  },
  // 是否显示指标选择器
  showMetricSelector: {
    type: Boolean,
    default: true
  },
  // 是否显示增长数据
  showGrowth: {
    type: Boolean,
    default: true
  },
  // 默认显示的指标
  defaultMetric: {
    type: String,
    default: 'salesVolume'
  },
  // 默认每页显示数量
  defaultPageSize: {
    type: Number,
    default: 10
  }
})

// Refs
const selectedTimeRange = ref('today')
const selectedMetric = ref(props.defaultMetric)
const currentPage = ref(1)
const pageSize = ref(props.defaultPageSize)

// 过滤和排序后的数据
const sortedData = computed(() => {
  // 复制数据以避免修改原始数据
  const data = [...props.data]

  // 根据选中的指标排序
  return data.sort((a, b) => {
    const aValue = a[selectedMetric.value] || 0
    const bValue = b[selectedMetric.value] || 0
    return bValue - aValue
  }).map((item, index) => ({
    ...item,
    rank: index + 1
  }))
})

// 分页后的数据
const paginatedData = computed(() => {
  const startIndex = (currentPage.value - 1) * pageSize.value
  const endIndex = startIndex + pageSize.value
  return sortedData.value.slice(startIndex, endIndex)
})

// 数据总数
const total = computed(() => sortedData.value.length)

// 获取奖牌图标
const getMedalIcon = (rank) => {
  switch (rank) {
    case 1:
      return Trophy
    case 2:
      return Medal
    case 3:
      return Circle
    default:
      return null
  }
}

// 获取分类标签类型
const getCategoryType = (category) => {
  const categoryMap = {
    '荤菜': 'primary',
    '素菜': 'success',
    '海鲜': 'info',
    '汤品': 'warning',
    '主食': 'danger',
    '饮品': 'info'
  }
  return categoryMap[category] || 'info'
}

// 获取指标单位
const getMetricUnit = (metric) => {
  switch (metric) {
    case 'salesVolume':
      return '份'
    case 'totalAmount':
      return '元'
    default:
      return ''
  }
}

// 格式化数值
const formatValue = (value, metric) => {
  if (value === undefined || value === null) return '-'

  switch (metric) {
    case 'totalAmount':
      return Number(value).toLocaleString('zh-CN', {
        style: 'currency',
        currency: 'CNY',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
      })
    case 'salesVolume':
    default:
      return Number(value).toLocaleString('zh-CN')
  }
}

// 处理时间范围变化
const handleTimeRangeChange = (value) => {
  // 重置到第一页
  currentPage.value = 1
  emit('time-range-change', value)
}

// 处理指标变化
const handleMetricChange = (value) => {
  // 重置到第一页
  currentPage.value = 1
  emit('metric-change', value)
}

// 处理每页大小变化
const handleSizeChange = (size) => {
  pageSize.value = size
  currentPage.value = 1
}

// 处理当前页变化
const handleCurrentChange = (page) => {
  currentPage.value = page
}

// 监听数据变化，重置到第一页
watch(
  () => props.data,
  () => {
    currentPage.value = 1
  },
  { deep: true }
)

// Emits
const emit = defineEmits(['time-range-change', 'metric-change'])

// 默认导出
defineExpose({
  sortedData,
  paginatedData,
  currentPage,
  pageSize
})
</script>

<style lang="scss" scoped>
.dish-ranking {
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

.ranking-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.5rem;
  flex-shrink: 0;
}

.ranking-title {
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

.ranking-controls {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.time-range-select,
.metric-select {
  min-width: 100px;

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

.growth-button {
  :deep(.el-button) {
    background: rgba(102, 126, 234, 0.2);
    border: 1px solid rgba(102, 126, 234, 0.5);
    color: #667eea;

    &:hover {
      background: rgba(102, 126, 234, 0.3);
      border-color: #667eea;
    }
  }

  :deep(.el-button--primary) {
    background: #667eea;
    border-color: #667eea;

    &:hover {
      background: #764ba2;
      border-color: #764ba2;
    }
  }
}

.ranking-container {
  flex: 1;
  overflow-y: auto;
  margin-bottom: 1rem;
  padding-right: 0.5rem;

  // 自定义滚动条
  &::-webkit-scrollbar {
    width: 6px;
  }

  &::-webkit-scrollbar-track {
    background: rgba(10, 14, 39, 0.3);
    border-radius: 3px;
  }

  &::-webkit-scrollbar-thumb {
    background: rgba(102, 126, 234, 0.5);
    border-radius: 3px;

    &:hover {
      background: rgba(102, 126, 234, 0.8);
    }
  }
}

.ranking-item {
  display: flex;
  align-items: center;
  padding: 1rem 0;
  border-bottom: 1px solid rgba(102, 126, 234, 0.15);
  transition: all 0.3s ease;

  &:last-child {
    border-bottom: none;
  }

  &:hover {
    background: rgba(102, 126, 234, 0.08);
    transform: translateX(5px);
  }

  &.top-three {
    background: linear-gradient(135deg, rgba(251, 191, 36, 0.1) 0%, rgba(139, 92, 246, 0.05) 100%);
    border-bottom: 1px solid rgba(251, 191, 36, 0.3);
    padding: 1.2rem 0;

    &:hover {
      background: linear-gradient(135deg, rgba(251, 191, 36, 0.15) 0%, rgba(139, 92, 246, 0.1) 100%);
    }
  }
}

.rank-number {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: rgba(10, 14, 39, 0.6);
  border: 2px solid rgba(102, 126, 234, 0.3);
  font-size: 1.2rem;
  font-weight: 700;
  color: #e2e8f0;
  margin-right: 1.2rem;
  flex-shrink: 0;

  .medal {
    font-size: 1.5rem;

    :deep(.el-icon) {
      color: #fbbf24;
    }
  }

  .ranking-item.top-three & {
    background: linear-gradient(135deg, rgba(251, 191, 36, 0.2) 0%, rgba(139, 92, 246, 0.1) 100%);
    border-color: rgba(251, 191, 36, 0.5);

    &:nth-child(1) {
      background: linear-gradient(135deg, rgba(251, 191, 36, 0.3) 0%, rgba(250, 204, 21, 0.2) 100%);
      border-color: #fbbf24;
    }

    &:nth-child(2) {
      background: linear-gradient(135deg, rgba(209, 213, 219, 0.3) 0%, rgba(156, 163, 175, 0.2) 100%);
      border-color: #d1d5db;
    }

    &:nth-child(3) {
      background: linear-gradient(135deg, rgba(248, 113, 113, 0.3) 0%, rgba(245, 158, 11, 0.2) 100%);
      border-color: #f87171;
    }
  }
}

.dish-info {
  flex: 1;
  margin-right: 1rem;
  min-width: 0;

  .dish-name {
    font-size: 1.1rem;
    font-weight: 600;
    color: #e2e8f0;
    margin-bottom: 0.3rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;

    .ranking-item.top-three & {
      color: #fbbf24;
      font-size: 1.2rem;
    }
  }

  .dish-category {
    :deep(.el-tag) {
      background: rgba(102, 126, 234, 0.2);
      border: 1px solid rgba(102, 126, 234, 0.5);
      color: #667eea;
    }

    :deep(.el-tag--success) {
      background: rgba(72, 187, 120, 0.2);
      border: 1px solid rgba(72, 187, 120, 0.5);
      color: #48bb78;
    }

    :deep(.el-tag--warning) {
      background: rgba(250, 204, 21, 0.2);
      border: 1px solid rgba(250, 204, 21, 0.5);
      color: #facc15;
    }

    :deep(.el-tag--danger) {
      background: rgba(245, 101, 101, 0.2);
      border: 1px solid rgba(245, 101, 101, 0.5);
      color: #f56565;
    }
  }
}

.dish-stats {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.3rem;

  .stat-main {
    display: flex;
    align-items: baseline;
    gap: 0.3rem;
  }

  .stat-value {
    font-size: 1.3rem;
    font-weight: 700;
    color: #667eea;
    font-family: 'DIN', 'Arial Black', sans-serif;

    .ranking-item.top-three & {
      color: #fbbf24;
      font-size: 1.5rem;
    }
  }

  .stat-unit {
    font-size: 0.9rem;
    color: #a0aec0;
    font-weight: 500;
  }

  .stat-growth {
    display: flex;
    align-items: center;
    gap: 0.3rem;
    font-size: 0.9rem;

    .growth-arrow {
      font-size: 0.8rem;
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
}

.ranking-pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;

  .pagination {
    :deep(.el-pagination) {
      color: #a0aec0;
    }

    :deep(.btn-prev),
    :deep(.btn-next) {
      background: rgba(10, 14, 39, 0.8);
      border: 1px solid rgba(102, 126, 234, 0.5);
      color: #a0aec0;

      &:hover {
        background: rgba(102, 126, 234, 0.2);
        border-color: #667eea;
        color: #667eea;
      }
    }

    :deep(.el-pager li) {
      background: rgba(10, 14, 39, 0.8);
      border: 1px solid rgba(102, 126, 234, 0.5);
      color: #a0aec0;

      &:hover {
        color: #667eea;
      }

      &.active {
        background: #667eea;
        border-color: #667eea;
        color: #ffffff;
      }
    }

    :deep(.el-select .el-input__inner) {
      background: rgba(10, 14, 39, 0.8);
      border: 1px solid rgba(102, 126, 234, 0.5);
      color: #a0aec0;
    }

    :deep(.el-select-dropdown) {
      background: rgba(10, 14, 39, 0.95);
      border: 1px solid rgba(102, 126, 234, 0.5);
      backdrop-filter: blur(10px);
    }

    :deep(.el-select-dropdown__item) {
      color: #a0aec0;

      &:hover {
        background: rgba(102, 126, 234, 0.1);
      }

      &.selected {
        background: rgba(102, 126, 234, 0.2);
        color: #667eea;
      }
    }

    :deep(.el-input__inner) {
      background: rgba(10, 14, 39, 0.8);
      border: 1px solid rgba(102, 126, 234, 0.5);
      color: #a0aec0;
    }
  }
}

// 响应式调整
@media (max-width: 1400px) {
  .dish-ranking {
    padding: 1.2rem;
  }

  .ranking-title {
    font-size: 1.2rem;
  }

  .ranking-controls {
    gap: 0.8rem;
  }

  .time-range-select,
  .metric-select {
    min-width: 90px;
  }

  .ranking-item {
    padding: 0.9rem 0;
  }

  .rank-number {
    width: 35px;
    height: 35px;
    font-size: 1.1rem;
    margin-right: 1rem;
  }

  .dish-name {
    font-size: 1rem;
  }

  .stat-value {
    font-size: 1.2rem;
  }
}

@media (max-width: 1200px) {
  .ranking-controls {
    flex-wrap: wrap;
  }

  .time-range-select,
  .metric-select {
    min-width: 80px;
  }

  .growth-button {
    :deep(.el-button) {
      padding: 7px 12px;
      font-size: 0.85rem;
    }
  }

  .dish-info {
    margin-right: 0.8rem;
  }

  .stat-value {
    font-size: 1.1rem;
  }

  .stat-unit {
    font-size: 0.85rem;
  }

  .stat-growth {
    font-size: 0.85rem;
  }
}

@media (max-width: 768px) {
  .dish-ranking {
    padding: 1rem;
  }

  .ranking-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
  }

  .ranking-title {
    font-size: 1.1rem;
  }

  .ranking-controls {
    width: 100%;
    justify-content: flex-start;
  }

  .time-range-select,
  .metric-select {
    min-width: 75px;
  }

  .ranking-item {
    padding: 0.8rem 0;
  }

  .rank-number {
    width: 32px;
    height: 32px;
    font-size: 1rem;
    margin-right: 0.8rem;
  }

  .dish-name {
    font-size: 0.95rem;
  }

  .stat-value {
    font-size: 1rem;
  }

  .stat-unit {
    font-size: 0.8rem;
  }

  .ranking-pagination {
    margin-top: 0.5rem;
  }
}
</style>
