<template>
  <div class="customer-trend">
    <div class="trend-header">
      <h3 class="trend-title">{{ title }}</h3>
      <div class="trend-controls">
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
          <el-option label="客流数" value="value" />
          <el-option label="销售额" value="salesAmount" />
          <el-option label="订单数" value="orderCount" />
        </el-select>
        <el-button
          v-if="showComparison"
          :type="showGrowth ? 'primary' : ''"
          size="small"
          @click="showGrowth = !showGrowth"
          class="comparison-button"
        >
          {{ showGrowth ? '隐藏趋势' : '显示趋势' }}
        </el-button>
      </div>
    </div>
    <div class="chart-container">
      <div ref="chartRef" class="chart-main"></div>
    </div>
    <div v-if="showStatistics" class="trend-statistics">
      <div class="stat-item" v-for="stat in statistics" :key="stat.key">
        <div class="stat-label">{{ stat.label }}</div>
        <div class="stat-value">
          <span :class="{ 'up': stat.growth > 0, 'down': stat.growth < 0, 'neutral': stat.growth === undefined }">
            {{ formatValue(stat.value, selectedMetric) }}
          </span>
          <span v-if="stat.growth !== undefined" class="stat-growth">
            <el-icon class="growth-arrow" :class="{ 'up': stat.growth > 0, 'down': stat.growth < 0 }">
              <ArrowUp v-if="stat.growth > 0" />
              <ArrowDown v-if="stat.growth < 0" />
            </el-icon>
            {{ Math.abs(stat.growth * 100).toFixed(1) }}%
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'
import { ArrowUp, ArrowDown } from '@element-plus/icons-vue'

// Props
const props = defineProps({
  // 趋势数据
  data: {
    type: Array,
    default: () => []
  },
  // 标题
  title: {
    type: String,
    default: '客流趋势'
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
  // 是否显示对比数据
  showComparison: {
    type: Boolean,
    default: true
  },
  // 是否显示统计信息
  showStatistics: {
    type: Boolean,
    default: true
  },
  // 图表高度
  chartHeight: {
    type: Number,
    default: 350
  }
})

// Refs
const chartRef = ref(null)
const chartInstance = ref(null)
const selectedTimeRange = ref('today')
const selectedMetric = ref('value')
const showGrowth = ref(true)
const resizeObserver = ref(null)

// 过滤后的数据
const filteredData = computed(() => {
  return props.data.map(item => ({
    time: item.time,
    value: item[selectedMetric.value] || item.value || 0,
    growth: item.growth || 0
  }))
})

// 计算统计信息
const statistics = computed(() => {
  if (filteredData.value.length === 0) return []

  const values = filteredData.value.map(item => item.value)
  const maxValue = Math.max(...values)
  const minValue = Math.min(...values)
  const avgValue = values.reduce((sum, val) => sum + val, 0) / values.length
  const totalValue = values.reduce((sum, val) => sum + val, 0)

  // 获取最新值和前一个值
  const latestValue = values[values.length - 1]
  const previousValue = values.length > 1 ? values[values.length - 2] : latestValue
  const latestGrowth = previousValue !== 0 ? ((latestValue - previousValue) / previousValue) : 0

  return [
    {
      key: 'total',
      label: '总计',
      value: totalValue,
      growth: undefined
    },
    {
      key: 'avg',
      label: '平均',
      value: avgValue,
      growth: undefined
    },
    {
      key: 'max',
      label: '最高',
      value: maxValue,
      growth: undefined
    },
    {
      key: 'latest',
      label: '最新',
      value: latestValue,
      growth: latestGrowth
    }
  ]
})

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
    case 'value':
    case 'orderCount':
      return Number(value).toLocaleString('zh-CN')
    default:
      return Number(value).toLocaleString('zh-CN')
  }
}

// 初始化图表
const initChart = () => {
  if (!chartRef.value) return

  // 销毁已有实例
  if (chartInstance.value) {
    chartInstance.value.dispose()
  }

  // 创建新实例
  chartInstance.value = echarts.init(chartRef.value)

  // 设置图表配置
  const option = getChartOption()
  chartInstance.value.setOption(option)
}

// 获取图表配置
const getChartOption = () => {
  const times = filteredData.value.map(item => item.time)
  const values = filteredData.value.map(item => item.value)
  const growthValues = filteredData.value.map(item => item.growth !== undefined ? (item.growth * 100) : null)

  // 计算Y轴最大值，留出一定空间
  const maxValue = values.length > 0 ? Math.max(...values) : 0
  const yAxisMax = maxValue > 0 ? maxValue * 1.3 : 100

  const option = {
    // 背景色
    backgroundColor: 'transparent',

    // 提示框
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(10, 14, 39, 0.9)',
      borderColor: 'rgba(102, 126, 234, 0.5)',
      textStyle: {
        color: '#e2e8f0'
      },
      formatter: (params) => {
        let result = `<div style="margin-bottom: 5px; font-weight: 600;">${params[0].axisValue}</div>`
        params.forEach(param => {
          const value = param.seriesName.includes('增长率')
            ? `${param.value >= 0 ? '+' : ''}${param.value.toFixed(1)}%`
            : formatValue(param.value, selectedMetric.value)
          result += `<div style="display: flex; align-items: center; margin-bottom: 3px;">
            <span style="display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: ${param.color}; margin-right: 8px;"></span>
            <span style="margin-right: 10px;">${param.seriesName}:</span>
            <span style="font-weight: 600; color: ${param.color};">${value}</span>
          </div>`
        })
        return result
      }
    },

    // 图例
    legend: {
      data: showGrowth ? ['指标值', '增长率'] : ['指标值'],
      top: '0%',
      textStyle: {
        color: '#a0aec0',
        fontSize: 12
      },
      icon: 'roundRect',
      itemWidth: 12,
      itemHeight: 4,
      itemGap: 20
    },

    // 网格
    grid: {
      left: '3%',
      right: '4%',
      bottom: showStatistics ? '20%' : '3%',
      top: '15%',
      containLabel: true
    },

    // X轴
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: times,
      axisLine: {
        lineStyle: {
          color: 'rgba(102, 126, 234, 0.3)'
        }
      },
      axisTick: {
        show: false
      },
      axisLabel: {
        color: '#a0aec0',
        fontSize: 11,
        interval: 0,
        formatter: (value) => {
          // 如果是日期且过长，只显示部分
          if (value.length > 5) {
            return value.slice(5)
          }
          return value
        }
      },
      splitLine: {
        show: false
      }
    },

    // Y轴 - 主Y轴（左侧）
    yAxis: [
      {
        type: 'value',
        max: yAxisMax,
        axisLine: {
          lineStyle: {
            color: 'rgba(102, 126, 234, 0.3)'
          }
        },
        axisTick: {
          show: false
        },
        axisLabel: {
          color: '#a0aec0',
          fontSize: 11,
          formatter: (value) => {
            // 根据指标类型格式化Y轴标签
            if (selectedMetric.value === 'salesAmount') {
              return Number(value).toLocaleString('zh-CN')
            }
            return Number(value).toLocaleString('zh-CN')
          }
        },
        splitLine: {
          lineStyle: {
            color: 'rgba(102, 126, 234, 0.1)',
            type: 'dashed'
          }
        }
      },
      // Y轴 - 次Y轴（右侧，用于增长率）
      {
        type: 'value',
        max: 100,
        min: -100,
        axisLabel: {
          formatter: '{value}%',
          color: '#a0aec0',
          fontSize: 10
        },
        axisLine: {
          show: false
        },
        axisTick: {
          show: false
        },
        splitLine: {
          show: false
        }
      }
    ],

    // 系列数据
    series: [
      {
        name: '指标值',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: {
          color: '#667eea',
          width: 3
        },
        itemStyle: {
          color: '#667eea',
          borderColor: '#0a0e27',
          borderWidth: 2
        },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(102, 126, 234, 0.5)' },
            { offset: 1, color: 'rgba(102, 126, 234, 0.05)' }
          ])
        },
        data: values
      },
      {
        name: '增长率',
        type: 'bar',
        yAxisIndex: 1,
        barWidth: '40%',
        itemStyle: {
          color: (params) => {
            const value = params.value
            return value >= 0 ? '#48bb78' : '#f56565'
          },
          borderRadius: [4, 4, 0, 0]
        },
        data: growthValues,
        show: showGrowth
      }
    ],

    // 动画
    animationDuration: 1000,
    animationEasing: 'cubicOut'
  }

  return option
}

// 更新图表
const updateChart = () => {
  if (!chartInstance.value) return

  const option = getChartOption()
  chartInstance.value.setOption(option, true)
}

// 处理时间范围变化
const handleTimeRangeChange = (value) => {
  emit('time-range-change', value)
}

// 处理指标变化
const handleMetricChange = (value) => {
  emit('metric-change', value)
}

// 监听数据变化
watch(
  () => props.data,
  () => {
    nextTick(() => {
      updateChart()
    })
  },
  { deep: true }
)

// 监听指标和显示增长变化
watch([selectedMetric, showGrowth], () => {
  nextTick(() => {
    updateChart()
  })
})

// 监听图表高度变化
watch(
  () => props.chartHeight,
  () => {
    nextTick(() => {
      if (chartInstance.value) {
        chartInstance.value.resize()
      }
    })
  }
)

// 窗口大小变化时重新调整图表
const handleResize = () => {
  if (chartInstance.value) {
    chartInstance.value.resize()
  }
}

// 挂载时初始化
onMounted(() => {
  nextTick(() => {
    initChart()
  })

  // 监听窗口大小变化
  resizeObserver.value = new ResizeObserver(handleResize)
  if (chartRef.value) {
    resizeObserver.value.observe(chartRef.value)
  }
})

// 卸载时清理
onUnmounted(() => {
  if (chartInstance.value) {
    chartInstance.value.dispose()
    chartInstance.value = null
  }

  if (resizeObserver.value) {
    resizeObserver.value.disconnect()
    resizeObserver.value = null
  }
})

// Emits
const emit = defineEmits(['time-range-change', 'metric-change'])

// 默认导出
defineExpose({
  initChart,
  updateChart,
  chartInstance
})
</script>

<style lang="scss" scoped>
.customer-trend {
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

.trend-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.5rem;
  flex-shrink: 0;
}

.trend-title {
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

.trend-controls {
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

.comparison-button {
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

.chart-container {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0.5rem 0;
}

.chart-main {
  width: 100%;
  height: 100%;
  min-height: 250px;
}

.trend-statistics {
  display: flex;
  align-items: center;
  justify-content: space-around;
  gap: 1rem;
  margin-top: 1.5rem;
  padding-top: 1.5rem;
  border-top: 1px solid rgba(102, 126, 234, 0.3);
  flex-shrink: 0;

  @media (max-width: 1200px) {
    gap: 0.8rem;
  }

  @media (max-width: 768px) {
    flex-direction: column;
    gap: 1rem;
    align-items: flex-start;
    margin-top: 1rem;
    padding-top: 1rem;
  }
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.3rem;
  min-width: 80px;

  @media (max-width: 768px) {
    flex-direction: row;
    justify-content: space-between;
    min-width: auto;
    width: 100%;
  }
}

.stat-label {
  font-size: 0.9rem;
  color: #a0aec0;
  font-weight: 500;

  @media (max-width: 768px) {
    font-size: 0.85rem;
  }
}

.stat-value {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 1.1rem;
  font-weight: 700;
  color: #e2e8f0;

  @media (max-width: 768px) {
    font-size: 1rem;
  }
}

.stat-growth {
  display: flex;
  align-items: center;
  gap: 0.2rem;
  font-size: 0.9rem;

  .growth-arrow {
    font-size: 0.8rem;
  }
}

// 颜色状态
.up {
  color: #48bb78;
}

.down {
  color: #f56565;
}

.neutral {
  color: #e2e8f0;
}

// 响应式调整
@media (max-width: 1400px) {
  .customer-trend {
    padding: 1.2rem;
  }

  .trend-title {
    font-size: 1.2rem;
  }

  .trend-controls {
    gap: 0.8rem;
  }

  .time-range-select,
  .metric-select {
    min-width: 90px;
  }

  .trend-statistics {
    margin-top: 1.2rem;
    padding-top: 1.2rem;
  }

  .stat-item {
    min-width: 70px;
  }

  .stat-value {
    font-size: 1rem;
  }
}

@media (max-width: 1200px) {
  .trend-controls {
    flex-wrap: wrap;
  }

  .time-range-select,
  .metric-select {
    min-width: 80px;
  }

  .comparison-button {
    :deep(.el-button) {
      padding: 7px 12px;
      font-size: 0.85rem;
    }
  }

  .stat-value {
    font-size: 0.95rem;
  }

  .stat-growth {
    font-size: 0.85rem;
  }
}

@media (max-width: 768px) {
  .customer-trend {
    padding: 1rem;
  }

  .trend-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
  }

  .trend-title {
    font-size: 1.1rem;
  }

  .trend-controls {
    width: 100%;
    justify-content: flex-start;
  }

  .time-range-select,
  .metric-select {
    min-width: 75px;
  }

  .chart-container {
    padding: 0;
  }

  .chart-main {
    min-height: 200px;
  }

  .trend-statistics {
    margin-top: 1rem;
    padding-top: 1rem;
  }
}
</style>
