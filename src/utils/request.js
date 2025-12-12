// HTTP 请求工具类
import axios from 'axios'
import { ElMessage, ElMessageBox } from 'element-plus'
import store from '@/store'

// 创建 axios 实例
const service = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 15000, // 请求超时时间
  headers: {
    'Content-Type': 'application/json;charset=utf-8'
  }
})

// 请求拦截器
service.interceptors.request.use(
  config => {
    // 添加请求头信息
    const token = store.state.token || localStorage.getItem('token')
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`
    }

    // 添加时间戳，避免缓存
    if (config.method === 'get') {
      config.params = {
        ...config.params,
        _t: Date.now()
      }
    }

    return config
  },
  error => {
    console.error('请求错误:', error)
    return Promise.reject(error)
  }
)

// 响应拦截器
service.interceptors.response.use(
  response => {
    const { data, config } = response

    // 如果是二进制数据，直接返回
    if (config.responseType === 'blob' || config.responseType === 'arraybuffer') {
      return data
    }

    // 统一处理响应数据格式
    if (data && typeof data === 'object') {
      // 如果返回的是标准格式 { code, message, data }
      if (typeof data.code !== 'undefined') {
        if (data.code === 200 || data.code === 0) {
          return data.data
        } else {
          // 错误处理
          handleError(data.message || '请求失败', data.code)
          return Promise.reject(new Error(data.message || '请求失败'))
        }
      } else {
        // 如果不是标准格式，直接返回 data
        return data
      }
    }

    return data
  },
  error => {
    console.error('响应错误:', error)

    if (error.response) {
      // HTTP 状态码错误
      const { status, data } = error.response

      let message = ''
      switch (status) {
        case 400:
          message = data?.message || '请求参数错误'
          break
        case 401:
          message = data?.message || '登录已过期，请重新登录'
          handleLogout()
          break
        case 403:
          message = data?.message || '您没有权限执行此操作'
          break
        case 404:
          message = data?.message || '请求的资源不存在'
          break
        case 405:
          message = data?.message || '请求方法不允许'
          break
        case 408:
          message = data?.message || '请求超时'
          break
        case 429:
          message = data?.message || '请求过于频繁，请稍后再试'
          break
        case 500:
          message = data?.message || '服务器内部错误'
          break
        case 501:
          message = data?.message || '服务器不支持当前请求'
          break
        case 502:
          message = data?.message || '网关错误'
          break
        case 503:
          message = data?.message || '服务器暂时不可用'
          break
        case 504:
          message = data?.message || '网关超时'
          break
        default:
          message = data?.message || `请求失败 (${status})`
      }

      handleError(message, status)
    } else if (error.request) {
      // 网络错误
      handleError('网络连接失败，请检查网络设置后重试')
    } else {
      // 请求配置错误
      handleError(error.message || '请求配置错误')
    }

    return Promise.reject(error)
  }
)

/**
 * 错误处理
 * @param {string} message - 错误信息
 * @param {number} code - 错误代码
 */
function handleError(message, code = null) {
  console.error(`[Request Error] ${code ? `Code: ${code}, ` : ''}Message: ${message}`)

  // 根据错误类型显示不同的提示
  if (code === 401) {
    // 登录过期，不显示普通消息，由 handleLogout 处理
  } else if (code === 403) {
    ElMessage.warning(message)
  } else if (code === 429) {
    ElMessage.warning(message)
  } else {
    ElMessage.error(message)
  }
}

/**
 * 处理登出
 */
function handleLogout() {
  // 清除本地存储
  localStorage.removeItem('token')
  localStorage.removeItem('userInfo')

  // 清除 Vuex 状态
  store.commit('setToken', null)
  store.commit('setUserInfo', null)

  // 显示登录过期提示
  ElMessageBox.alert('登录已过期，请重新登录', '提示', {
    confirmButtonText: '重新登录',
    type: 'warning'
  }).then(() => {
    // 跳转到登录页
    window.location.href = '/login'
  }).catch(() => {
    // 用户取消，也跳转到登录页
    window.location.href = '/login'
  })
}

/**
 * GET 请求
 * @param {string} url - 请求地址
 * @param {object} params - 请求参数
 * @param {object} config - 配置项
 */
export function get(url, params = {}, config = {}) {
  return service({
    url,
    method: 'get',
    params,
    ...config
  })
}

/**
 * POST 请求
 * @param {string} url - 请求地址
 * @param {object} data - 请求数据
 * @param {object} config - 配置项
 */
export function post(url, data = {}, config = {}) {
  return service({
    url,
    method: 'post',
    data,
    ...config
  })
}

/**
 * PUT 请求
 * @param {string} url - 请求地址
 * @param {object} data - 请求数据
 * @param {object} config - 配置项
 */
export function put(url, data = {}, config = {}) {
  return service({
    url,
    method: 'put',
    data,
    ...config
  })
}

/**
 * DELETE 请求
 * @param {string} url - 请求地址
 * @param {object} params - 请求参数
 * @param {object} config - 配置项
 */
export function del(url, params = {}, config = {}) {
  return service({
    url,
    method: 'delete',
    params,
    ...config
  })
}

/**
 * PATCH 请求
 * @param {string} url - 请求地址
 * @param {object} data - 请求数据
 * @param {object} config - 配置项
 */
export function patch(url, data = {}, config = {}) {
  return service({
    url,
    method: 'patch',
    data,
    ...config
  })
}

/**
 * 上传文件
 * @param {string} url - 请求地址
 * @param {FormData} formData - 表单数据
 * @param {object} onUploadProgress - 上传进度回调
 * @param {object} config - 配置项
 */
export function uploadFile(url, formData, onUploadProgress = null, config = {}) {
  return service({
    url,
    method: 'post',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data',
      ...config.headers
    },
    onUploadProgress: onUploadProgress,
    ...config
  })
}

/**
 * 下载文件
 * @param {string} url - 请求地址
 * @param {object} params - 请求参数
 * @param {string} filename - 文件名
 * @param {object} config - 配置项
 */
export function downloadFile(url, params = {}, filename = null, config = {}) {
  return service({
    url,
    method: 'get',
    params,
    responseType: 'blob',
    ...config
  }).then(response => {
    // 处理响应
    const blob = new Blob([response], {
      type: response.type || 'application/octet-stream'
    })

    // 获取文件名
    let downloadFilename = filename
    if (!downloadFilename) {
      // 尝试从响应头获取文件名
      const contentDisposition = response.headers?.['content-disposition'] ||
                                 response.headers?.['Content-Disposition']
      if (contentDisposition) {
        const matches = contentDisposition.match(/filename\*?=['"]?(?:UTF-8'')?([^;\r\n"']*)['"]?/i)
        if (matches && matches[1]) {
          downloadFilename = decodeURIComponent(matches[1])
        }
      }

      // 如果仍未获取到文件名，使用默认名称
      if (!downloadFilename) {
        downloadFilename = `download_${Date.now()}.${getExtensionFromMimeType(response.type)}`
      }
    }

    // 创建下载链接
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', downloadFilename)

    // 模拟点击下载
    document.body.appendChild(link)
    link.click()

    // 清理
    link.parentNode.removeChild(link)
    window.URL.revokeObjectURL(url)

    return {
      filename: downloadFilename,
      size: blob.size
    }
  })
}

/**
 * 根据 MIME 类型获取文件扩展名
 * @param {string} mimeType - MIME 类型
 */
function getExtensionFromMimeType(mimeType) {
  const mimeTypes = {
    'application/pdf': 'pdf',
    'application/msword': 'doc',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
    'application/vnd.ms-excel': 'xls',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
    'application/vnd.ms-powerpoint': 'ppt',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/gif': 'gif',
    'image/svg+xml': 'svg',
    'text/plain': 'txt',
    'text/csv': 'csv',
    'text/html': 'html',
    'application/zip': 'zip',
    'application/x-rar-compressed': 'rar',
    'application/x-7z-compressed': '7z'
  }

  return mimeTypes[mimeType] || 'bin'
}

/**
 * 设置请求头
 * @param {string} key - 键
 * @param {string} value - 值
 */
export function setHeader(key, value) {
  if (value) {
    service.defaults.headers.common[key] = value
  } else {
    delete service.defaults.headers.common[key]
  }
}

/**
 * 获取当前设置的请求头
 */
export function getHeaders() {
  return { ...service.defaults.headers.common }
}

/**
 * 清除所有请求头
 */
export function clearHeaders() {
  service.defaults.headers.common = {}
}

// 默认导出 service
export default service
