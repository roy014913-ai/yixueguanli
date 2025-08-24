// src/services/westernMedicineService.js
import { databaseService } from './database';

/**
 * 西药数据验证函数
 * @param {Object} medicineData - 西药数据
 * @returns {Object} 验证结果
 */
function validateMedicineData(medicineData) {
  const errors = {};

  // 验证通用名
  if (!medicineData.generic_name || typeof medicineData.generic_name !== 'string' || medicineData.generic_name.trim() === '') {
    errors.generic_name = '通用名不能为空';
  }

  // 验证规格
  if (!medicineData.specification || typeof medicineData.specification !== 'string') {
    errors.specification = '规格不能为空';
  }

  // 验证厂家
  if (!medicineData.manufacturer || typeof medicineData.manufacturer !== 'string') {
    errors.manufacturer = '厂家不能为空';
  }

  // 验证库存
  if (medicineData.stock !== undefined && (typeof medicineData.stock !== 'number' || medicineData.stock < 0)) {
    errors.stock = '库存必须是非负数字';
  }

  // 验证进货价
  if (medicineData.purchase_price !== undefined && (typeof medicineData.purchase_price !== 'number' || medicineData.purchase_price < 0)) {
    errors.purchase_price = '进货价必须是非负数字';
  }

  // 验证零售价
  if (medicineData.retail_price !== undefined && (typeof medicineData.retail_price !== 'number' || medicineData.retail_price < 0)) {
    errors.retail_price = '零售价必须是非负数字';
  }

  // 验证类型
  if (medicineData.type && typeof medicineData.type !== 'string') {
    errors.type = '类型必须是字符串';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * 执行SQL查询
 * @param {string} query - SQL查询语句
 * @param {Array} params - 参数数组
 * @returns {Promise<any>} 结果
 */
async function executeQuery(query, params = []) {
  try {
    const result = await databaseService.execute(query, params);
    return {
      success: true,
      data: result
    };
  } catch (error) {
    console.error(`执行查询失败:`, error);
    return {
      success: false,
      error: error.message || '操作失败'
    };
  }
}

/**
 * 查询数据
 * @param {string} query - SQL查询语句
 * @param {Array} params - 参数数组
 * @returns {Promise<any>} 结果
 */
async function fetchData(query, params = []) {
  try {
    const result = await databaseService.query(query, params);
    return {
      success: true,
      data: result
    };
  } catch (error) {
    console.error(`查询数据失败:`, error);
    return {
      success: false,
      error: error.message || '操作失败'
    };
  }
}

export const westernMedicineService = {
  /**
   * 添加西药
   * @param {Object} medicineData - 西药数据
   * @returns {Promise<Object>} 结果
   */
  async addMedicine(medicineData) {
    // 数据验证
    const validation = validateMedicineData(medicineData);
    if (!validation.valid) {
      return {
        success: false,
        error: '数据验证失败',
        details: validation.errors
      };
    }

    // 检查是否已存在相同西药
    const existingCheck = await this.getMedicinesByName(medicineData.generic_name, medicineData.specification);
    if (existingCheck.success && existingCheck.data.length > 0) {
      return {
        success: false,
        error: '已存在相同通用名和规格的西药'
      };
    }

    // 准备插入数据
    const { generic_name, trade_name, specification, manufacturer, stock, purchase_price, retail_price, type, unit, usage, note } = medicineData;
    const createdAt = new Date().toISOString();
    const updatedAt = createdAt;

    // 执行插入
    const result = await executeQuery(
      'INSERT INTO western_medicines (generic_name, trade_name, specification, manufacturer, stock, purchase_price, retail_price, type, unit, usage, note, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [generic_name, trade_name || null, specification, manufacturer, stock || 0, purchase_price || 0, retail_price || 0, type || null, unit || null, usage || null, note || null, createdAt, updatedAt]
    );

    if (!result.success) {
      return result;
    }

    // 获取插入的西药
    const insertedMedicine = await fetchData('SELECT * FROM western_medicines WHERE id = ?', [result.data.lastID]);
    if (!insertedMedicine.success) {
      return insertedMedicine;
    }

    return {
      success: true,
      data: insertedMedicine.data[0]
    };
  },

  /**
   * 根据名称和规格查询西药
   * @param {string} genericName - 通用名
   * @param {string} specification - 规格
   * @returns {Promise<Object>} 结果
   */
  async getMedicinesByName(genericName, specification) {
    return fetchData(
      'SELECT * FROM western_medicines WHERE generic_name = ? AND specification = ?',
      [genericName, specification]
    );
  },

  /**
   * 获取所有西药
   * @param {Object} filter - 过滤条件
   * @param {number} page - 页码
   * @param {number} pageSize - 每页数量
   * @returns {Promise<Object>} 结果
   */
  async getMedicines(filter = {}, page = 1, pageSize = 20) {
    let query = 'SELECT * FROM western_medicines WHERE 1=1';
    const params = [];

    // 构建过滤条件
    if (filter.generic_name) {
      query += ' AND generic_name LIKE ?';
      params.push(`%${filter.generic_name}%`);
    }
    if (filter.manufacturer) {
      query += ' AND manufacturer LIKE ?';
      params.push(`%${filter.manufacturer}%`);
    }
    if (filter.type) {
      query += ' AND type = ?';
      params.push(filter.type);
    }
    if (filter.min_stock !== undefined) {
      query += ' AND stock >= ?';
      params.push(filter.min_stock);
    }
    if (filter.max_stock !== undefined) {
      query += ' AND stock <= ?';
      params.push(filter.max_stock);
    }

    // 添加分页
    const offset = (page - 1) * pageSize;
    query += ' ORDER BY updated_at DESC LIMIT ? OFFSET ?';
    params.push(pageSize, offset);

    return fetchData(query, params);
  },

  /**
   * 根据ID获取西药
   * @param {number} id - 西药ID
   * @returns {Promise<Object>} 结果
   */
  async getMedicineById(id) {
    if (!id || typeof id !== 'number') {
      return {
        success: false,
        error: '无效的西药ID'
      };
    }
    const result = await fetchData('SELECT * FROM western_medicines WHERE id = ?', [id]);
    if (result.success && result.data.length === 0) {
      return {
        success: false,
        error: '未找到该西药'
      };
    }
    return result;
  },

  /**
   * 更新西药
   * @param {number} id - 西药ID
   * @param {Object} medicineData - 西药数据
   * @returns {Promise<Object>} 结果
   */
  async updateMedicine(id, medicineData) {
    if (!id || typeof id !== 'number') {
      return {
        success: false,
        error: '无效的西药ID'
      };
    }

    // 数据验证
    const validation = validateMedicineData(medicineData);
    if (!validation.valid) {
      return {
        success: false,
        error: '数据验证失败',
        details: validation.errors
      };
    }

    // 检查是否存在
    const existing = await this.getMedicineById(id);
    if (!existing.success) {
      return existing;
    }

    // 准备更新数据
    const { generic_name, trade_name, specification, manufacturer, stock, purchase_price, retail_price, type, unit, usage, note } = medicineData;
    const updatedAt = new Date().toISOString();

    // 执行更新
    const result = await executeQuery(
      'UPDATE western_medicines SET generic_name = ?, trade_name = ?, specification = ?, manufacturer = ?, stock = ?, purchase_price = ?, retail_price = ?, type = ?, unit = ?, usage = ?, note = ?, updated_at = ? WHERE id = ?',
      [generic_name, trade_name || null, specification, manufacturer, stock || 0, purchase_price || 0, retail_price || 0, type || null, unit || null, usage || null, note || null, updatedAt, id]
    );

    if (!result.success) {
      return result;
    }

    // 获取更新后的西药
    return this.getMedicineById(id);
  },

  /**
   * 删除西药
   * @param {number} id - 西药ID
   * @returns {Promise<Object>} 结果
   */
  async deleteMedicine(id) {
    if (!id || typeof id !== 'number') {
      return {
        success: false,
        error: '无效的西药ID'
      };
    }

    // 检查是否存在
    const existing = await this.getMedicineById(id);
    if (!existing.success) {
      return existing;
    }

    // 检查是否被处方使用
    const usageCheck = await fetchData('SELECT id FROM prescription_medicines WHERE medicine_id = ? LIMIT 1', [id]);
    if (usageCheck.success && usageCheck.data.length > 0) {
      return {
        success: false,
        error: '该西药已被处方使用，无法删除'
      };
    }

    // 执行删除
    return executeQuery('DELETE FROM western_medicines WHERE id = ?', [id]);
  },

  /**
   * 减少库存
   * @param {number} id - 西药ID
   * @param {number} quantity - 减少数量
   * @returns {Promise<Object>} 结果
   */
  async reduceStock(id, quantity) {
    if (!id || typeof id !== 'number') {
      return {
        success: false,
        error: '无效的西药ID'
      };
    }

    if (!quantity || typeof quantity !== 'number' || quantity <= 0) {
      return {
        success: false,
        error: '减少数量必须是正数'
      };
    }

    // 检查库存是否充足
    const medicine = await this.getMedicineById(id);
    if (!medicine.success) {
      return medicine;
    }

    if (medicine.data.stock < quantity) {
      return {
        success: false,
        error: '库存不足',
        currentStock: medicine.data.stock,
        required: quantity
      };
    }

    // 使用事务确保库存操作的原子性
    const operations = [
      {
        query: 'UPDATE western_medicines SET stock = stock - ? WHERE id = ?',
        params: [quantity, id]
      }
    ];

    const result = await databaseService.executeTransaction(operations);
    if (!result || result.length === 0 || result[0].changes === 0) {
      return {
        success: false,
        error: '库存更新失败'
      };
    }

    // 获取更新后的西药
    return this.getMedicineById(id);
  },

  /**
   * 增加库存
   * @param {number} id - 西药ID
   * @param {number} quantity - 增加数量
   * @returns {Promise<Object>} 结果
   */
  async increaseStock(id, quantity) {
    if (!id || typeof id !== 'number') {
      return {
        success: false,
        error: '无效的西药ID'
      };
    }

    if (!quantity || typeof quantity !== 'number' || quantity <= 0) {
      return {
        success: false,
        error: '增加数量必须是正数'
      };
    }

    // 执行更新
    const result = await executeQuery(
      'UPDATE western_medicines SET stock = stock + ? WHERE id = ?',
      [quantity, id]
    );

    if (!result.success) {
      return result;
    }

    // 获取更新后的西药
    return this.getMedicineById(id);
  },

  /**
   * 获取库存预警
   * @param {number} threshold - 预警阈值
   * @returns {Promise<Object>} 结果
   */
  async getStockAlerts(threshold = 10) {
    if (typeof threshold !== 'number' || threshold < 0) {
      return {
        success: false,
        error: '预警阈值必须是非负数字'
      };
    }

    return fetchData('SELECT * FROM western_medicines WHERE stock <= ? ORDER BY stock ASC', [threshold]);
  },

  /**
   * 获取所有药品类型
   * @returns {Promise<Object>} 结果
   */
  async getMedicineTypes() {
    const result = await fetchData('SELECT DISTINCT type FROM western_medicines WHERE type IS NOT NULL AND type <> \'\' ORDER BY type');
    if (result.success) {
      // 格式化结果为 { name: type } 的数组
      result.data = result.data.map(item => ({ name: item.type }));
    }
    return result;
  },

  /**
   * 添加药品类型
   * 注意: 这只是一个逻辑分类，实际数据库中没有单独的类型表
   * @param {string} typeName - 类型名称
   * @returns {Promise<Object>} 结果
   */
  async addMedicineType(typeName) {
    if (!typeName || typeof typeName !== 'string' || typeName.trim() === '') {
      return {
        success: false,
        error: '类型名称不能为空'
      };
    }

    // 检查是否已存在
    const typesResult = await this.getMedicineTypes();
    if (typesResult.success) {
      const exists = typesResult.data.some(type => type.name === typeName);
      if (exists) {
        return {
          success: false,
          error: '该类型已存在'
        };
      }
    }

    // 在实际应用中，这里可能需要更新类型表
    // 但根据当前的数据结构，我们只需返回成功，因为类型是直接存储在western_medicines表中的
    return {
      success: true,
      data: { name: typeName }
    };
  },

  /**
   * 高级搜索西药
   * @param {string} keyword - 搜索关键词
   * @param {Object} options - 搜索选项
   * @param {string[]} options.fields - 搜索字段
   * @param {number} options.page - 页码
   * @param {number} options.pageSize - 每页数量
   * @param {string} options.type - 类型筛选
   * @returns {Promise<Object>} 结果
   */
  async searchMedicines(keyword, options = {}) {
    if (!keyword || typeof keyword !== 'string') {
      return {
        success: false,
        error: '搜索关键词不能为空'
      };
    }

    let query = 'SELECT * FROM western_medicines WHERE 1=1';
    const params = [];

    // 构建搜索条件
    const fields = options.fields || ['generic_name', 'trade_name', 'specification', 'manufacturer'];
    fields.forEach((field, index) => {
      if (index === 0) {
        query += ` AND (${field} LIKE ?`;
      } else {
        query += ` OR ${field} LIKE ?`;
      }
      params.push(`%${keyword}%`);
    });
    query += ')';

    // 类型筛选
    if (options.type) {
      query += ' AND type = ?';
      params.push(options.type);
    }

    // 分页
    const page = options.page || 1;
    const pageSize = options.pageSize || 20;
    const offset = (page - 1) * pageSize;
    query += ' ORDER BY updated_at DESC LIMIT ? OFFSET ?';
    params.push(pageSize, offset);

    return fetchData(query, params);
  }
};