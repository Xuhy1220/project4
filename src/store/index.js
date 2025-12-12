import { createStore } from 'vuex'
import createPersistedState from 'vuex-persistedstate'

export default createStore({
  state: {
    // 当前选中的门店
    currentStore: null,
    // 当前选中的时间范围
    currentTimeRange: 'today',
    // 自动刷新间隔（秒）
    refreshInterval: 30,
    // 是否启用自动刷新
    autoRefresh: true
  },
  mutations: {
    // 设置当前门店
    setCurrentStore(state, store) {
      state.currentStore = store
    },
    // 设置当前时间范围
    setCurrentTimeRange(state, timeRange) {
      state.currentTimeRange = timeRange
    },
    // 设置自动刷新间隔
    setRefreshInterval(state, interval) {
      state.refreshInterval = interval
    },
    // 设置是否启用自动刷新
    setAutoRefresh(state, enabled) {
      state.autoRefresh = enabled
    }
  },
  actions: {
    // 更新门店
    updateStore({ commit }, store) {
      commit('setCurrentStore', store)
    },
    // 更新时间范围
    updateTimeRange({ commit }, timeRange) {
      commit('setCurrentTimeRange', timeRange)
    },
    // 更新自动刷新设置
    updateAutoRefreshSettings({ commit }, { enabled, interval }) {
      if (enabled !== undefined) {
        commit('setAutoRefresh', enabled)
      }
      if (interval !== undefined) {
        commit('setRefreshInterval', interval)
      }
    }
  },
  modules: {},
  plugins: [
    createPersistedState({
      paths: ['currentStore', 'currentTimeRange', 'refreshInterval', 'autoRefresh']
    })
  ]
})
