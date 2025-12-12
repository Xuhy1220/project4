// 大屏适配工具类

/**
 * 获取屏幕分辨率
 */
export function getScreenResolution() {
  return {
    width: window.innerWidth || document.documentElement.clientWidth || document.body.clientWidth,
    height: window.innerHeight || document.documentElement.clientHeight || document.body.clientHeight
  }
}

/**
 * 获取屏幕密度
 */
export function getScreenDensity() {
  return window.devicePixelRatio || 1
}

/**
 * 判断是否为大屏设备
 * @param {number} minWidth - 最小宽度阈值
 * @param {number} minHeight - 最小高度阈值
 */
export function isLargeScreen(minWidth = 1920, minHeight = 1080) {
  const { width, height } = getScreenResolution()
  return width >= minWidth && height >= minHeight
}

/**
 * 获取适配后的尺寸
 * @param {number} size - 原始尺寸（基于 1920x1080）
 * @param {string} type - 类型：'width' 或 'height'
 */
export function getAdaptedSize(size, type = 'width') {
  const baseWidth = 1920
  const baseHeight = 1080
  const { width, height } = getScreenResolution()

  if (type === 'width') {
    return (size * width) / baseWidth
  } else {
    return (size * height) / baseHeight
  }
}

/**
 * 获取缩放比例
 */
export function getScaleRatio() {
  const baseWidth = 1920
  const baseHeight = 1080
  const { width, height } = getScreenResolution()

  const scaleX = width / baseWidth
  const scaleY = height / baseHeight

  return Math.min(scaleX, scaleY)
}

/**
 * 格式化文件大小
 * @param {number} bytes - 字节数
 * @param {number} decimals - 小数位数
 */
export function formatFileSize(bytes, decimals = 2) {
  if (bytes === 0) return '0 Bytes'

  const k = 1024
  const dm = decimals < 0 ? 0 : decimals
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB']

  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm))) + ' ' + sizes[i]
}

/**
 * 获取浏览器信息
 */
export function getBrowserInfo() {
  const userAgent = navigator.userAgent
  const browserInfo = {
    name: 'Unknown',
    version: 'Unknown',
    isMobile: /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent)
  }

  // 检测浏览器
  if (userAgent.indexOf('Chrome') > -1) {
    browserInfo.name = 'Chrome'
    browserInfo.version = userAgent.match(/Chrome\/([0-9.]+)/)[1]
  } else if (userAgent.indexOf('Firefox') > -1) {
    browserInfo.name = 'Firefox'
    browserInfo.version = userAgent.match(/Firefox\/([0-9.]+)/)[1]
  } else if (userAgent.indexOf('Safari') > -1 && userAgent.indexOf('Chrome') === -1) {
    browserInfo.name = 'Safari'
    browserInfo.version = userAgent.match(/Version\/([0-9.]+)/)[1]
  } else if (userAgent.indexOf('Edge') > -1) {
    browserInfo.name = 'Edge'
    browserInfo.version = userAgent.match(/Edge\/([0-9.]+)/)[1]
  } else if (userAgent.indexOf('MSIE') > -1 || userAgent.indexOf('Trident/') > -1) {
    browserInfo.name = 'Internet Explorer'
    browserInfo.version = userAgent.match(/(?:MSIE |rv:)([0-9.]+)/)[1]
  }

  return browserInfo
}

/**
 * 获取操作系统信息
 */
export function getOSInfo() {
  const userAgent = navigator.userAgent
  const platform = navigator.platform

  let os = 'Unknown OS'

  if (platform.indexOf('Win') !== -1) {
    if (userAgent.indexOf('Windows NT 10.0') !== -1) {
      os = 'Windows 10/11'
    } else if (userAgent.indexOf('Windows NT 6.3') !== -1) {
      os = 'Windows 8.1'
    } else if (userAgent.indexOf('Windows NT 6.2') !== -1) {
      os = 'Windows 8'
    } else if (userAgent.indexOf('Windows NT 6.1') !== -1) {
      os = 'Windows 7'
    } else if (userAgent.indexOf('Windows NT 6.0') !== -1) {
      os = 'Windows Vista'
    } else if (userAgent.indexOf('Windows NT 5.1') !== -1) {
      os = 'Windows XP'
    } else {
      os = 'Windows'
    }
  } else if (platform.indexOf('Mac') !== -1) {
    os = 'macOS'
  } else if (platform.indexOf('Linux') !== -1) {
    os = 'Linux'
  } else if (platform.indexOf('Android') !== -1) {
    os = 'Android'
  } else if (platform.indexOf('iOS') !== -1) {
    os = 'iOS'
  }

  return os
}

/**
 * 获取设备信息
 */
export function getDeviceInfo() {
  return {
    resolution: getScreenResolution(),
    density: getScreenDensity(),
    browser: getBrowserInfo(),
    os: getOSInfo(),
    isLargeScreen: isLargeScreen()
  }
}

/**
 * 获取网络类型
 */
export function getNetworkType() {
  if (!navigator.connection) {
    return 'Unknown'
  }

  const connection = navigator.connection
  const networkTypes = {
    'bluetooth': 'Bluetooth',
    'cellular': 'Cellular',
    'ethernet': 'Ethernet',
    'none': 'None',
    'wifi': 'WiFi',
    'wimax': 'WiMAX',
    'other': 'Other',
    'unknown': 'Unknown'
  }

  return networkTypes[connection.effectiveType] || networkTypes[connection.type] || 'Unknown'
}

/**
 * 防抖函数
 * @param {Function} func - 要执行的函数
 * @param {number} wait - 等待时间
 */
export function debounce(func, wait) {
  let timeout
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout)
      func(...args)
    }
    clearTimeout(timeout)
    timeout = setTimeout(later, wait)
  }
}

/**
 * 节流函数
 * @param {Function} func - 要执行的函数
 * @param {number} limit - 限制时间
 */
export function throttle(func, limit) {
  let inThrottle
  return function() {
    const args = arguments
    const context = this
    if (!inThrottle) {
      func.apply(context, args)
      inThrottle = true
      setTimeout(() => inThrottle = false, limit)
    }
  }
}

/**
 * 全屏显示元素
 * @param {HTMLElement} element - 要全屏显示的元素
 */
export function requestFullscreen(element) {
  if (element.requestFullscreen) {
    element.requestFullscreen()
  } else if (element.webkitRequestFullscreen) {
    element.webkitRequestFullscreen()
  } else if (element.mozRequestFullScreen) {
    element.mozRequestFullScreen()
  } else if (element.msRequestFullscreen) {
    element.msRequestFullscreen()
  }
}

/**
 * 退出全屏
 */
export function exitFullscreen() {
  if (document.exitFullscreen) {
    document.exitFullscreen()
  } else if (document.webkitExitFullscreen) {
    document.webkitExitFullscreen()
  } else if (document.mozCancelFullScreen) {
    document.mozCancelFullScreen()
  } else if (document.msExitFullscreen) {
    document.msExitFullscreen()
  }
}

/**
 * 检测是否全屏
 */
export function isFullscreen() {
  return !!(
    document.fullscreenElement ||
    document.webkitFullscreenElement ||
    document.mozFullScreenElement ||
    document.msFullscreenElement
  )
}

/**
 * 监听全屏变化
 * @param {Function} callback - 回调函数
 */
export function onFullscreenChange(callback) {
  document.addEventListener('fullscreenchange', callback)
  document.addEventListener('webkitfullscreenchange', callback)
  document.addEventListener('mozfullscreenchange', callback)
  document.addEventListener('MSFullscreenChange', callback)
}

/**
 * 移除全屏变化监听
 * @param {Function} callback - 回调函数
 */
export function offFullscreenChange(callback) {
  document.removeEventListener('fullscreenchange', callback)
  document.removeEventListener('webkitfullscreenchange', callback)
  document.removeEventListener('mozfullscreenchange', callback)
  document.removeEventListener('MSFullscreenChange', callback)
}

/**
 * 监听屏幕尺寸变化
 * @param {Function} callback - 回调函数
 * @param {number} delay - 防抖延迟
 */
export function onScreenResize(callback, delay = 200) {
  const debouncedCallback = debounce(callback, delay)
  window.addEventListener('resize', debouncedCallback)
  return debouncedCallback
}

/**
 * 移除屏幕尺寸变化监听
 * @param {Function} callback - 回调函数
 */
export function offScreenResize(callback) {
  window.removeEventListener('resize', callback)
}
