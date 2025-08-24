// src/services/patientService.js
import { databaseService } from './database';

/**
 * 患者数据验证函数
 * @param {Object} patientData - 患者数据
 * @returns {Object} 验证结果
 */
function validatePatientData(patientData) {
  const errors = {};

  // 验证患者姓名
  if (!patientData.name || typeof patientData.name !== 'string' || patientData.name.trim() === '') {
    errors.name = '患者姓名不能为空';
  }

  // 验证性别
  if (patientData.gender !== undefined && !['男', '女', '其他'].includes(patientData.gender)) {
    errors.gender = '性别必须是男、女或其他';
  }

  // 验证年龄
  if (patientData.age !== undefined && (typeof patientData.age !== 'number' || patientData.age < 0 || patientData.age > 120)) {
    errors.age = '年龄必须是0-120之间的数字';
  }

  // 验证联系方式
  if (patientData.phone && !/^1[3-9]\d{9}$/.test(patientData.phone)) {
    errors.phone = '手机号码格式不正确';
  }

  // 验证身份证号
  if (patientData.idCard && !/^[1-9]\d{5}(19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}(\d|X)$/i.test(patientData.idCard)) {
    errors.idCard = '身份证号码格式不正确';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * 执行查询并处理结果
 * @param {string} sql - SQL查询语句
 * @param {Array} params - 参数数组
 * @returns {Promise<Object>} 结果
 */
async function executeQuery(sql, params = []) {
  try {
    const result = await databaseService.query(sql, params);
    return {
      success: true,
      data: result
    };
  } catch (error) {
    console.error('数据库查询失败:', error);
    return {
      success: false,
      error: error.message || '数据库操作失败'
    };
  }
}

export const patientService = {
  /**
   * 创建新患者
   * @param {Object} patientData - 患者数据
   * @returns {Promise<Object>} 结果
   */
  async createPatient(patientData) {
    // 验证患者数据
    const validation = validatePatientData(patientData);
    if (!validation.valid) {
      return {
        success: false,
        error: '患者数据验证失败',
        details: validation.errors
      };
    }

    // 检查是否已存在相同身份证号的患者
    if (patientData.idCard) {
      const existingPatient = await executeQuery(
        'SELECT id FROM patients WHERE id_card = ?',
        [patientData.idCard]
      );

      if (existingPatient.success && existingPatient.data.length > 0) {
        return {
          success: false,
          error: '已存在相同身份证号的患者'
        };
      }
    }

    // 准备插入数据
    const fields = [];
    const placeholders = [];
    const values = [];

    for (const [key, value] of Object.entries(patientData)) {
      // 转换属性名（驼峰转下划线）
      const fieldName = key.replace(/([A-Z])/g, '_$1').toLowerCase();
      fields.push(fieldName);
      placeholders.push('?');
      values.push(value);
    }

    // 添加创建时间和更新时间
    fields.push('created_at', 'updated_at');
    placeholders.push('datetime(\'now\')', 'datetime(\'now\')');

    // 执行插入
    const sql = `INSERT INTO patients (${fields.join(', ')}) VALUES (${placeholders.join(', ')})`;
    const result = await executeQuery(sql, values);

    if (result.success) {
      // 获取插入的患者信息
      const insertedPatient = await executeQuery(
        'SELECT * FROM patients WHERE id = last_insert_rowid()'
      );

      if (insertedPatient.success && insertedPatient.data.length > 0) {
        return {
          success: true,
          data: insertedPatient.data[0]
        };
      } else {
        return {
          success: true,
          data: { id: result.data.lastInsertRowid }
        };
      }
    }

    return result;
  },

  /**
   * 获取患者列表
   * @param {Object} options - 搜索选项
   * @param {string} options.name - 按姓名搜索
   * @param {string} options.phone - 按电话搜索
   * @param {string} options.idCard - 按身份证号搜索
   * @param {number} options.page - 页码
   * @param {number} options.pageSize - 每页数量
   * @returns {Promise<Object>} 结果
   */
  async getPatients(options = {}) {
    const { name, phone, idCard, page = 1, pageSize = 20 } = options;
    const offset = (page - 1) * pageSize;

    let whereClause = '';
    const params = [];

    // 构建WHERE子句
    if (name) {
      whereClause += whereClause ? ' AND ' : ' WHERE ';
      whereClause += 'name LIKE ?';
      params.push(`%${name}%`);
    }

    if (phone) {
      whereClause += whereClause ? ' AND ' : ' WHERE ';
      whereClause += 'phone LIKE ?';
      params.push(`%${phone}%`);
    }

    if (idCard) {
      whereClause += whereClause ? ' AND ' : ' WHERE ';
      whereClause += 'id_card = ?';
      params.push(idCard);
    }

    // 查询患者列表
    const patientsResult = await executeQuery(
      `SELECT * FROM patients ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    );

    if (!patientsResult.success) {
      return patientsResult;
    }

    // 查询总记录数
    const countResult = await executeQuery(
      `SELECT COUNT(*) as total FROM patients ${whereClause}`,
      params
    );

    if (!countResult.success) {
      return countResult;
    }

    return {
      success: true,
      data: {
        patients: patientsResult.data,
        total: countResult.data[0].total,
        page,
        pageSize,
        totalPages: Math.ceil(countResult.data[0].total / pageSize)
      }
    };
  },

  /**
   * 获取患者详情
   * @param {number} id - 患者ID
   * @returns {Promise<Object>} 结果
   */
  async getPatientById(id) {
    if (!id || typeof id !== 'number') {
      return {
        success: false,
        error: '无效的患者ID'
      };
    }

    return executeQuery('SELECT * FROM patients WHERE id = ?', [id]);
  },

  /**
   * 更新患者信息
   * @param {number} id - 患者ID
   * @param {Object} updates - 更新的患者信息
   * @returns {Promise<Object>} 结果
   */
  async updatePatient(id, updates) {
    if (!id || typeof id !== 'number') {
      return {
        success: false,
        error: '无效的患者ID'
      };
    }

    // 验证更新的数据
    const validation = validatePatientData(updates);
    if (!validation.valid) {
      return {
        success: false,
        error: '患者数据验证失败',
        details: validation.errors
      };
    }

    // 检查患者是否存在
    const existingPatient = await executeQuery('SELECT id FROM patients WHERE id = ?', [id]);
    if (!existingPatient.success || existingPatient.data.length === 0) {
      return {
        success: false,
        error: '找不到该患者'
      };
    }

    // 检查身份证号是否已被其他患者使用
    if (updates.idCard) {
      const idCardCheck = await executeQuery(
        'SELECT id FROM patients WHERE id_card = ? AND id != ?',
        [updates.idCard, id]
      );

      if (idCardCheck.success && idCardCheck.data.length > 0) {
        return {
          success: false,
          error: '身份证号已被其他患者使用'
        };
      }
    }

    // 构建更新语句
    const setClause = [];
    const params = [];

    for (const [key, value] of Object.entries(updates)) {
      // 转换属性名（驼峰转下划线）
      const fieldName = key.replace(/([A-Z])/g, '_$1').toLowerCase();
      setClause.push(`${fieldName} = ?`);
      params.push(value);
    }

    // 添加更新时间
    setClause.push('updated_at = datetime(\'now\')');

    // 执行更新
    const sql = `UPDATE patients SET ${setClause.join(', ')} WHERE id = ?`;
    const result = await executeQuery(sql, [...params, id]);

    if (result.success) {
      // 获取更新后的患者信息
      const updatedPatient = await executeQuery('SELECT * FROM patients WHERE id = ?', [id]);
      if (updatedPatient.success && updatedPatient.data.length > 0) {
        return {
          success: true,
          data: updatedPatient.data[0]
        };
      }
    }

    return result;
  },

  /**
   * 删除患者
   * @param {number} id - 患者ID
   * @returns {Promise<Object>} 结果
   */
  async deletePatient(id) {
    if (!id || typeof id !== 'number') {
      return {
        success: false,
        error: '无效的患者ID'
      };
    }

    // 开始事务
    return databaseService.executeTransaction(async (tx) => {
      // 检查患者是否存在
      const patientResult = await tx.query('SELECT id FROM patients WHERE id = ?', [id]);
      if (patientResult.length === 0) {
        throw new Error('找不到该患者');
      }

      // 检查患者是否有关联病历
      const recordResult = await tx.query('SELECT id FROM medical_records WHERE patient_id = ?', [id]);
      if (recordResult.length > 0) {
        throw new Error('该患者存在关联病历，无法删除');
      }

      // 执行删除
      await tx.execute('DELETE FROM patients WHERE id = ?', [id]);

      return {
        success: true,
        message: '患者删除成功'
      };
    });
  }
};