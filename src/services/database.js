// src/services/database.js

class DatabaseService {
  constructor() {
    // 不需要在渲染进程中保存数据库连接
  }

  /**
   * 连接数据库
   * 在Electron架构中，实际连接由主进程管理
   * @returns {Promise<void>} - 连接成功的Promise
   */
  async connect() {
    // 由于数据库连接在主进程中管理，这里不需要实际连接
    // 仅作为兼容接口保留
    return Promise.resolve();
  }

  /**
   * 关闭数据库连接
   * 在Electron架构中，实际连接由主进程管理
   * @returns {Promise<void>} - 关闭成功的Promise
   */
  async close() {
    // 由于数据库连接在主进程中管理，这里不需要实际关闭
    // 仅作为兼容接口保留
    return Promise.resolve();
  }

  /**
   * 执行SQL查询
   * @param {string} query - SQL查询语句
   * @param {Array} params - 参数数组
   * @returns {Promise<Object>} - 查询结果
   */
  async execute(query, params = []) {
    try {
      if (!window.electronAPI || !window.electronAPI.db) {
        throw new Error('Electron API 未加载');
      }
      return await window.electronAPI.db.execute(query, params);
    } catch (error) {
      console.error('执行SQL失败:', error);
      throw error;
    }
  }

  /**
   * 查询多条记录
   * @param {string} query - SQL查询语句
   * @param {Array} params - 参数数组
   * @returns {Promise<Array>} - 查询结果数组
   */
  async query(query, params = []) {
    try {
      if (!window.electronAPI || !window.electronAPI.db) {
        throw new Error('Electron API 未加载');
      }
      return await window.electronAPI.db.query(query, params);
    } catch (error) {
      console.error('查询SQL失败:', error);
      throw error;
    }
  }

  /**
   * 查询单条记录
   * @param {string} query - SQL查询语句
   * @param {Array} params - 参数数组
   * @returns {Promise<Object|null>} - 查询结果对象或null
   */
  async get(query, params = []) {
    try {
      if (!window.electronAPI || !window.electronAPI.db) {
        throw new Error('Electron API 未加载');
      }
      const results = await window.electronAPI.db.query(query, params);
      return results.length > 0 ? results[0] : null;
    } catch (error) {
      console.error('查询单条SQL失败:', error);
      throw error;
    }
  }

  /**
   * 执行事务操作
   * @param {Array} operations - 操作数组，每个操作包含query和params
   * @returns {Promise<Array>} - 操作结果数组
   */
  async executeTransaction(operations) {
    try {
      if (!window.electronAPI || !window.electronAPI.db) {
        throw new Error('Electron API 未加载');
      }
      // 转换操作格式以匹配主进程API
      const queries = operations.map(op => ({
        sql: op.query,
        params: op.params,
        type: 'run'
      }));
      return await window.electronAPI.db.transaction(queries);
    } catch (error) {
      console.error('事务执行失败:', error);
      throw error;
    }
  }
}

// 导出单例
export const databaseService = new DatabaseService();