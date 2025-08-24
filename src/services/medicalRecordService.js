// src/services/medicalRecordService.js
import { databaseService } from './database';

/**
 * 病历数据验证函数
 * @param {Object} recordData - 病历数据
 * @returns {Object} 验证结果
 */
function validateRecordData(recordData) {
  const errors = {};

  // 验证患者ID
  if (!recordData.patientId || typeof recordData.patientId !== 'number') {
    errors.patientId = '患者ID不能为空且必须是数字';
  }

  // 验证主诉
  if (!recordData.chiefComplaint || typeof recordData.chiefComplaint !== 'string' || recordData.chiefComplaint.trim() === '') {
    errors.chiefComplaint = '主诉不能为空';
  }

  // 验证现病史
  if (recordData.presentIllness && typeof recordData.presentIllness !== 'string') {
    errors.presentIllness = '现病史必须是字符串';
  }

  // 验证既往史
  if (recordData.pastHistory && typeof recordData.pastHistory !== 'string') {
    errors.pastHistory = '既往史必须是字符串';
  }

  // 验证体格检查
  if (recordData.physicalExam && typeof recordData.physicalExam !== 'string') {
    errors.physicalExam = '体格检查必须是字符串';
  }

  // 验证诊断
  if (recordData.diagnosis && typeof recordData.diagnosis !== 'string') {
    errors.diagnosis = '诊断必须是字符串';
  }

  // 验证处理意见
  if (recordData.treatmentPlan && typeof recordData.treatmentPlan !== 'string') {
    errors.treatmentPlan = '处理意见必须是字符串';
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

export const medicalRecordService = {
  /**
   * 创建新病历
   * @param {Object} recordData - 病历数据
   * @returns {Promise<Object>} 结果
   */
  async createMedicalRecord(recordData) {
    // 验证病历数据
    const validation = validateRecordData(recordData);
    if (!validation.valid) {
      return {
        success: false,
        error: '病历数据验证失败',
        details: validation.errors
      };
    }

    // 检查患者是否存在
    const patientExists = await executeQuery(
      'SELECT id FROM patients WHERE id = ?',
      [recordData.patientId]
    );

    if (!patientExists.success || patientExists.data.length === 0) {
      return {
        success: false,
        error: '关联的患者不存在'
      };
    }

    // 准备插入数据
    const fields = [];
    const placeholders = [];
    const values = [];

    for (const [key, value] of Object.entries(recordData)) {
      // 转换属性名（驼峰转下划线）
      let fieldName;
      if (key === 'patientId') {
        fieldName = 'patient_id';
      } else {
        fieldName = key.replace(/([A-Z])/g, '_$1').toLowerCase();
      }
      fields.push(fieldName);
      placeholders.push('?');
      values.push(value);
    }

    // 添加创建时间和更新时间
    fields.push('created_at', 'updated_at');
    placeholders.push('datetime(\'now\')', 'datetime(\'now\')');

    // 执行插入
    const sql = `INSERT INTO medical_records (${fields.join(', ')}) VALUES (${placeholders.join(', ')})`;
    const result = await executeQuery(sql, values);

    if (result.success) {
      // 获取插入的病历信息
      const insertedRecord = await executeQuery(
        'SELECT * FROM medical_records WHERE id = last_insert_rowid()'
      );

      if (insertedRecord.success && insertedRecord.data.length > 0) {
        return {
          success: true,
          data: insertedRecord.data[0]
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
   * 获取病历列表
   * @param {Object} options - 搜索选项
   * @param {number} options.patientId - 按患者ID搜索
   * @param {string} options.diagnosis - 按诊断搜索
   * @param {string} options.startDate - 按开始日期搜索
   * @param {string} options.endDate - 按结束日期搜索
   * @param {number} options.page - 页码
   * @param {number} options.pageSize - 每页数量
   * @returns {Promise<Object>} 结果
   */
  async getMedicalRecords(options = {}) {
    const { patientId, diagnosis, startDate, endDate, page = 1, pageSize = 20 } = options;
    const offset = (page - 1) * pageSize;

    let whereClause = '';
    const params = [];

    // 构建WHERE子句
    if (patientId) {
      whereClause += whereClause ? ' AND ' : ' WHERE ';
      whereClause += 'patient_id = ?';
      params.push(patientId);
    }

    if (diagnosis) {
      whereClause += whereClause ? ' AND ' : ' WHERE ';
      whereClause += 'diagnosis LIKE ?';
      params.push(`%${diagnosis}%`);
    }

    if (startDate) {
      whereClause += whereClause ? ' AND ' : ' WHERE ';
      whereClause += 'DATE(created_at) >= DATE(?)';
      params.push(startDate);
    }

    if (endDate) {
      whereClause += whereClause ? ' AND ' : ' WHERE ';
      whereClause += 'DATE(created_at) <= DATE(?)';
      params.push(endDate);
    }

    // 查询病历列表
    const recordsResult = await executeQuery(
      `SELECT * FROM medical_records ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    );

    if (!recordsResult.success) {
      return recordsResult;
    }

    // 查询总记录数
    const countResult = await executeQuery(
      `SELECT COUNT(*) as total FROM medical_records ${whereClause}`,
      params
    );

    if (!countResult.success) {
      return countResult;
    }

    return {
      success: true,
      data: {
        records: recordsResult.data,
        total: countResult.data[0].total,
        page,
        pageSize,
        totalPages: Math.ceil(countResult.data[0].total / pageSize)
      }
    };
  },

  /**
   * 获取病历详情
   * @param {number} id - 病历ID
   * @returns {Promise<Object>} 结果
   */
  async getMedicalRecordById(id) {
    if (!id || typeof id !== 'number') {
      return {
        success: false,
        error: '无效的病历ID'
      };
    }

    // 查询病历基本信息
    const recordResult = await executeQuery(
      'SELECT * FROM medical_records WHERE id = ?',
      [id]
    );

    if (!recordResult.success || recordResult.data.length === 0) {
      return {
        success: false,
        error: '找不到该病历'
      };
    }

    const record = recordResult.data[0];

    // 查询关联的患者信息
    const patientResult = await executeQuery(
      'SELECT id, name, gender, age, phone FROM patients WHERE id = ?',
      [record.patient_id]
    );

    if (patientResult.success && patientResult.data.length > 0) {
      record.patientInfo = patientResult.data[0];
    }

    // 查询关联的处方信息
    const prescriptionResult = await executeQuery(
      'SELECT id, type, status, created_at FROM prescriptions WHERE medical_record_id = ?',
      [id]
    );

    if (prescriptionResult.success) {
      record.prescriptions = prescriptionResult.data;
    }

    return {
      success: true,
      data: record
    };
  },

  /**
   * 更新病历信息
   * @param {number} id - 病历ID
   * @param {Object} updates - 更新的病历信息
   * @returns {Promise<Object>} 结果
   */
  async updateMedicalRecord(id, updates) {
    if (!id || typeof id !== 'number') {
      return {
        success: false,
        error: '无效的病历ID'
      };
    }

    // 验证更新的数据
    const validation = validateRecordData(updates);
    if (!validation.valid) {
      return {
        success: false,
        error: '病历数据验证失败',
        details: validation.errors
      };
    }

    // 检查病历是否存在
    const existingRecord = await executeQuery(
      'SELECT id FROM medical_records WHERE id = ?',
      [id]
    );
    
    if (!existingRecord.success || existingRecord.data.length === 0) {
      return {
        success: false,
        error: '找不到该病历'
      };
    }

    // 如果更新了患者ID，检查新患者是否存在
    if (updates.patientId) {
      const patientExists = await executeQuery(
        'SELECT id FROM patients WHERE id = ?',
        [updates.patientId]
      );

      if (!patientExists.success || patientExists.data.length === 0) {
        return {
          success: false,
          error: '关联的患者不存在'
        };
      }
    }

    // 构建更新语句
    const setClause = [];
    const params = [];

    for (const [key, value] of Object.entries(updates)) {
      // 转换属性名（驼峰转下划线）
      let fieldName;
      if (key === 'patientId') {
        fieldName = 'patient_id';
      } else {
        fieldName = key.replace(/([A-Z])/g, '_$1').toLowerCase();
      }
      setClause.push(`${fieldName} = ?`);
      params.push(value);
    }

    // 添加更新时间
    setClause.push('updated_at = datetime(\'now\')');

    // 执行更新
    const sql = `UPDATE medical_records SET ${setClause.join(', ')} WHERE id = ?`;
    const result = await executeQuery(sql, [...params, id]);

    if (result.success) {
      // 获取更新后的病历信息
      return this.getMedicalRecordById(id);
    }

    return result;
  },

  /**
   * 删除病历
   * @param {number} id - 病历ID
   * @returns {Promise<Object>} 结果
   */
  async deleteMedicalRecord(id) {
    if (!id || typeof id !== 'number') {
      return {
        success: false,
        error: '无效的病历ID'
      };
    }

    // 开始事务
    return databaseService.executeTransaction(async (tx) => {
      // 检查病历是否存在
      const recordResult = await tx.query('SELECT id FROM medical_records WHERE id = ?', [id]);
      if (recordResult.length === 0) {
        throw new Error('找不到该病历');
      }

      // 检查病历是否有关联处方
      const prescriptionResult = await tx.query('SELECT id FROM prescriptions WHERE medical_record_id = ?', [id]);
      if (prescriptionResult.length > 0) {
        throw new Error('该病历存在关联处方，无法删除');
      }

      // 执行删除
      await tx.execute('DELETE FROM medical_records WHERE id = ?', [id]);

      return {
        success: true,
        message: '病历删除成功'
      };
    });
  }
};