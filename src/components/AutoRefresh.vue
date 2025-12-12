<template>
  <div class="auto-refresh">
    <div class="refresh-status">
      <span class="status-label">自动刷新：</span>
      <span class="status-indicator" :class="{ active: isActive }">
        <span class="indicator-dot"></span>
        <span class="indicator-text">{{ isActive ? '已开启' : '已关闭' }}</span>
      </span>
    </div>

    <div class="refresh-controls">
      <span class="control-label">刷新间隔：</span>
      <el-select
        v-model="selectedInterval"
        size="small"
        @change="handleIntervalChange"
        class="interval-select"
        :disabled="!isActive"
      >
        <el-option label="10秒" :value="10" />
        <el-option label="30秒" :value="30" />
        <el-option label="1分钟" :value="60" />
        <el-option label="3分钟" :value="180" />
        <el-option label="5分钟" :value="300" />
      </el-select>

      <el-button
        :type="isActive ? 'danger' : 'primary'"
        size="small"
        @click="toggleAutoRefresh"
        class="toggle-button"
      >
        <el-icon v-if="isActive"><Close /></el-icon>
        <el-icon v-else><Refresh /></el-icon>
        {{ isActive ? '停止刷新' : '开始刷新' }}
      </el-button>

      <el-button
        size="small"
        @click="handleManualRefresh"
        :loading="isRefreshing"
        class="refresh-button"
      >
        <el-icon><Refresh /></el-icon>
        手动刷新
      </el-button>
    </div>

    <div class="refresh-info">
      <span class="info-label">上次刷新：</span>
      <span class="info-time">{{ lastRefreshTime }}</span>
      <span class="info-countdown" v-if="isActive">
        （下次刷新：{{ countdown }}秒）
      </span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { Close, Refresh } from '@element-plus/icons-vue'

// Props
const props = defineProps({
  // 是否默认开启自动刷新
  defaultActive: {
    type: Boolean,
    default: false
  },
  // 默认刷新间隔（秒）
  defaultInterval: {
    type: Number,
    default: 30
  },
  // 支持的刷新间隔选项（秒）
  intervalOptions: {
    type: Array,
    default: () => [10, 30, 60, 180, 300]
  },
  // 刷新时的回调函数
  onRefresh: {
    type: Function,
    default: null
  }
})

// Refs
const isActive = ref(false)
const selectedInterval = ref(30)
const isRefreshing = ref(false)
const lastRefreshTime = ref('从未刷新')
const countdown = ref(0)
const timer = ref(null)
const countdownTimer = ref(null)

// 计算属性
const formattedInterval = computed(() => {
  if (selectedInterval.value < 60) {
    return `${selectedInterval.value}秒`
  } else if (selectedInterval.value < 3600) {
    const minutes = Math.floor(selectedInterval.value / 60)
    const seconds = selectedInterval.value % 60
    return seconds > 0 ? `${minutes}分${seconds}秒` : `${minutes}分钟`
  } else {
    const hours = Math.floor(selectedInterval.value / 3600)
    const minutes = Math.floor((selectedInterval.value % 3600) / 60)
    return minutes > 0 ? `${hours}小时${minutes}分` : `${hours}小时`
  }
})

// 初始化
const init = () => {
  isActive.value = props.defaultActive
  selectedInterval.value = props.defaultInterval

  // 如果默认开启自动刷新，则启动定时器
  if (isActive.value) {
    startTimer()
    startCountdown()
  }
}

// 启动定时器
const startTimer = () => {
  // 清除之前的定时器
  if (timer.value) {
    clearInterval(timer.value)
    timer.value = null
  }

  // 启动新的定时器
  timer.value = setInterval(() => {
    performRefresh()
  }, selectedInterval.value * 1000)
}

// 启动倒计时
const startCountdown = () => {
  // 清除之前的倒计时定时器
  if (countdownTimer.value) {
    clearInterval(countdownTimer.value)
    countdownTimer.value = null
  }

  // 初始化倒计时
  countdown.value = selectedInterval.value

  // 启动倒计时定时器
  countdownTimer.value = setInterval(() => {
    countdown.value--

    // 倒计时结束，重置
    if (countdown.value <= 0) {
      countdown.value = selectedInterval.value
    }
  }, 1000)
}

// 停止定时器
const stopTimer = () => {
  if (timer.value) {
    clearInterval(timer.value)
    timer.value = null
  }

  if (countdownTimer.value) {
    clearInterval(countdownTimer.value)
    countdownTimer.value = null
  }

  countdown.value = 0
}

// 执行刷新
const performRefresh = async () => {
  isRefreshing.value = true

  try {
    // 调用刷新回调函数
    if (props.onRefresh && typeof props.onRefresh === 'function') {
      await props.onRefresh()
    }

    // 更新上次刷新时间
    updateLastRefreshTime()
  } catch (error) {
    console.error('自动刷新失败:', error)
  } finally {
    isRefreshing.value = false
  }
}

// 手动刷新
const handleManualRefresh = async () => {
  await performRefresh()
}

// 切换自动刷新状态
const toggleAutoRefresh = () => {
  isActive.value = !isActive.value

  if (isActive.value) {
    startTimer()
    startCountdown()
    performRefresh() // 立即刷新一次
  } else {
    stopTimer()
  }

  // 触发状态变化事件
  emit('status-change', isActive.value)
}

// 处理刷新间隔变化
const handleIntervalChange = (value) => {
  selectedInterval.value = value

  // 如果自动刷新已开启，则重启定时器
  if (isActive.value) {
    startTimer()
    startCountdown()
  }

  // 触发间隔变化事件
  emit('interval-change', value)
}

// 更新上次刷新时间
const updateLastRefreshTime = () => {
  const now = new Date()
  const hours = String(now.getHours()).padStart(2, '0')
  const minutes = String(now.getMinutes()).padStart(2, '0')
  const seconds = String(now.getSeconds()).padStart(2, '0')
  lastRefreshTime.value = `${hours}:${minutes}:${seconds}`
}

// 监听自动刷新状态变化
watch(isActive, (newActive, oldActive) => {
  if (newActive && !oldActive) {
    startTimer()
    startCountdown()
  } else if (!newActive && oldActive) {
    stopTimer()
  }
})

// 监听刷新间隔变化
watch(selectedInterval, (newInterval) => {
  if (isActive.value) {
    startTimer()
    startCountdown()
  }
})

// 组件挂载时初始化
onMounted(() => {
  init()
})

// 组件卸载时清理定时器
onUnmounted(() => {
  stopTimer()
})

// Emits
const emit = defineEmits(['status-change', 'interval-change', 'refresh'])

// 默认导出
defineExpose({
  isActive,
  selectedInterval,
  lastRefreshTime,
  isRefreshing,
  toggleAutoRefresh,
  handleManualRefresh,
  performRefresh
})
</script>

<style lang="scss" scoped>
.auto-refresh {
  display: flex;
  align-items: center;
  gap: 2rem;
  padding: 0.8rem 1.2rem;
  background: rgba(10, 14, 39, 0.5);
  border-radius: 8px;
  border: 1px solid rgba(102, 126, 234, 0.3);
  backdrop-filter: blur(10px);
  font-size: 0.9rem;

  @media (max-width: 1200px) {
    gap: 1.5rem;
    padding: 0.7rem 1rem;
  }

  @media (max-width: 768px) {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
    padding: 0.8rem 1rem;
  }
}

.refresh-status,
.refresh-controls,
.refresh-info {
  display: flex;
  align-items: center;
  gap: 0.6rem;

  @media (max-width: 768px) {
    width: 100%;
  }
}

.status-label,
.control-label,
.info-label {
  color: #a0aec0;
  font-weight: 500;
  white-space: nowrap;

  @media (max-width: 1200px) {
    font-size: 0.85rem;
  }
}

.status-indicator {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.3rem 0.8rem;
  background: rgba(10, 14, 39, 0.6);
  border-radius: 20px;
  border: 1px solid rgba(102, 126, 234, 0.3);
  transition: all 0.3s ease;

  &.active {
    background: rgba(72, 187, 120, 0.15);
    border-color: rgba(72, 187, 120, 0.5);
  }

  @media (max-width: 1200px) {
    padding: 0.25rem 0.7rem;
  }
}

.indicator-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #a0aec0;
  transition: all 0.3s ease;

  .status-indicator.active & {
    background: #48bb78;
    box-shadow: 0 0 8px rgba(72, 187, 120, 0.6);
    animation: pulse 2s infinite;
  }
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.8;
    transform: scale(1.1);
  }
}

.indicator-text {
  color: #a0aec0;
  font-size: 0.85rem;
  font-weight: 500;

  .status-indicator.active & {
    color: #48bb78;
  }

  @media (max-width: 1200px) {
    font-size: 0.8rem;
  }
}

.interval-select {
  min-width: 90px;

  :deep(.el-input__wrapper) {
    background: rgba(10, 14, 39, 0.8);
    border: 1px solid rgba(102, 126, 234, 0.5);
    transition: all 0.3s ease;

    &:focus-within {
      box-shadow: 0 0 10px rgba(102, 126, 234, 0.3);
      border-color: #667eea;
    }

    &.is-disabled {
      background: rgba(10, 14, 39, 0.3);
      border-color: rgba(102, 126, 234, 0.2);
    }
  }

  :deep(.el-input__inner) {
    color: #e2e8f0;
    font-size: 0.85rem;

    &.is-disabled {
      color: #a0aec0;
      opacity: 0.6;
    }
  }

  :deep(.el-select-dropdown) {
    background: rgba(10, 14, 39, 0.95);
    border: 1px solid rgba(102, 126, 234, 0.5);
    backdrop-filter: blur(10px);
  }

  :deep(.el-select-dropdown__item) {
    color: #e2e8f0;
    font-size: 0.85rem;

    &:hover {
      background: rgba(102, 126, 234, 0.1);
    }

    &.selected {
      background: rgba(102, 126, 234, 0.2);
      color: #667eea;
    }
  }

  @media (max-width: 1200px) {
    min-width: 85px;
  }
}

.toggle-button,
.refresh-button {
  padding: 0.3rem 0.8rem;
  font-size: 0.85rem;
  display: flex;
  align-items: center;
  gap: 0.3rem;

  :deep(.el-button) {
    padding: 7px 12px;
    font-size: 0.85rem;

    .el-icon {
      font-size: 14px;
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

  :deep(.el-button--danger) {
    background: #f56565;
    border-color: #f56565;

    &:hover {
      background: #e53e3e;
      border-color: #e53e3e;
    }
  }

  :deep(.el-button.is-loading) {
    color: transparent;

    .el-icon {
      color: transparent;
    }
  }

  @media (max-width: 1200px) {
    :deep(.el-button) {
      padding: 6px 10px;
      font-size: 0.8rem;
    }
  }
}

.refresh-button {
  :deep(.el-button) {
    background: rgba(102, 126, 234, 0.2);
    border: 1px solid rgba(102, 126, 234, 0.5);
    color: #667eea;

    &:hover {
      background: rgba(102, 126, 234, 0.3);
      border-color: #667eea;
    }
  }
}

.info-time {
  color: #e2e8f0;
  font-weight: 500;
}

.info-countdown {
  color: #48bb78;
  font-size: 0.85rem;
}

// 响应式调整
@media (max-width: 1400px) {
  .auto-refresh {
    gap: 1.8rem;
    padding: 0.75rem 1.1rem;
  }

  .status-indicator {
    padding: 0.25rem 0.75rem;
  }

  .toggle-button,
  .refresh-button {
    :deep(.el-button) {
      padding: 6px 11px;
    }
  }
}

@media (max-width: 1200px) {
  .auto-refresh {
    gap: 1.5rem;
    padding: 0.7rem 1rem;
    font-size: 0.85rem;
  }

  .refresh-status,
  .refresh-controls,
  .refresh-info {
    gap: 0.5rem;
  }

  .status-label,
  .control-label,
  .info-label {
    font-size: 0.85rem;
  }

  .indicator-text {
    font-size: 0.8rem;
  }

  .interval-select {
    min-width: 85px;
  }

  .toggle-button,
  .refresh-button {
    :deep(.el-button) {
      padding: 6px 10px;
      font-size: 0.8rem;
    }
  }

  .info-countdown {
    font-size: 0.8rem;
  }
}

@media (max-width: 768px) {
  .auto-refresh {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
    padding: 0.8rem 1rem;
  }

  .refresh-status,
  .refresh-controls,
  .refresh-info {
    width: 100%;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .status-label,
  .control-label,
  .info-label {
    width: 100%;
    margin-bottom: 0.2rem;
  }

  .status-indicator {
    margin-bottom: 0.2rem;
  }

  .interval-select {
    flex: 1;
    min-width: 100px;
  }

  .toggle-button,
  .refresh-button {
    flex: 1;
    justify-content: center;
  }

  .refresh-info {
    order: 4;
  }

  .info-time {
    margin-right: 0.5rem;
  }

  .info-countdown {
    margin-left: 0.5rem;
  }
}
</style>
