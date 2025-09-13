// 数字格式化工具函数
export const formatNumber = (num: number | string): string => {
    const numberValue = typeof num === 'string' ? parseInt(num) || 0 : num
    return numberValue.toLocaleString('zh-CN')
}

export const formatLargeNumber = (num: number | string): string => {
    const numberValue = typeof num === 'string' ? parseInt(num) || 0 : num

    if (numberValue > 1e9) return `${(numberValue / 1e9).toFixed(1)}亿`
    if (numberValue > 1e6) return `${(numberValue / 1e6).toFixed(1)}百万`
    if (numberValue > 1e4) return `${(numberValue / 1e4).toFixed(1)}万`
    if (numberValue > 1e3) return `${(numberValue / 1e3).toFixed(1)}千`

    return numberValue.toLocaleString('zh-CN')
}

// 数据验证函数
export const validateNumber = (value: unknown): number => {
    if (typeof value === 'number') return value
    if (typeof value === 'string') {
        const num = parseInt(value)
        return isNaN(num) ? 0 : num
    }
    return 0
}