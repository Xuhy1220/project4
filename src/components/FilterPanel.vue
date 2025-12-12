<template>
  <div class="filter-panel">
    <div class="filter-section">
      <span class="filter-label">门店筛选：</span>
      <el-select
        v-model="selectedStores"
        multiple
        collapse-tags
        collapse-tags-tooltip
        placeholder="请选择门店"
        size="small"
        @change="handleStoreChange"
        class="store-select"
      >
        <el-option
          v-for="store in storeOptions"
          :key="store.id"
          :label="store.name"
          :value="store.id"
        >
          <template #default="{ data }">
            <div class="option-content">
              <div class="store-name">{{ data.label }}</div>
              <div class="store-info">{{ data.region }} | {{ data.address }}</div>
            </div>
          </template>
        </el-option>
      </el-select>
      <el-button
        v-if="selectedStores && selectedStores.length > 0"
        size="small"
        @click="clearStoreSelection"
        class="clear-button"
      >
        清除
      </el-button>
    </div>

    <div class="filter-section">
      <span class="filter-label">时间筛选：</span>
      <el-radio-group v-model="timeRange" size="small" @change="handleTimeRangeChange">
        <el-radio-button label="today">今日</el-radio-button>
        <el-radio-button label="week">本周</el-radio-button>
        <el-radio-button label="month">本月</el-radio-button>
        <el-radio-button label="quarter">本季度</el-radio-button>
        <el-radio-button label="year">本年</el-radio-button>
      </el-radio-group>
    </div>

    <div class="filter-section">
      <span class="filter-label">自定义时间：</span>
      <el-date-picker
        v-model="dateRange"
        type="daterange"
        range-separator="至"
        start-placeholder="开始日期"
        end-placeholder="结束日期"
        value-format="YYYY-MM-DD"
        size="small"
        @change="handleDateRangeChange"
        class="date-picker"
        :disabled="timeRange !== 'custom'"
      />
    </div>

    <div class="filter-section">
      <span class="filter-label">数据类型：</span>
      <el-checkbox-group v-model="selectedDataTypes" size="small" @change="handleDataTypeChange">
        <el-checkbox label="sales">销售额</el-checkbox>
        <el-checkbox label="customers">客流</el-checkbox>
        <el-checkbox label="orders">订单</el-checkbox>
        <el-checkbox label="dishes">菜品</el-checkbox>
      </el-checkbox-group>
    </div>

    <div class="filter-section actions">
      <el-button
        type="primary"
        size="small"
        @click="handleApply"
        class="apply-button"
      >
        应用筛选
      </el-button>
      <el-button
        size="small"
        @click="handleReset"
        class="reset-button"
      >
        重置
      </el-button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'

// Props
const props = defineProps({
  // 门店选项数据
  storeOptions: {
    type: Array,
    default: () => []
  },
  // 默认选中的门店
  defaultStores: {
    type: Array,
    default: () => []
  },
  // 默认时间范围
  defaultTimeRange: {
    type: String,
    default: 'today'
  },
  // 默认数据类型
  defaultDataTypes: {
    type: Array,
    default: () => ['sales', 'customers', 'orders']
  },
  // 是否显示自定义时间选择
  showCustomDate: {
    type: Boolean,
    default: true
  },
  // 是否显示数据类型选择
  showDataType: {
    type: Boolean,
    default: true
  }
})

// Refs
const selectedStores = ref([])
const timeRange = ref('today')
const dateRange = ref([])
const selectedDataTypes = ref([])

// 初始化默认值
const initDefaults = () => {
  selectedStores.value = [...props.defaultStores]
  timeRange.value = props.defaultTimeRange
  selectedDataTypes.value = [...props.defaultDataTypes]
  // 根据时间范围初始化日期范围
  updateDateRangeByTimeRange()
}

// 根据时间范围更新日期范围
const updateDateRangeByTimeRange = () => {
  const now = new Date()
  const startDate = new Date()
  const endDate = new Date()

  switch (timeRange.value) {
    case 'today':
      // 今天
      startDate.setHours(0, 0, 0, 0)
      endDate.setHours(23, 59, 59, 999)
      break
    case 'week':
      // 本周（周一到周日）
      const dayOfWeek = now.getDay()
      const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1
      startDate.setDate(now.getDate() - daysToMonday)
      startDate.setHours(0, 0, 0, 0)
      endDate.setDate(startDate.getDate() + 6)
      endDate.setHours(23, 59, 59, 999)
      break
    case 'month':
      // 本月
      startDate.setDate(1)
      startDate.setHours(0, 0, 0, 0)
      endDate.setMonth(now.getMonth() + 1)
      endDate.setDate(0)
      endDate.setHours(23, 59, 59, 999)
      break
    case 'quarter':
      // 本季度
      const quarter = Math.floor(now.getMonth() / 3)
      startDate.setMonth(quarter * 3)
      startDate.setDate(1)
      startDate.setHours(0, 0, 0, 0)
      endDate.setMonth(quarter * 3 + 3)
      endDate.setDate(0)
      endDate.setHours(23, 59, 59, 999)
      break
    case 'year':
      // 本年
      startDate.setMonth(0)
      startDate.setDate(1)
      startDate.setHours(0, 0, 0, 0)
      endDate.setMonth(11)
      endDate.setDate(31)
      endDate.setHours(23, 59, 59, 999)
      break
    case 'custom':
      // 自定义时间范围（保持现有值）
      if (!dateRange.value || dateRange.value.length !== 2) {
        // 如果没有自定义范围，默认显示最近7天
        startDate.setDate(now.getDate() - 7)
        startDate.setHours(0, 0, 0, 0)
        endDate.setHours(23, 59, 59, 999)
      } else {
        return // 保持现有自定义范围
      }
      break
    default:
      break
  }

  // 格式化日期为 YYYY-MM-DD
  const formatDate = (date) => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  dateRange.value = [formatDate(startDate), formatDate(endDate)]
}

// 计算当前筛选条件
const currentFilters = computed(() => {
  return {
    stores: selectedStores.value,
    timeRange: timeRange.value,
    dateRange: dateRange.value,
    dataTypes: selectedDataTypes.value
  }
})

// 处理门店选择变化
const handleStoreChange = (value) => {
  emit('store-change', value)
}

// 清除门店选择
const clearStoreSelection = () => {
  selectedStores.value = []
  emit('store-change', [])
}

// 处理时间范围变化
const handleTimeRangeChange = (value) => {
  timeRange.value = value
  if (value !== 'custom') {
    updateDateRangeByTimeRange()
  }
  emit('time-range-change', value)
}

// 处理自定义日期范围变化
const handleDateRangeChange = (value) => {
  dateRange.value = value
  emit('date-range-change', value)
}

// 处理数据类型变化
const handleDataTypeChange = (value) => {
  emit('data-type-change', value)
}

// 应用筛选
const handleApply = () => {
  emit('apply', currentFilters.value)
}

// 重置筛选条件
const handleReset = () => {
  initDefaults()
  emit('reset', currentFilters.value)
}

// 监听属性变化，更新默认值
watch(
  () => [props.defaultStores, props.defaultTimeRange, props.defaultDataTypes],
  () => {
    initDefaults()
  },
  { immediate: true, deep: true }
)

// Emits
const emit = defineEmits([
  'store-change',
  'time-range-change',
  'date-range-change',
  'data-type-change',
  'apply',
  'reset'
])

// 默认导出
defineExpose({
  selectedStores,
  timeRange,
  dateRange,
  selectedDataTypes,
  currentFilters,
  handleApply,
  handleReset
})
</script>

<style lang="scss" scoped>
.filter-panel {
  width: 100%;
  padding: 1rem 1.5rem;
  background: rgba(10, 14, 39, 0.5);
  border-radius: 8px;
  border: 1px solid rgba(102, 126, 234, 0.3);
  backdrop-filter: blur(10px);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1.5rem 2rem;
  margin-bottom: 1rem;

  @media (max-width: 1400px) {
    padding: 0.9rem 1.2rem;
    gap: 1.2rem 1.8rem;
  }

  @media (max-width: 1200px) {
    gap: 1rem 1.5rem;
  }

  @media (max-width: 768px) {
    padding: 0.8rem 1rem;
    gap: 1rem;
  }
}

.filter-section {
  display: flex;
  align-items: center;
  gap: 0.8rem;

  &.actions {
    margin-left: auto;

    @media (max-width: 768px) {
      margin-left: 0;
      width: 100%;
      justify-content: flex-end;
    }
  }

  @media (max-width: 768px) {
    width: 100%;
    flex-wrap: wrap;
  }
}

.filter-label {
  font-size: 0.95rem;
  font-weight: 500;
  color: #a0aec0;
  white-space: nowrap;

  @media (max-width: 1400px) {
    font-size: 0.9rem;
  }

  @media (max-width: 768px) {
    width: 100%;
    margin-bottom: 0.3rem;
  }
}

.store-select {
  min-width: 200px;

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
    min-width: 250px;
  }

  :deep(.el-select-dropdown__item) {
    color: #e2e8f0;

    &:hover {
      background: rgba(102, 126, 234, 0.1);
    }

    &.selected {
      background: rgba(102, 126, 234, 0.2);
      color: #667eea;
    }
  }

  :deep(.el-tag) {
    background: rgba(102, 126, 234, 0.2);
    border: 1px solid rgba(102, 126, 234, 0.5);
    color: #667eea;

    .el-icon-close {
      color: #e2e8f0;
    }
  }

  @media (max-width: 1400px) {
    min-width: 180px;
  }

  @media (max-width: 768px) {
    width: 100%;
    min-width: auto;
  }
}

.option-content {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;

  .store-name {
    font-size: 0.95rem;
    font-weight: 600;
    color: #e2e8f0;
  }

  .store-info {
    font-size: 0.8rem;
    color: #a0aec0;
    opacity: 0.8;
  }
}

:deep(.el-radio-group) {
  .el-radio-button__inner {
    background: rgba(10, 14, 39, 0.8);
    border: 1px solid rgba(102, 126, 234, 0.5);
    color: #a0aec0;
    font-size: 0.9rem;

    &:hover {
      color: #667eea;
    }
  }

  .el-radio-button__orig-radio:checked + .el-radio-button__inner {
    background: #667eea;
    border-color: #667eea;
    color: #ffffff;
  }

  // 调整边框样式，让按钮看起来是连接在一起的
  .el-radio-button:first-child .el-radio-button__inner {
    border-radius: 4px 0 0 4px;
  }

  .el-radio-button:last-child .el-radio-button__inner {
    border-radius: 0 4px 4px 0;
  }

  .el-radio-button:not(:first-child):not(:last-child) .el-radio-button__inner {
    border-radius: 0;
  }
}

.date-picker {
  min-width: 240px;

  :deep(.el-input__wrapper) {
    background: rgba(10, 14, 39, 0.8);
    border: 1px solid rgba(102, 126, 234, 0.5);

    &:focus-within {
      box-shadow: 0 0 10px rgba(102, 126, 234, 0.3);
      border-color: #667eea;
    }

    &.is-disabled {
      background: rgba(10, 14, 39, 0.5);
      border-color: rgba(102, 126, 234, 0.2);
    }
  }

  :deep(.el-input__inner) {
    color: #e2e8f0;
    font-size: 0.9rem;

    &.is-disabled {
      color: #a0aec0;
      opacity: 0.6;
    }
  }

  :deep(.el-picker-panel) {
    background: rgba(10, 14, 39, 0.95);
    border: 1px solid rgba(102, 126, 234, 0.5);
    backdrop-filter: blur(10px);
  }

  :deep(.el-date-picker__header-label) {
    color: #e2e8f0;
    font-weight: 600;
  }

  :deep(.el-date-table__header) {
    color: #a0aec0;
  }

  :deep(.el-date-table__cell) {
    .el-date-table__cell-inner {
      color: #e2e8f0;

      &:hover {
        background: rgba(102, 126, 234, 0.1);
      }
    }

    &.is-today {
      .el-date-table__cell-inner {
        color: #667eea;
        font-weight: 600;
      }
    }

    &.is-in-range {
      background: rgba(102, 126, 234, 0.15);
    }

    &.is-range-start,
    &.is-range-end {
      .el-date-table__cell-inner {
        background: #667eea;
        color: #ffffff;
      }
    }
  }

  @media (max-width: 1400px) {
    min-width: 220px;
  }

  @media (max-width: 768px) {
    width: 100%;
    min-width: auto;
  }
}

:deep(.el-checkbox-group) {
  display: flex;
  gap: 1rem;

  @media (max-width: 1200px) {
    gap: 0.8rem;
    flex-wrap: wrap;
  }

  @media (max-width: 768px) {
    width: 100%;
  }

  .el-checkbox {
    .el-checkbox__label {
      color: #a0aec0;
      font-size: 0.9rem;
    }

    .el-checkbox__input.is-checked + .el-checkbox__label {
      color: #667eea;
    }

    .el-checkbox__input {
      .el-checkbox__inner {
        background: rgba(10, 14, 39, 0.8);
        border: 1px solid rgba(102, 126, 234, 0.5);

        &:hover {
          border-color: #667eea;
        }
      }

      &.is-checked .el-checkbox__inner {
        background: #667eea;
        border-color: #667eea;
      }
    }
  }
}

.clear-button {
  :deep(.el-button) {
    background: rgba(245, 101, 101, 0.2);
    border: 1px solid rgba(245, 101, 101, 0.5);
    color: #f56565;
    padding: 7px 12px;
    font-size: 0.9rem;

    &:hover {
      background: rgba(245, 101, 101, 0.3);
      border-color: #f56565;
      color: #ffffff;
    }
  }
}

.apply-button {
  :deep(.el-button--primary) {
    background: #667eea;
    border: 1px solid #667eea;
    padding: 7px 16px;
    font-size: 0.9rem;

    &:hover {
      background: #764ba2;
      border-color: #764ba2;
    }
  }
}

.reset-button {
  :deep(.el-button) {
    background: rgba(102, 126, 234, 0.2);
    border: 1px solid rgba(102, 126, 234, 0.5);
    color: #667eea;
    padding: 7px 16px;
    font-size: 0.9rem;

    &:hover {
      background: rgba(102, 126, 234, 0.3);
      border-color: #667eea;
    }
  }
}

// 响应式调整
@media (max-width: 1400px) {
  .filter-section {
    gap: 0.7rem;
  }

  .filter-label {
    font-size: 0.9rem;
  }

  .store-select {
    min-width: 180px;
  }

  .date-picker {
    min-width: 220px;
  }

  :deep(.el-radio-button__inner) {
    font-size: 0.85rem;
    padding: 7px 10px;
  }

  :deep(.el-checkbox__label) {
    font-size: 0.85rem;
  }
}

@media (max-width: 1200px) {
  .filter-panel {
    gap: 1rem 1.5rem;
  }

  .filter-section {
    gap: 0.6rem;
  }

  .store-select {
    min-width: 160px;
  }

  .date-picker {
    min-width: 200px;
  }

  :deep(.el-radio-button__inner) {
    font-size: 0.8rem;
    padding: 6px 8px;
  }

  :deep(.el-checkbox-group) {
    gap: 0.8rem;
  }
}

@media (max-width: 768px) {
  .filter-panel {
    padding: 0.8rem 1rem;
    gap: 1rem;
  }

  .filter-section {
    width: 100%;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .filter-label {
    width: 100%;
    margin-bottom: 0.3rem;
    font-size: 0.85rem;
  }

  .store-select,
  .date-picker {
    width: 100%;
    min-width: auto;
  }

  :deep(.el-radio-group) {
    width: 100%;
    display: flex;
    flex-wrap: wrap;

    .el-radio-button {
      flex: 1;
      min-width: 0;

      &__inner {
        width: 100%;
        text-align: center;
      }

      &:first-child .el-radio-button__inner {
        border-radius: 4px 4px 0 0;
      }

      &:last-child .el-radio-button__inner {
        border-radius: 0 0 4px 4px;
      }

      &:not(:first-child):not(:last-child) .el-radio-button__inner {
        border-radius: 0;
      }
    }
  }

  :deep(.el-checkbox-group) {
    width: 100%;
    flex-wrap: wrap;
    gap: 0.8rem;

    .el-checkbox {
      flex: 1;
      min-width: 0;
    }
  }

  .filter-section.actions {
    margin-left: 0;
    justify-content: flex-end;
    gap: 0.8rem;
  }
}
</style>
