import { databaseService } from './database';
import { v4 as uuidv4 } from 'uuid';

/**
 * 处方数据验证函数
 * @param {Object} prescriptionData - 处方数据
 * @returns {Object} 验证结果
 */
function validatePrescriptionData(prescriptionData) {
  const errors = {};

  // 验证必要字段
  if (!prescriptionData.medical_record_id) {
    errors.medical_record_id = '病历ID不能为空';
  }

  if (!prescriptionData.patient_id) {
    errors.patient_id = '患者ID不能为空';
  }

  if (!prescriptionData.type || !['中药', '西药'].includes(prescriptionData.type)) {
    errors.type = '处方类型必须是中药或西药';
  }

  if (prescriptionData.dose_count !== undefined && (typeof prescriptionData.dose_count !== 'number' || prescriptionData.dose_count <= 0)) {
    errors.dose_count = '剂数必须是大于0的数字';
  }

  if (prescriptionData.status && !['draft', 'issued', 'dispensed', 'completed'].includes(prescriptionData.status)) {
    errors.status = '处方状态无效';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * 处方药材项目验证函数
 * @param {Array} herbs - 药材项目数组
 * @returns {Object} 验证结果
 */
function validatePrescriptionHerbs(herbs) {
  const errors = {};

  if (!Array.isArray(herbs)) {
    return {
      isValid: false,
      errors: { herbs: '药材项目必须是数组' }
    };
  }

  herbs.forEach((herb, index) => {
    const herbErrors = {};

    if (!herb.herb_id) {
      herbErrors.herb_id = '药材ID不能为空';
    }

    if (typeof herb.dosage !== 'number' || herb.dosage <= 0) {
      herbErrors.dosage = '剂量必须是大于0的数字';
    }

    if (Object.keys(herbErrors).length > 0) {
      errors[`herb_${index}`] = herbErrors;
    }
  });

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * 处方西药项目验证函数
 * @param {Array} medicines - 西药项目数组
 * @returns {Object} 验证结果
 */
function validatePrescriptionMedicines(medicines) {
  const errors = {};

  if (!Array.isArray(medicines)) {
    return {
      isValid: false,
      errors: { medicines: '西药项目必须是数组' }
    };
  }

  medicines.forEach((medicine, index) => {
    const medicineErrors = {};

    if (!medicine.medicine_id) {
      medicineErrors.medicine_id = '药品ID不能为空';
    }

    if (typeof medicine.quantity !== 'number' || medicine.quantity <= 0) {
      medicineErrors.quantity = '数量必须是大于0的数字';
    }

    if (typeof medicine.days !== 'number' || medicine.days <= 0) {
      medicineErrors.days = '天数必须是大于0的数字';
    }

    if (Object.keys(medicineErrors).length > 0) {
      errors[`medicine_${index}`] = medicineErrors;
    }
  });

  return {
    isValid: Object.keys(errors).length === 0,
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

/**
 * 创建新处方
 * @param {Object} prescriptionData - 处方数据
 * @param {Array} items - 处方项目（药材或西药）
 * @returns {Promise} - 返回创建的处方
 */
async function createPrescription(prescriptionData, items) {
  // 验证处方数据
  const prescriptionValidation = validatePrescriptionData(prescriptionData);
  if (!prescriptionValidation.isValid) {
    return {
      success: false,
      error: '处方数据验证失败',
      details: prescriptionValidation.errors
    };
  }

  // 验证项目数据
  let itemsValidation;
  if (prescriptionData.type === '中药') {
    itemsValidation = validatePrescriptionHerbs(items);
  } else {
    itemsValidation = validatePrescriptionMedicines(items);
  }

  if (!itemsValidation.isValid) {
    return {
      success: false,
      error: '处方项目验证失败',
      details: itemsValidation.errors
    };
  }

  // 生成处方编号
  const prescriptionNumber = `RX${Date.now().toString().slice(-8)}`;
  const createdAt = new Date().toISOString();
  const updatedAt = createdAt;
  const { medical_record_id, patient_id, type, dose_count, status = 'draft', doctor_id, notes } = prescriptionData;

  // 构建事务操作
  const operations = [
    {
      query: `INSERT INTO prescriptions 
        (prescription_number, medical_record_id, patient_id, type, dose_count, status, doctor_id, notes, created_at, updated_at) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      params: [prescriptionNumber, medical_record_id, patient_id, type, dose_count, status, doctor_id || null, notes || null, createdAt, updatedAt]
    }
  ];

  // 添加项目操作
  if (type === '中药') {
    items.forEach(item => {
      operations.push({
        query: `INSERT INTO prescription_herbs 
          (prescription_id, herb_id, dosage, processing_method, notes) 
          VALUES (last_insert_rowid(), ?, ?, ?, ?)`,
        params: [item.herb_id, item.dosage, item.processing_method || null, item.notes || null]
      });
    });
  } else {
    items.forEach(item => {
      operations.push({
        query: `INSERT INTO prescription_medicines 
          (prescription_id, medicine_id, quantity, days, usage, notes) 
          VALUES (last_insert_rowid(), ?, ?, ?, ?, ?)`,
        params: [item.medicine_id, item.quantity, item.days, item.usage || null, item.notes || null]
      });
    });
  }

  try {
    // 执行事务
    const results = await databaseService.executeTransaction(operations);
    if (!results || results.length === 0) {
      return {
        success: false,
        error: '创建处方失败'
      };
    }

    // 获取创建的处方
    const prescriptionId = results[0].lastID;
    const prescriptionResult = await fetchData('SELECT * FROM prescriptions WHERE id = ?', [prescriptionId]);
    if (!prescriptionResult.success || prescriptionResult.data.length === 0) {
      return {
        success: false,
        error: '获取处方详情失败'
      };
    }

    // 获取处方项目
    let itemsResult;
    if (type === '中药') {
      itemsResult = await fetchData('SELECT * FROM prescription_herbs WHERE prescription_id = ?', [prescriptionId]);
    } else {
      itemsResult = await fetchData('SELECT * FROM prescription_medicines WHERE prescription_id = ?', [prescriptionId]);
    }

    if (!itemsResult.success) {
      return {
        success: false,
        error: '获取处方项目失败',
        details: itemsResult.error
      };
    }

    return {
      success: true,
      data: {
        ...prescriptionResult.data[0],
        items: itemsResult.data
      }
    };
  } catch (error) {
    console.error('创建处方失败:', error);
    return {
      success: false,
      error: '创建处方时发生错误',
      details: error.message
    };
  }
}

/**
 * 获取处方列表
 * @param {Object} filter - 过滤条件
 * @param {number} page - 页码
 * @param {number} pageSize - 每页数量
 * @param {string} sortBy - 排序字段
 * @param {string} sortOrder - 排序顺序
 * @returns {Promise} - 返回处方列表
 */
async function getPrescriptions(filter = {}, page = 1, pageSize = 10, sortBy = 'created_at', sortOrder = 'desc') {
  try {
    // 构建查询条件
    let whereClause = 'WHERE 1=1';
    const params = [];

    // 添加筛选条件
    if (filter.patient_id) {
      whereClause += ' AND patient_id = ?';
      params.push(filter.patient_id);
    }

    if (filter.doctor_id) {
      whereClause += ' AND doctor_id = ?';
      params.push(filter.doctor_id);
    }

    if (filter.type) {
      whereClause += ' AND type = ?';
      params.push(filter.type);
    }

    if (filter.status) {
      whereClause += ' AND status = ?';
      params.push(filter.status);
    }

    if (filter.start_date && filter.end_date) {
      whereClause += ' AND created_at BETWEEN ? AND ?';
      params.push(filter.start_date, filter.end_date);
    } else if (filter.start_date) {
      whereClause += ' AND created_at >= ?';
      params.push(filter.start_date);
    } else if (filter.end_date) {
      whereClause += ' AND created_at <= ?';
      params.push(filter.end_date);
    }

    // 计算偏移量
    const offset = (page - 1) * pageSize;

    // 验证排序字段和顺序
    const validSortFields = ['created_at', 'updated_at', 'prescription_number'];
    const safeSortBy = validSortFields.includes(sortBy) ? sortBy : 'created_at';
    const safeSortOrder = ['asc', 'desc'].includes(sortOrder.toLowerCase()) ? sortOrder.toLowerCase() : 'desc';

    // 查询处方总数
    const countResult = await fetchData(
      `SELECT COUNT(*) as total FROM prescriptions ${whereClause}`,
      params
    );

    if (!countResult.success) {
      throw new Error('获取处方总数失败: ' + countResult.error);
    }

    const total = countResult.data[0].total;

    // 查询处方列表
    const prescriptionsResult = await fetchData(
      `SELECT * FROM prescriptions ${whereClause} ORDER BY ${safeSortBy} ${safeSortOrder} LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    );

    if (!prescriptionsResult.success) {
      throw new Error('获取处方列表失败: ' + prescriptionsResult.error);
    }

    return {
      data: prescriptionsResult.data,
      pagination: {
        total,
        page,
        pageSize,
        pages: Math.ceil(total / pageSize)
      }
    };
  } catch (error) {
    console.error('获取处方列表失败:', error);
    throw error;
  }
}

/**
 * 获取处方详情
 * @param {number} id - 处方ID
 * @returns {Promise} - 返回处方详情
 */
async function getPrescriptionById(id) {
  if (!id) {
    throw new Error('处方ID不能为空');
  }

  try {
    // 获取处方基本信息
    const prescriptionResult = await fetchData('SELECT * FROM prescriptions WHERE id = ?', [id]);
    if (!prescriptionResult.success || prescriptionResult.data.length === 0) {
      throw new Error('未找到处方');
    }

    const prescription = prescriptionResult.data[0];

    // 获取处方项目
    let itemsResult;
    if (prescription.type === '中药') {
      itemsResult = await fetchData('SELECT * FROM prescription_herbs WHERE prescription_id = ?', [id]);
    } else {
      itemsResult = await fetchData('SELECT * FROM prescription_medicines WHERE prescription_id = ?', [id]);
    }

    return {
      ...prescription,
      items: itemsResult.success ? itemsResult.data : []
    };
  } catch (error) {
    console.error('获取处方详情失败:', error);
    throw error;
  }
}

/**
 * 更新处方
 * @param {number} id - 处方ID
 * @param {Object} prescriptionData - 处方数据
 * @param {Array} items - 处方项目（药材或西药）
 * @returns {Promise} - 返回更新后的处方
 */
async function updatePrescription(id, prescriptionData, items) {
  if (!id) {
    throw new Error('处方ID不能为空');
  }

  // 验证处方数据
  const prescriptionValidation = validatePrescriptionData(prescriptionData);
  if (!prescriptionValidation.isValid) {
    throw new Error('处方数据验证失败: ' + JSON.stringify(prescriptionValidation.errors));
  }

  // 验证项目数据（如果提供）
  if (items && items.length > 0) {
    let itemsValidation;
    if (prescriptionData.type === '中药') {
      itemsValidation = validatePrescriptionHerbs(items);
    } else {
      itemsValidation = validatePrescriptionMedicines(items);
    }

    if (!itemsValidation.isValid) {
      throw new Error('处方项目验证失败: ' + JSON.stringify(itemsValidation.errors));
    }
  }

  try {
    // 先查询处方当前信息
    const currentPrescriptionResult = await fetchData('SELECT * FROM prescriptions WHERE id = ?', [id]);
    if (!currentPrescriptionResult.success || currentPrescriptionResult.data.length === 0) {
      throw new Error('未找到处方');
    }

    const currentPrescription = currentPrescriptionResult.data[0];
    const updatedAt = new Date().toISOString();
    const { medical_record_id, patient_id, type, dose_count, status, doctor_id, notes } = prescriptionData;

    // 构建事务操作
    const operations = [
      {
        query: `UPDATE prescriptions SET 
          medical_record_id = ?, 
          patient_id = ?, 
          type = ?, 
          dose_count = ?, 
          status = ?, 
          doctor_id = ?, 
          notes = ?, 
          updated_at = ? 
          WHERE id = ?`,
        params: [
          medical_record_id !== undefined ? medical_record_id : currentPrescription.medical_record_id,
          patient_id !== undefined ? patient_id : currentPrescription.patient_id,
          type !== undefined ? type : currentPrescription.type,
          dose_count !== undefined ? dose_count : currentPrescription.dose_count,
          status !== undefined ? status : currentPrescription.status,
          doctor_id !== undefined ? doctor_id : null,
          notes !== undefined ? notes : null,
          updatedAt,
          id
        ]
      }
    ];

    // 如果提供了项目，则更新项目
    if (items && items.length > 0) {
      // 删除旧项目
      if (currentPrescription.type === '中药') {
        operations.push({
          query: 'DELETE FROM prescription_herbs WHERE prescription_id = ?',
          params: [id]
        });
      } else {
        operations.push({
          query: 'DELETE FROM prescription_medicines WHERE prescription_id = ?',
          params: [id]
        });
      }

      // 添加新项目
      const newType = type !== undefined ? type : currentPrescription.type;
      if (newType === '中药') {
        items.forEach(item => {
          operations.push({
            query: `INSERT INTO prescription_herbs 
              (prescription_id, herb_id, dosage, processing_method, notes) 
              VALUES (?, ?, ?, ?, ?)`,
            params: [id, item.herb_id, item.dosage, item.processing_method || null, item.notes || null]
          });
        });
      } else {
        items.forEach(item => {
          operations.push({
            query: `INSERT INTO prescription_medicines 
              (prescription_id, medicine_id, quantity, days, usage, notes) 
              VALUES (?, ?, ?, ?, ?, ?)`,
            params: [id, item.medicine_id, item.quantity, item.days, item.usage || null, item.notes || null]
          });
        });
      }
    }

    // 执行事务
    const results = await databaseService.executeTransaction(operations);
    if (!results || results.length === 0) {
      throw new Error('更新处方失败');
    }

    // 获取更新后的处方
    return await getPrescriptionById(id);
  } catch (error) {
    console.error('更新处方失败:', error);
    throw error;
  }
}

/**
 * 删除处方
 * @param {number} id - 处方ID
 * @returns {Promise} - 返回删除结果
 */
async function deletePrescription(id) {
  if (!id) {
    throw new Error('处方ID不能为空');
  }

  try {
    // 先查询处方是否存在
    const prescriptionResult = await fetchData('SELECT * FROM prescriptions WHERE id = ?', [id]);
    if (!prescriptionResult.success || prescriptionResult.data.length === 0) {
      throw new Error('未找到处方');
    }

    const prescription = prescriptionResult.data[0];

    // 构建事务操作（删除处方及其项目）
    const operations = [
      // 删除处方项目
      {
        query: prescription.type === '中药' 
          ? 'DELETE FROM prescription_herbs WHERE prescription_id = ?' 
          : 'DELETE FROM prescription_medicines WHERE prescription_id = ?',
        params: [id]
      },
      // 删除处方
      {
        query: 'DELETE FROM prescriptions WHERE id = ?',
        params: [id]
      }
    ];

    // 执行事务
    const results = await databaseService.executeTransaction(operations);
    if (!results || results.length < 2) {
      throw new Error('删除处方失败');
    }

    return {
      success: true,
      message: '处方已成功删除',
      affectedRows: results[1].changes
    };
  } catch (error) {
    console.error('删除处方失败:', error);
    throw error;
  }
}

/**
 * 更新处方状态
 * @param {number} id - 处方ID
 * @param {string} status - 新状态
 * @returns {Promise} - 返回更新后的处方
 */
async function updatePrescriptionStatus(id, status) {
  if (!id) {
    throw new Error('处方ID不能为空');
  }

  if (!status || !['draft', 'issued', 'dispensed', 'completed'].includes(status)) {
    throw new Error('无效的处方状态');
  }

  try {
    // 先查询处方是否存在
    const prescriptionResult = await fetchData('SELECT * FROM prescriptions WHERE id = ?', [id]);
    if (!prescriptionResult.success || prescriptionResult.data.length === 0) {
      throw new Error('未找到处方');
    }

    // 更新处方状态
    const updatedAt = new Date().toISOString();
    const updateResult = await executeQuery(
      'UPDATE prescriptions SET status = ?, updated_at = ? WHERE id = ?',
      [status, updatedAt, id]
    );

    if (!updateResult.success || updateResult.data.changes === 0) {
      throw new Error('更新处方状态失败');
    }

    // 获取更新后的处方
    return await getPrescriptionById(id);
  } catch (error) {
    console.error('更新处方状态失败:', error);
    throw error;
  }
}

/**
 * 计算处方总价
 * @param {number} id - 处方ID
 * @returns {Promise} - 返回计算后的总价
 */
async function calculatePrescriptionTotal(id) {
  if (!id) {
    throw new Error('处方ID不能为空');
  }

  try {
    // 先查询处方基本信息
    const prescriptionResult = await fetchData('SELECT * FROM prescriptions WHERE id = ?', [id]);
    if (!prescriptionResult.success || prescriptionResult.data.length === 0) {
      throw new Error('未找到处方');
    }

    const prescription = prescriptionResult.data[0];
    let totalPrice = 0;

    // 根据处方类型查询项目并计算总价
    if (prescription.type === '中药') {
      // 查询处方药材
      const herbsResult = await fetchData(
        `SELECT ph.*, h.price 
         FROM prescription_herbs ph 
         JOIN herbs h ON ph.herb_id = h.id 
         WHERE ph.prescription_id = ?`,
        [id]
      );

      if (herbsResult.success && herbsResult.data.length > 0) {
        // 计算药材总价 = 药材单价 * 剂量 * 剂数
        totalPrice = herbsResult.data.reduce((sum, herb) => {
          return sum + (herb.price * herb.dosage * prescription.dose_count);
        }, 0);
      }
    } else {
      // 查询处方西药
      const medicinesResult = await fetchData(
        `SELECT pm.*, m.price 
         FROM prescription_medicines pm 
         JOIN medicines m ON pm.medicine_id = m.id 
         WHERE pm.prescription_id = ?`,
        [id]
      );

      if (medicinesResult.success && medicinesResult.data.length > 0) {
        // 计算西药总价 = 药品单价 * 数量
        totalPrice = medicinesResult.data.reduce((sum, medicine) => {
          return sum + (medicine.price * medicine.quantity);
        }, 0);
      }
    }

    return {
      success: true,
      totalPrice: parseFloat(totalPrice.toFixed(2)) // 保留两位小数
    };
  } catch (error) {
    console.error('计算处方总价失败:', error);
    throw error;
  }
}

/**
 * 应用方剂到处方
 * @param {number} prescriptionId - 处方ID
 * @param {number} formulaId - 方剂ID
 * @param {number} doseCount - 剂数
 * @returns {Promise} - 返回更新后的处方
 */
async function applyFormulaToPrescription(prescriptionId, formulaId, doseCount) {
  if (!prescriptionId || !formulaId) {
    throw new Error('处方ID和方剂ID不能为空');
  }

  if (!doseCount || doseCount <= 0) {
    throw new Error('剂数必须大于0');
  }

  try {
    // 开始事务
    const operations = [];

    // 1. 查询处方信息
    const prescriptionResult = await fetchData('SELECT * FROM prescriptions WHERE id = ?', [prescriptionId]);
    if (!prescriptionResult.success || prescriptionResult.data.length === 0) {
      throw new Error('未找到处方');
    }

    const prescription = prescriptionResult.data[0];

    // 2. 查询方剂信息和组成
    const formulaResult = await fetchData('SELECT * FROM formulas WHERE id = ?', [formulaId]);
    if (!formulaResult.success || formulaResult.data.length === 0) {
      throw new Error('未找到方剂');
    }

    const formula = formulaResult.data[0];

    // 3. 查询方剂药材组成
    const formulaHerbsResult = await fetchData(
      `SELECT fh.*, h.price 
       FROM formula_herbs fh 
       JOIN herbs h ON fh.herb_id = h.id 
       WHERE fh.formula_id = ?`,
      [formulaId]
    );

    if (!formulaHerbsResult.success || formulaHerbsResult.data.length === 0) {
      throw new Error('方剂未包含任何药材');
    }

    // 4. 更新处方信息（类型、剂数）
    const updatedAt = new Date().toISOString();
    operations.push({
      query: `UPDATE prescriptions SET 
        type = '中药', 
        dose_count = ?, 
        updated_at = ? 
        WHERE id = ?`,
      params: [doseCount, updatedAt, prescriptionId]
    });

    // 5. 删除处方原有药材
    operations.push({
      query: 'DELETE FROM prescription_herbs WHERE prescription_id = ?',
      params: [prescriptionId]
    });

    // 6. 添加新药材到处方
    formulaHerbsResult.data.forEach(herb => {
      operations.push({
        query: `INSERT INTO prescription_herbs 
          (prescription_id, herb_id, dosage, processing_method, notes) 
          VALUES (?, ?, ?, ?, ?)`,
        params: [
          prescriptionId,
          herb.herb_id,
          herb.dosage,
          herb.processing_method || null,
          herb.notes || null
        ]
      });
    });

    // 执行事务
    const results = await databaseService.executeTransaction(operations);
    if (!results || results.length < 3) {
      throw new Error('应用方剂失败');
    }

    // 获取更新后的处方
    return await getPrescriptionById(prescriptionId);
  } catch (error) {
    console.error('应用方剂失败:', error);
    throw error;
  }
}

/**
 * 保存处方为方剂模板
 * @param {number} prescriptionId - 处方ID
 * @param {string} formulaName - 方剂名称
 * @param {string} source - 方剂出处
 * @param {string} analysis - 方剂分析
 * @param {string} indications - 适应症
 * @param {string} contraindications - 禁忌症
 * @returns {Promise} - 返回创建的方剂
 */
async function savePrescriptionAsFormula(prescriptionId, formulaName, source = '', analysis = '', indications = '', contraindications = '') {
  if (!prescriptionId) {
    throw new Error('处方ID不能为空');
  }

  if (!formulaName) {
    throw new Error('方剂名称不能为空');
  }

  try {
    const result = await ipcRequest('savePrescriptionAsFormula', {
      prescriptionId,
      formula: {
        name: formulaName,
        source,
        analysis,
        indications,
        contraindications,
        is_custom: true
      }
    });
    return result;
  } catch (error) {
    console.error('保存处方为方剂模板失败:', error);
    throw error;
  }
}

/**
 * 导出处方为Word格式
 * @param {number} id - 处方ID
 * @param {string} filePath - 导出路径
 * @returns {Promise} - 返回导出结果
 */
async function exportPrescriptionToWord(id, filePath) {
  if (!id) {
    throw new Error('处方ID不能为空');
  }

  if (!filePath) {
    throw new Error('导出路径不能为空');
  }

  try {
    const result = await ipcRequest('exportPrescriptionToWord', {
      id,
      filePath
    });
    return result;
  } catch (error) {
    console.error('导出处方为Word失败:', error);
    throw error;
  }
}

export const prescriptionService = {
  createPrescription,
  getPrescriptions,
  getPrescriptionById,
  updatePrescription,
  deletePrescription,
  updatePrescriptionStatus,
  calculatePrescriptionTotal,
  applyFormulaToPrescription,
  savePrescriptionAsFormula,
  exportPrescriptionToWord
};