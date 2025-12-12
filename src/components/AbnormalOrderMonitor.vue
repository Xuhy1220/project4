<template>
  <div class="abnormal-order-monitor">
    <div class="monitor-header">
      <h3 class="monitor-title">{{ title }}</h3>
      <div class="monitor-controls">
        <el-select
          v-model="selectedSeverity"
          placeholder="按严重程度筛选"
          size="small"
          @change="handleSeverityChange"
          class="severity-select"
        >
          <el-option label="全部" value="" />
          <el-option label="高" value="high" />
          <el-option label="中" value="medium" />
          <el-option label="低" value="low" />
        </el-select>
        <el-select
          v-model="selectedStatus"
          placeholder="按状态筛选"
          size="small"
          @change="handleStatusChange"
          class="status-select"
        >
          <el-option label="全部" value="" />
          <el-option label="待处理" value="pending" />
          <el-option label="处理中" value="processing" />
          <el-option label="已解决" value="resolved" />
          <el-option label="已忽略" value="ignored" />
        </el-select>
        <el-button
          type="primary"
          size="small"
          @click="handleRefresh"
          :loading="isRefreshing"
          class="refresh-button"
        >
          <el-icon><Refresh /></el-icon>
          刷新
        </el-button>
      </div>
    </div>

    <div class="monitor-body">
      <div class="stats-bar">
        <div class="stat-item" v-for="stat in stats" :key="stat.key">
          <div class="stat-label">{{ stat.label }}</div>
          <div class="stat-value">
            <span class="value-number">{{ stat.value }}</span>
            <span class="value-trend" v-if="stat.trend">
              <el-icon :class="{ 'up': stat.trend > 0, 'down': stat.trend < 0 }">
                <ArrowUp v-if="stat.trend > 0" />
                <ArrowDown v-if="stat.trend < 0" />
              </el-icon>
              {{ Math.abs(stat.trend) }}%
            </span>
          </div>
        </div>
      </div>

      <div class="orders-table">
        <el-table
          :data="paginatedOrders"
          style="width: 100%"
          size="small"
          :row-class-name="tableRowClassName"
          @row-click="handleRowClick"
        >
          <el-table-column prop="id" label="订单号" width="140" show-overflow-tooltip />
          <el-table-column prop="storeName" label="门店" width="120" show-overflow-tooltip />
          <el-table-column prop="abnormalTypeName" label="异常类型" width="100">
            <template #default="{ row }">
              <el-tag :type="getTypeTagType(row.abnormalType)" size="small">
                {{ row.abnormalTypeName }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="severity" label="严重程度" width="80">
            <template #default="{ row }">
              <div class="severity-indicator">
                <span class="severity-dot" :class="row.severity"></span>
                <span class="severity-text">{{ getSeverityText(row.severity) }}</span>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="amount" label="金额" width="90" align="right">
            <template #default="{ row }">
              <span>{{ formatAmount(row.amount) }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="description" label="异常描述" show-overflow-tooltip min-width="200" />
          <el-table-column prop="status" label="处理状态" width="90">
            <template #default="{ row }">
              <el-tag :type="getStatusTagType(row.status)" size="small">
                {{ getStatusText(row.status) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="orderTime" label="订单时间" width="130">
            <template #default="{ row }">
              <span>{{ formatTime(row.orderTime) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="120" fixed="right">
            <template #default="{ row }">
              <el-button
                size="small"
                @click="handleProcess(row)"
                :disabled="row.status === 'resolved' || row.status === 'ignored'"
              >
                {{ row.status === 'processing' ? '处理中' : '处理' }}
              </el-button>
              <el-button
                v-if="row.status !== 'resolved' && row.status !== 'ignored'"
                size="small"
                type="danger"
                plain
                @click="handleIgnore(row)"
              >
                忽略
              </el-button>
            </template>
          </el-table-column>
        </el-table>

        <div class="pagination-container">
          <el-pagination
            v-model:current-page="currentPage"
            v-model:page-size="pageSize"
            :page-sizes="[10, 20, 50]"
            :total="filteredOrders.length"
            layout="total, sizes, prev, pager, next, jumper"
            @size-change="handleSizeChange"
            @current-change="handleCurrentChange"
          />
        </div>
      </div>
    </div>

    <!-- 处理异常订单对话框 -->
    <el-dialog
      v-model="processDialogVisible"
      :title="`处理异常订单 - ${selectedOrder?.id}`"
      width="50%"
      :before-close="handleProcessDialogClose"
    >
      <div v-if="selectedOrder" class="process-dialog-content">
        <div class="order-detail">
          <h4>订单详情</h4>
          <el-descriptions :column="2" border size="small">
            <el-descriptions-item label="订单号">{{ selectedOrder.id }}</el-descriptions-item>
            <el-descriptions-item label="门店">{{ selectedOrder.storeName }}</el-descriptions-item>
            <el-descriptions-item label="客户姓名">{{ selectedOrder.customerName }}</el-descriptions-item>
            <el-descriptions-item label="客户电话">{{ selectedOrder.customerPhone }}</el-descriptions-item>
            <el-descriptions-item label="异常类型">
              <el-tag :type="getTypeTagType(selectedOrder.abnormalType)" size="small">
                {{ selectedOrder.abnormalTypeName }}
              </el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="严重程度">
              <div class="severity-indicator">
                <span class="severity-dot" :class="selectedOrder.severity"></span>
                <span class="severity-text">{{ getSeverityText(selectedOrder.severity) }}</span>
              </div>
            </el-descriptions-item>
            <el-descriptions-item label="订单金额">{{ formatAmount(selectedOrder.amount) }}</el-descriptions-item>
            <el-descriptions-item label="订单时间">{{ formatTime(selectedOrder.orderTime) }}</el-descriptions-item>
            <el-descriptions-item label="当前状态" :span="2">
              <el-tag :type="getStatusTagType(selectedOrder.status)" size="small">
                {{ getStatusText(selectedOrder.status) }}
              </el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="异常描述" :span="2">{{ selectedOrder.description }}</el-descriptions-item>
          </el-descriptions>
        </div>

        <div class="process-form">
          <h4>处理记录</h4>
          <el-form :model="processForm" label-width="80px" size="small">
            <el-form-item label="处理结果">
              <el-radio-group v-model="processForm.result">
                <el-radio label="resolved">已解决</el-radio>
                <el-radio label="partially_resolved">部分解决</el-radio>
                <el-radio label="not_resolved">未解决</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item label="处理说明">
              <el-input
                v-model="processForm.note"
                type="textarea"
                :rows="3"
                placeholder="请输入处理说明"
              />
            </el-form-item>
            <el-form-item label="处理人">
              <el-input v-model="processForm.handler" placeholder="请输入处理人姓名" />
            </el-form-item>
          </el-form>
        </div>
      </div>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="handleProcessDialogClose">取消</el-button>
          <el-button type="primary" @click="handleConfirmProcess">确定处理</el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 忽略异常订单确认框 -->
    <el-dialog
      v-model="ignoreDialogVisible"
      title="忽略异常订单"
      width="40%"
    >
      <div class="ignore-dialog-content">
        <p>您确定要忽略这个异常订单吗？</p>
        <p class="order-info">订单号：{{ selectedOrder?.id }}</p>
        <p class="order-info">异常类型：{{ selectedOrder?.abnormalTypeName }}</p>
        <el-form :model="ignoreForm" label-width="80px" size="small">
          <el-form-item label="忽略原因">
            <el-input
              v-model="ignoreForm.reason"
              type="textarea"
              :rows="3"
              placeholder="请输入忽略原因"
            />
          </el-form-item>
        </el-form>
      </div>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="ignoreDialogVisible = false">取消</el-button>
          <el-button type="danger" @click="handleConfirmIgnore">确定忽略</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { Refresh, ArrowUp, ArrowDown } from '@element-plus/icons-vue'

// Props
const props = defineProps({
  // 异常订单数据
  data: {
    type: Array,
    default: () => []
  },
  // 标题
  title: {
    type: String,
    default: '异常订单监控'
  },
  // 默认每页显示数量
  defaultPageSize: {
    type: Number,
    default: 10
  }
})

// Refs
const selectedSeverity = ref('')
const selectedStatus = ref('')
const currentPage = ref(1)
const pageSize = ref(props.defaultPageSize)
const isRefreshing = ref(false)
const processDialogVisible = ref(false)
const ignoreDialogVisible = ref(false)
const selectedOrder = ref(null)
const processForm = ref({
  result: 'resolved',
  note: '',
  handler: ''
})
const ignoreForm = ref({
  reason: ''
})

// 过滤后的订单数据
const filteredOrders = computed(() => {
  return props.data.filter(order => {
    const severityMatch = !selectedSeverity.value || order.severity === selectedSeverity.value
    const statusMatch = !selectedStatus.value || order.status === selectedStatus.value
    return severityMatch && statusMatch
  })
})

// 分页后的订单数据
const paginatedOrders = computed(() => {
  const startIndex = (currentPage.value - 1) * pageSize.value
  const endIndex = startIndex + pageSize.value
  return filteredOrders.value.slice(startIndex, endIndex)
})

// 统计数据
const stats = computed(() => {
  const total = props.data.length
  const highSeverity = props.data.filter(order => order.severity === 'high').length
  const mediumSeverity = props.data.filter(order => order.severity === 'medium').length
  const lowSeverity = props.data.filter(order => order.severity === 'low').length
  const pending = props.data.filter(order => order.status === 'pending').length
  const processing = props.data.filter(order => order.status === 'processing').length
  const resolved = props.data.filter(order => order.status === 'resolved').length
  const ignored = props.data.filter(order => order.status === 'ignored').length

  // 模拟趋势数据
  return [
    { key: 'total', label: '总异常数', value: total, trend: total > 0 ? Math.floor(Math.random() * 20 - 10) : 0 },
    { key: 'high', label: '高严重度', value: highSeverity, trend: highSeverity > 0 ? Math.floor(Math.random() * 15 - 5) : 0 },
    { key: 'medium', label: '中严重度', value: mediumSeverity, trend: mediumSeverity > 0 ? Math.floor(Math.random() * 15 - 5) : 0 },
    { key: 'low', label: '低严重度', value: lowSeverity, trend: lowSeverity > 0 ? Math.floor(Math.random() * 15 - 5) : 0 },
    { key: 'pending', label: '待处理', value: pending, trend: pending > 0 ? Math.floor(Math.random() * 10 - 5) : 0 },
    { key: 'processing', label: '处理中', value: processing, trend: processing > 0 ? Math.floor(Math.random() * 10 - 5) : 0 },
    { key: 'resolved', label: '已解决', value: resolved, trend: resolved > 0 ? Math.floor(Math.random() * 10 - 5) : 0 },
    { key: 'ignored', label: '已忽略', value: ignored, trend: ignored > 0 ? Math.floor(Math.random() * 10 - 5) : 0 }
  ]
})

// 获取严重程度文本
const getSeverityText = (severity) => {
  const severityMap = {
    'high': '高',
    'medium': '中',
    'low': '低'
  }
  return severityMap[severity] || severity
}

// 获取状态文本
const getStatusText = (status) => {
  const statusMap = {
    'pending': '待处理',
    'processing': '处理中',
    'resolved': '已解决',
    'ignored': '已忽略'
  }
  return statusMap[status] || status
}

// 获取异常类型标签类型
const getTypeTagType = (type) => {
  const typeMap = {
    'payment_timeout': 'warning',
    'unusual_amount': 'danger',
    'suspicious_activity': 'danger',
    'inventory_mismatch': 'warning',
    'shipping_issue': 'info',
    'customer_complaint': 'warning'
  }
  return typeMap[type] || 'info'
}

// 获取状态标签类型
const getStatusTagType = (status) => {
  const statusMap = {
    'pending': 'warning',
    'processing': 'info',
    'resolved': 'success',
    'ignored': 'danger'
  }
  return statusMap[status] || 'info'
}

// 格式化金额
const formatAmount = (amount) => {
  if (amount === null || amount === undefined) return '-'
  return Number(amount).toLocaleString('zh-CN', {
    style: 'currency',
    currency: 'CNY',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })
}

// 格式化时间
const formatTime = (time) => {
  if (!time) return '-'
  const date = new Date(time)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

// 表格行类名
const tableRowClassName = ({ row }) => {
  if (row.status === 'pending') return 'row-pending'
  if (row.status === 'processing') return 'row-processing'
  if (row.status === 'resolved') return 'row-resolved'
  if (row.status === 'ignored') return 'row-ignored'
  return ''
}

// 处理严重程度筛选变化
const handleSeverityChange = (value) => {
  selectedSeverity.value = value
  currentPage.value = 1
  emit('filter-change', { severity: value, status: selectedStatus.value })
}

// 处理状态筛选变化
const handleStatusChange = (value) => {
  selectedStatus.value = value
  currentPage.value = 1
  emit('filter-change', { severity: selectedSeverity.value, status: value })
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

// 处理刷新
const handleRefresh = () => {
  isRefreshing.value = true
  // 模拟刷新延迟
  setTimeout(() => {
    isRefreshing.value = false
    emit('refresh')
  }, 1000)
}

// 处理表格行点击
const handleRowClick = (row) => {
  selectedOrder.value = row
  processDialogVisible.value = true
  // 重置表单
  processForm.value = {
    result: 'resolved',
    note: '',
    handler: ''
  }
}

// 处理异常订单
const handleProcess = (row) => {
  selectedOrder.value = row
  processDialogVisible.value = true
  // 重置表单
  processForm.value = {
    result: 'resolved',
    note: '',
    handler: ''
  }
}

// 处理忽略异常订单
const handleIgnore = (row) => {
  selectedOrder.value = row
  ignoreDialogVisible.value = true
  // 重置表单
  ignoreForm.value = {
    reason: ''
  }
}

// 处理异常订单对话框关闭
const handleProcessDialogClose = () => {
  processDialogVisible.value = false
  selectedOrder.value = null
  processForm.value = {
    result: 'resolved',
    note: '',
    handler: ''
  }
}

// 处理确认处理异常订单
const handleConfirmProcess = () => {
  if (!selectedOrder.value) return

  // 验证表单
  if (!processForm.value.note) {
    ElMessage.warning('请输入处理说明')
    return
  }

  if (!processForm.value.handler) {
    ElMessage.warning('请输入处理人姓名')
    return
  }

  // 触发处理事件
  emit('process-order', {
    orderId: selectedOrder.value.id,
    ...processForm.value
  })

  // 关闭对话框
  handleProcessDialogClose()

  ElMessage.success('异常订单处理成功')
}

// 处理确认忽略异常订单
const handleConfirmIgnore = () => {
  if (!selectedOrder.value) return

  // 验证表单
  if (!ignoreForm.value.reason) {
    ElMessage.warning('请输入忽略原因')
    return
  }

  // 触发忽略事件
  emit('ignore-order', {
    orderId: selectedOrder.value.id,
    ...ignoreForm.value
  })

  // 关闭对话框
  ignoreDialogVisible.value = false
  selectedOrder.value = null
  ignoreForm.value = {
    reason: ''
  }

  ElMessage.success('异常订单忽略成功')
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
const emit = defineEmits(['filter-change', 'refresh', 'process-order', 'ignore-order'])

// 默认导出
defineExpose({
  filteredOrders,
  paginatedOrders,
  currentPage,
  pageSize,
  handleRefresh
})
</script>

<style lang="scss" scoped>
.abnormal-order-monitor {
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

.monitor-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1.5rem;
  flex-shrink: 0;
}

.monitor-title {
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

.monitor-controls {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.severity-select,
.status-select {
  min-width: 120px;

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
}

.refresh-button {
  :deep(.el-button) {
    background: rgba(102, 126, 234, 0.2);
    border: 1px solid rgba(102, 126, 234, 0.5);
    color: #667eea;
    padding: 7px 12px;
    font-size: 0.9rem;

    &:hover {
      background: rgba(102, 126, 234, 0.3);
      border-color: #667eea;
    }

    .el-icon {
      margin-right: 4px;
    }
  }
}

.monitor-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.stats-bar {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1rem;
  margin-bottom: 1.5rem;
  padding: 1rem;
  background: rgba(10, 14, 39, 0.3);
  border-radius: 8px;
  border: 1px solid rgba(102, 126, 234, 0.2);

  @media (max-width: 1200px) {
    grid-template-columns: repeat(2, 1fr);
  }

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
    gap: 0.8rem;
  }
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 0.8rem 1rem;
  background: rgba(10, 14, 39, 0.5);
  border-radius: 8px;
  border: 1px solid rgba(102, 126, 234, 0.3);
  transition: all 0.3s ease;

  &:hover {
    background: rgba(102, 126, 234, 0.15);
    border-color: rgba(102, 126, 234, 0.6);
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
  }

  @media (max-width: 768px) {
    padding: 0.6rem 0.8rem;
  }
}

.stat-label {
  font-size: 0.85rem;
  color: #a0aec0;
  margin-bottom: 0.3rem;
  text-align: center;

  @media (max-width: 768px) {
    font-size: 0.8rem;
  }
}

.stat-value {
  display: flex;
  align-items: baseline;
  gap: 0.3rem;
}

.value-number {
  font-size: 1.6rem;
  font-weight: 700;
  color: #667eea;
  font-family: 'DIN', 'Arial Black', sans-serif;
  line-height: 1;

  .stat-item:nth-child(2) & {
    color: #f56565;
  }

  .stat-item:nth-child(3) & {
    color: #fbbf24;
  }

  .stat-item:nth-child(4) & {
    color: #48bb78;
  }

  @media (max-width: 1200px) {
    font-size: 1.4rem;
  }

  @media (max-width: 768px) {
    font-size: 1.2rem;
  }
}

.value-trend {
  display: flex;
  align-items: center;
  gap: 0.1rem;
  font-size: 0.8rem;
  color: #a0aec0;

  .el-icon {
    font-size: 0.7rem;
  }

  &.up {
    color: #48bb78;
  }

  &.down {
    color: #f56565;
  }

  @media (max-width: 1200px) {
    font-size: 0.75rem;
  }
}

.orders-table {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

:deep(.el-table) {
  background: transparent;
  color: #e2e8f0;

  .el-table__header-wrapper {
    background: rgba(10, 14, 39, 0.5);
    border-bottom: 1px solid rgba(102, 126, 234, 0.3);

    th {
      background: transparent;
      color: #a0aec0;
      font-weight: 600;
      font-size: 0.85rem;
      border-bottom: 1px solid rgba(102, 126, 234, 0.3);
      padding: 12px 0;
    }
  }

  .el-table__body-wrapper {
    overflow: auto;
    background: rgba(10, 14, 39, 0.3);

    // 自定义滚动条
    &::-webkit-scrollbar {
      width: 6px;
      height: 6px;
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

  .el-table__row {
    background: transparent;
    border-bottom: 1px solid rgba(102, 126, 234, 0.2);
    transition: all 0.3s ease;

    &:hover {
      background: rgba(102, 126, 234, 0.15);
    }

    &.row-pending {
      background: rgba(251, 191, 36, 0.15);
    }

    &.row-processing {
      background: rgba(102, 126, 234, 0.15);
    }

    &.row-resolved {
      background: rgba(72, 187, 120, 0.15);
    }

    &.row-ignored {
      background: rgba(245, 101, 101, 0.15);
    }

    td {
      background: transparent;
      color: #e2e8f0;
      font-size: 0.85rem;
      border-bottom: none;
      padding: 10px 0;
    }
  }

  .el-table__fixed-right {
    background: rgba(10, 14, 39, 0.3);
    border-left: 1px solid rgba(102, 126, 234, 0.3);

    .el-table__fixed-body-wrapper {
      background: rgba(10, 14, 39, 0.3);
    }
  }

  .cell {
    padding: 0 12px;
    white-space: nowrap;
  }
}

.severity-indicator {
  display: flex;
  align-items: center;
  gap: 4px;
}

.severity-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;

  &.high {
    background: #f56565;
    box-shadow: 0 0 8px rgba(245, 101, 101, 0.6);
  }

  &.medium {
    background: #fbbf24;
    box-shadow: 0 0 8px rgba(251, 191, 36, 0.6);
  }

  &.low {
    background: #48bb78;
    box-shadow: 0 0 8px rgba(72, 187, 120, 0.6);
  }
}

.severity-text {
  font-size: 0.8rem;
  color: #a0aec0;
  font-weight: 500;
}

.pagination-container {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 1rem 0;
  flex-shrink: 0;

  :deep(.el-pagination) {
    color: #a0aec0;

    .btn-prev,
    .btn-next {
      background: rgba(10, 14, 39, 0.8);
      border: 1px solid rgba(102, 126, 234, 0.5);
      color: #a0aec0;

      &:hover {
        background: rgba(102, 126, 234, 0.2);
        border-color: #667eea;
        color: #667eea;
      }
    }

    .el-pager li {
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

    .el-select .el-input__inner {
      background: rgba(10, 14, 39, 0.8);
      border: 1px solid rgba(102, 126, 234, 0.5);
      color: #a0aec0;
    }

    .el-select-dropdown {
      background: rgba(10, 14, 39, 0.95);
      border: 1px solid rgba(102, 126, 234, 0.5);
      backdrop-filter: blur(10px);
    }

    .el-select-dropdown__item {
      color: #a0aec0;

      &:hover {
        background: rgba(102, 126, 234, 0.1);
      }

      &.selected {
        background: rgba(102, 126, 234, 0.2);
        color: #667eea;
      }
    }

    .el-input__inner {
      background: rgba(10, 14, 39, 0.8);
      border: 1px solid rgba(102, 126, 234, 0.5);
      color: #a0aec0;
    }
  }
}

// 对话框样式
:deep(.el-dialog) {
  background: rgba(10, 14, 39, 0.95);
  border: 1px solid rgba(102, 126, 234, 0.5);
  backdrop-filter: blur(10px);

  .el-dialog__header {
    border-bottom: 1px solid rgba(102, 126, 234, 0.3);

    .el-dialog__title {
      color: #e2e8f0;
      font-size: 1.1rem;
    }

    .el-dialog__headerbtn .el-dialog__close {
      color: #a0aec0;

      &:hover {
        color: #e2e8f0;
      }
    }
  }

  .el-dialog__body {
    color: #e2e8f0;
    padding: 1.5rem;
  }

  .el-dialog__footer {
    border-top: 1px solid rgba(102, 126, 234, 0.3);
    padding: 1rem 1.5rem;

    .el-button {
      &--default {
        background: rgba(10, 14, 39, 0.8);
        border: 1px solid rgba(102, 126, 234, 0.5);
        color: #a0aec0;

        &:hover {
          background: rgba(102, 126, 234, 0.2);
          border-color: #667eea;
          color: #667eea;
        }
      }

      &--primary {
        background: #667eea;
        border-color: #667eea;

        &:hover {
          background: #764ba2;
          border-color: #764ba2;
        }
      }

      &--danger {
        background: #f56565;
        border-color: #f56565;

        &:hover {
          background: #e53e3e;
          border-color: #e53e3e;
        }

        &.is-plain {
          background: transparent;
          color: #f56565;

          &:hover {
            background: #f56565;
            color: #ffffff;
          }
        }
      }
    }
  }
}

.process-dialog-content {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.order-detail,
.process-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.order-detail h4,
.process-form h4 {
  font-size: 1rem;
  font-weight: 600;
  color: #e2e8f0;
  margin: 0;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid rgba(102, 126, 234, 0.3);
}

:deep(.el-descriptions) {
  background: rgba(10, 14, 39, 0.3);
  border-radius: 8px;

  .el-descriptions__header {
    padding: 1rem 1.25rem;
    border-bottom: 1px solid rgba(102, 126, 234, 0.3);

    .el-descriptions__title {
      color: #a0aec0;
      font-size: 0.9rem;
    }
  }

  .el-descriptions__body {
    padding: 1rem 1.25rem;

    .el-descriptions__table {
      width: 100%;

      .el-descriptions__table-row {
        border-bottom: 1px solid rgba(102, 126, 234, 0.2);

        &:last-child {
          border-bottom: none;
        }

        .el-descriptions__table-label {
          padding: 0.5rem 0;
          color: #a0aec0;
          font-size: 0.85rem;
          font-weight: 500;
          text-align: right;
          white-space: nowrap;
          border-right: 1px solid rgba(102, 126, 234, 0.3);

          &.is-bordered-label {
            background: rgba(10, 14, 39, 0.3);
          }
        }

        .el-descriptions__table-content {
          padding: 0.5rem 1rem;
          color: #e2e8f0;
          font-size: 0.85rem;

          &.is-bordered-content {
            background: rgba(10, 14, 39, 0.2);
          }
        }
      }
    }
  }
}

:deep(.el-form) {
  .el-form-item {
    margin-bottom: 1rem;

    .el-form-item__label {
      color: #a0aec0;
      font-size: 0.85rem;
    }

    .el-form-item__content {
      .el-radio-group {
        .el-radio {
          margin-right: 1rem;

          .el-radio__label {
            color: #e2e8f0;
            font-size: 0.85rem;
          }

          .el-radio__input.is-checked .el-radio__inner {
            background-color: #667eea;
            border-color: #667eea;
          }

          .el-radio__input.is-checked + .el-radio__label {
            color: #667eea;
          }
        }
      }

      .el-input {
        .el-input__wrapper {
          background: rgba(10, 14, 39, 0.8);
          border: 1px solid rgba(102, 126, 234, 0.5);

          &:focus-within {
            box-shadow: 0 0 10px rgba(102, 126, 234, 0.3);
            border-color: #667eea;
          }
        }

        .el-input__inner {
          color: #e2e8f0;
          font-size: 0.85rem;
        }
      }
    }
  }
}

.ignore-dialog-content {
  display: flex;
  flex-direction: column;
  gap: 1rem;

  p {
    margin: 0;
    color: #e2e8f0;
    font-size: 0.9rem;
  }

  .order-info {
    padding: 0.5rem 1rem;
    background: rgba(10, 14, 39, 0.3);
    border-radius: 4px;
    font-size: 0.85rem;
    color: #a0aec0;
  }
}

// 响应式调整
@media (max-width: 1400px) {
  .abnormal-order-monitor {
    padding: 1.2rem;
  }

  .monitor-title {
    font-size: 1.2rem;
  }

  .monitor-controls {
    gap: 0.8rem;
  }

  .severity-select,
  .status-select {
    min-width: 110px;
  }

  .stats-bar {
    gap: 0.8rem;
    padding: 0.8rem;
  }

  .stat-item {
    padding: 0.7rem 0.9rem;
  }

  .value-number {
    font-size: 1.4rem;
  }

  .orders-table {
    :deep(.el-table) {
      .el-table__header-wrapper th {
        font-size: 0.8rem;
        padding: 10px 0;
      }

      .el-table__body-wrapper td {
        font-size: 0.8rem;
        padding: 8px 0;
      }

      .cell {
        padding: 0 10px;
      }
    }
  }
}

@media (max-width: 1200px) {
  .monitor-controls {
    flex-wrap: wrap;
  }

  .stats-bar {
    grid-template-columns: repeat(2, 1fr);
  }

  .orders-table {
    :deep(.el-table) {
      .el-table__body-wrapper {
        max-height: 300px;
      }
    }
  }
}

@media (max-width: 768px) {
  .abnormal-order-monitor {
    padding: 1rem;
  }

  .monitor-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
  }

  .monitor-title {
    font-size: 1.1rem;
  }

  .monitor-controls {
    width: 100%;
    justify-content: flex-start;
  }

  .severity-select,
  .status-select {
    min-width: 100px;
  }

  .stats-bar {
    grid-template-columns: 1fr;
    gap: 0.8rem;
  }

  .stat-item {
    padding: 0.6rem 0.8rem;
  }

  .value-number {
    font-size: 1.2rem;
  }

  .value-trend {
    font-size: 0.75rem;
  }

  .orders-table {
    :deep(.el-table) {
      .el-table__header-wrapper th {
        font-size: 0.75rem;
        padding: 8px 0;
      }

      .el-table__body-wrapper td {
        font-size: 0.75rem;
        padding: 6px 0;
      }

      .cell {
        padding: 0 8px;
      }
    }
  }

  .pagination-container {
    padding: 0.8rem 0;

    :deep(.el-pagination) {
      font-size: 0.8rem;

      .btn-prev,
      .btn-next,
      .el-pager li {
        padding: 5px 10px;
        min-width: 32px;
        height: 28px;
        line-height: 18px;
      }
    }
  }

  :deep(.el-dialog) {
    width: 90% !important;

    .el-dialog__body {
      padding: 1rem;
    }

    .el-dialog__footer {
      padding: 0.8rem 1rem;
    }
  }
}
</style>
