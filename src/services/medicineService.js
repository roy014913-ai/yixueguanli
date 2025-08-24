// src/services/medicineService.js
import { ipcRenderer } from 'electron';

/**
 * 中药材数据验证函数
 * @param {Object} herbData - 中药材数据
 * @returns {Object} 验证结果
 */
function validateHerbData(herbData) {
  const errors = {};

  // 验证中药名称
  if (!herbData.name || typeof herbData.name !== 'string' || herbData.name.trim() === '') {
    errors.name = '中药名称不能为空';
  }

  // 验证性味归经
  if (herbData.properties && typeof herbData.properties !== 'string') {
    errors.properties = '性味归经必须是字符串';
  }

  // 验证功效
  if (herbData.effects && typeof herbData.effects !== 'string') {
    errors.effects = '功效必须是字符串';
  }

  // 验证主治
  if (herbData.indications && typeof herbData.indications !== 'string') {
    errors.indications = '主治必须是字符串';
  }

  // 验证用法用量
  if (herbData.dosage && typeof herbData.dosage !== 'string') {
    errors.dosage = '用法用量必须是字符串';
  }

  // 验证禁忌
  if (herbData.contraindications && typeof herbData.contraindications !== 'string') {
    errors.contraindications = '禁忌必须是字符串';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * 统一IPC通信接口
 * @param {string} action - 操作类型
 * @param {Object} data - 数据
 * @returns {Promise<any>} 结果
 */
async function ipcRequest(action, data = {}) {
  try {
    const result = await ipcRenderer.invoke(`medicine:${action}`, data);
    return {
      success: true,
      data: result
    };
  } catch (error) {
    console.error(`执行${action}操作失败:`, error);
    return {
      success: false,
      error: error.message || '操作失败'
    };
  }
}

export const medicineService = {
  /**
   * 添加自定义中药材
   * @param {Object} herbData - 中药材数据
   * @returns {Promise<Object>} 结果
   */
  async addCustomHerb(herbData) {
    // 数据验证
    const validation = validateHerbData(herbData);
    if (!validation.valid) {
      return {
        success: false,
        error: '数据验证失败',
        details: validation.errors
      };
    }

    // 检查是否已存在同名中药
    const existingCheck = await this.getHerbsByName(herbData.name);
    if (existingCheck.success && existingCheck.data.length > 0) {
      return {
        success: false,
        error: '已存在同名中药材'
      };
    }

    // 调用IPC接口
    return ipcRequest('add', {
      ...herbData,
      is_custom: 1
    });
  },

  /**
   * 获取所有中药材
   * @param {Object} options - 可选参数
   * @param {number} options.page - 页码
   * @param {number} options.pageSize - 每页数量
   * @returns {Promise<Object>} 结果
   */
  async getHerbs(options = {}) {
    return ipcRequest('getAll', options);
  },

  /**
   * 根据ID获取中药材
   * @param {number} id - 中药材ID
   * @returns {Promise<Object>} 结果
   */
  async getHerbById(id) {
    if (!id || typeof id !== 'number') {
      return {
        success: false,
        error: '无效的中药材ID'
      };
    }

    return ipcRequest('getById', { id });
  },

  /**
   * 根据名称获取中药材
   * @param {string} name - 中药材名称
   * @returns {Promise<Object>} 结果
   */
  async getHerbsByName(name) {
    if (!name || typeof name !== 'string') {
      return {
        success: false,
        error: '中药材名称不能为空'
      };
    }

    return ipcRequest('getByName', { name });
  },

  /**
   * 更新中药材
   * @param {number} id - 中药材ID
   * @param {Object} herbData - 中药材数据
   * @returns {Promise<Object>} 结果
   */
  async updateHerb(id, herbData) {
    if (!id || typeof id !== 'number') {
      return {
        success: false,
        error: '无效的中药材ID'
      };
    }

    // 数据验证
    const validation = validateHerbData(herbData);
    if (!validation.valid) {
      return {
        success: false,
        error: '数据验证失败',
        details: validation.errors
      };
    }

    return ipcRequest('update', {
      id,
      ...herbData
    });
  },

  /**
   * 删除中药材
   * @param {number} id - 中药材ID
   * @returns {Promise<Object>} 结果
   */
  async deleteHerb(id) {
    if (!id || typeof id !== 'number') {
      return {
        success: false,
        error: '无效的中药材ID'
      };
    }

    // 检查是否被处方使用
    const usageCheck = await ipcRequest('checkUsage', { id });
    if (usageCheck.success && usageCheck.data.isUsed) {
      return {
        success: false,
        error: '该中药材已被处方使用，无法删除',
        usedIn: usageCheck.data.prescriptions
      };
    }

    return ipcRequest('delete', { id });
  },

  /**
   * 高级搜索中药材
   * @param {string} keyword - 搜索关键词
   * @param {Object} options - 搜索选项
   * @param {string[]} options.fields - 搜索字段
   * @param {number} options.page - 页码
   * @param {number} options.pageSize - 每页数量
   * @returns {Promise<Object>} 结果
   */
  async searchHerbs(keyword, options = {}) {
    if (!keyword || typeof keyword !== 'string') {
      return {
        success: false,
        error: '搜索关键词不能为空'
      };
    }

    return ipcRequest('search', {
      keyword,
      fields: options.fields || ['name', 'properties', 'effects', 'indications'],
      page: options.page || 1,
      pageSize: options.pageSize || 20
    });
  }
};