// src/services/formulaService.js
import { databaseService } from './database';

/**
 * 方剂数据验证函数
 * @param {Object} formulaData - 方剂数据
 * @returns {Object} 验证结果
 */
function validateFormulaData(formulaData) {
  const errors = {};

  // 验证方剂名称
  if (!formulaData.name || typeof formulaData.name !== 'string' || formulaData.name.trim() === '') {
    errors.name = '方剂名称不能为空';
  }

  // 验证出处
  if (formulaData.source && typeof formulaData.source !== 'string') {
    errors.source = '出处必须是字符串';
  }

  // 验证方解
  if (formulaData.analysis && typeof formulaData.analysis !== 'string') {
    errors.analysis = '方解必须是字符串';
  }

  // 验证主治
  if (formulaData.indications && typeof formulaData.indications !== 'string') {
    errors.indications = '主治必须是字符串';
  }

  // 验证禁忌
  if (formulaData.contraindications && typeof formulaData.contraindications !== 'string') {
    errors.contraindications = '禁忌必须是字符串';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * 方剂组成药材验证函数
 * @param {Array} herbComponents - 药材组成数组
 * @returns {Object} 验证结果
 */
function validateHerbComponents(herbComponents) {
  const errors = [];

  if (!Array.isArray(herbComponents)) {
    return {
      valid: false,
      errors: ['药材组成必须是数组']
    };
  }

  if (herbComponents.length === 0) {
    errors.push('方剂必须包含至少一种药材');
  }

  herbComponents.forEach((component, index) => {
    const componentErrors = {};

    if (!component.herb_id || typeof component.herb_id !== 'number') {
      componentErrors.herb_id = '药材ID必须是有效数字';
    }

    if (component.dosage === undefined || typeof component.dosage !== 'number' || component.dosage <= 0) {
      componentErrors.dosage = '剂量必须是大于0的数字';
    }

    if (component.unit && typeof component.unit !== 'string') {
      componentErrors.unit = '单位必须是字符串';
    }

    if (component.sequence !== undefined && typeof component.sequence !== 'number') {
      componentErrors.sequence = '顺序必须是数字';
    }

    if (Object.keys(componentErrors).length > 0) {
      errors.push({
        index,
        ...componentErrors
      });
    }
  });

  return {
    valid: errors.length === 0,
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

export const formulaService = {
  /**
   * 创建新方剂模板
   * @param {Object} formulaData - 方剂基本信息
   * @param {Array} herbComponents - 药材组成
   * @returns {Promise<Object>} 结果
   */
  async createFormula(formulaData, herbComponents) {
    // 验证方剂数据
    const formulaValidation = validateFormulaData(formulaData);
    if (!formulaValidation.valid) {
      return {
        success: false,
        error: '方剂数据验证失败',
        details: formulaValidation.errors
      };
    }

    // 验证药材组成
    const herbValidation = validateHerbComponents(herbComponents);
    if (!herbValidation.valid) {
      return {
        success: false,
        error: '药材组成验证失败',
        details: herbValidation.errors
      };
    }

    // 检查是否已存在同名方剂
    const existingCheck = await this.getFormulas({
      name: formulaData.name,
      limit: 1
    });
    if (existingCheck.success && existingCheck.data.length > 0) {
      return {
        success: false,
        error: '已存在同名方剂'
      };
    }

    // 开始事务
    return databaseService.executeTransaction(async (tx) => {
      // 插入方剂基本信息
      const fields = [];
      const placeholders = [];
      const values = [];

      for (const [key, value] of Object.entries(formulaData)) {
        fields.push(key);
        placeholders.push('?');
        values.push(value);
      }

      // 添加创建时间和更新时间
      fields.push('created_at', 'updated_at');
      placeholders.push('datetime(\'now\')', 'datetime(\'now\')');

      const formulaResult = await tx.execute(
        `INSERT INTO formulas (${fields.join(', ')}) VALUES (${placeholders.join(', ')})`,
        values
      );

      const formulaId = formulaResult.lastInsertRowid;

      // 插入药材组成
      for (const component of herbComponents) {
        await tx.execute(
          'INSERT INTO formula_herbs (formula_id, herb_id, dosage, unit, sequence) VALUES (?, ?, ?, ?, ?)',
          [formulaId, component.herb_id, component.dosage, component.unit || '', component.sequence || 0]
        );
      }

      // 获取插入的方剂信息
      const insertedFormula = await tx.query('SELECT * FROM formulas WHERE id = ?', [formulaId]);

      // 获取插入的药材组成
      const insertedHerbs = await tx.query('SELECT * FROM formula_herbs WHERE formula_id = ?', [formulaId]);

      return {
        success: true,
        data: {
          ...insertedFormula[0],
          herbs: insertedHerbs
        }
      };
    });
  },

  /**
   * 获取方剂列表
   * @param {Object} options - 搜索选项
   * @param {string} options.name - 按名称搜索
   * @param {number} options.page - 页码
   * @param {number} options.pageSize - 每页数量
   * @param {number} options.limit - 限制返回数量（用于快速查询）
   * @returns {Promise<Object>} 结果
   */
  async getFormulas(options = {}) {
    const { name, page = 1, pageSize = 20, limit } = options;
    const offset = (page - 1) * pageSize;

    let whereClause = '';
    const params = [];

    // 构建WHERE子句
    if (name) {
      whereClause += whereClause ? ' AND ' : ' WHERE ';
      whereClause += 'name LIKE ?';
      params.push(`%${name}%`);
    }

    // 构建LIMIT子句
    let limitClause = '';
    if (limit) {
      limitClause = ' LIMIT ?';
      params.push(limit);
    } else {
      limitClause = ' LIMIT ? OFFSET ?';
      params.push(pageSize, offset);
    }

    // 查询方剂列表
    const formulasResult = await executeQuery(
      `SELECT * FROM formulas ${whereClause} ORDER BY created_at DESC${limitClause}`,
      params
    );

    if (!formulasResult.success) {
      return formulasResult;
    }

    if (limit) {
      // 不需要分页信息
      return formulasResult;
    }

    // 查询总记录数
    const countResult = await executeQuery(
      `SELECT COUNT(*) as total FROM formulas ${whereClause}`,
      params.slice(0, -2) // 移除limit和offset参数
    );

    if (!countResult.success) {
      return countResult;
    }

    return {
      success: true,
      data: {
        formulas: formulasResult.data,
        total: countResult.data[0].total,
        page,
        pageSize,
        totalPages: Math.ceil(countResult.data[0].total / pageSize)
      }
    };
  },

  /**
   * 获取方剂详情
   * @param {number} id - 方剂ID
   * @returns {Promise<Object>} 结果
   */
  async getFormulaById(id) {
    if (!id || typeof id !== 'number') {
      return {
        success: false,
        error: '无效的方剂ID'
      };
    }

    // 查询方剂基本信息
    const formulaResult = await executeQuery(
      'SELECT * FROM formulas WHERE id = ?',
      [id]
    );

    if (!formulaResult.success || formulaResult.data.length === 0) {
      return {
        success: false,
        error: '找不到该方剂'
      };
    }

    const formula = formulaResult.data[0];

    // 查询方剂药材组成
    const herbsResult = await executeQuery(
      'SELECT * FROM formula_herbs WHERE formula_id = ? ORDER BY sequence ASC',
      [id]
    );

    if (herbsResult.success) {
      formula.herbs = herbsResult.data;
    }

    return {
      success: true,
      data: formula
    };
  },

  /**
   * 更新方剂
   * @param {number} id - 方剂ID
   * @param {Object} updates - 更新的方剂信息
   * @param {Array} herbComponents - 更新的药材组成
   * @returns {Promise<Object>} 结果
   */
  async updateFormula(id, updates, herbComponents) {
    if (!id || typeof id !== 'number') {
      return {
        success: false,
        error: '无效的方剂ID'
      };
    }

    // 验证更新的方剂数据
    if (updates) {
      const formulaValidation = validateFormulaData(updates);
      if (!formulaValidation.valid) {
        return {
          success: false,
          error: '方剂数据验证失败',
          details: formulaValidation.errors
        };
      }
    }

    // 验证药材组成（如果提供）
    if (herbComponents !== undefined) {
      const herbValidation = validateHerbComponents(herbComponents);
      if (!herbValidation.valid) {
        return {
          success: false,
          error: '药材组成验证失败',
          details: herbValidation.errors
        };
      }
    }

    // 开始事务
    return databaseService.executeTransaction(async (tx) => {
      // 检查方剂是否存在
      const formulaExists = await tx.query('SELECT id FROM formulas WHERE id = ?', [id]);
      if (formulaExists.length === 0) {
        throw new Error('找不到该方剂');
      }

      // 更新方剂基本信息
      if (updates) {
        const setClause = [];
        const params = [];

        for (const [key, value] of Object.entries(updates)) {
          setClause.push(`${key} = ?`);
          params.push(value);
        }

        // 添加更新时间
        setClause.push('updated_at = datetime(\'now\')');

        await tx.execute(
          `UPDATE formulas SET ${setClause.join(', ')} WHERE id = ?`,
          [...params, id]
        );
      }

      // 更新药材组成（如果提供）
      if (herbComponents !== undefined) {
        // 删除旧的药材组成
        await tx.execute('DELETE FROM formula_herbs WHERE formula_id = ?', [id]);

        // 插入新的药材组成
        for (const component of herbComponents) {
          await tx.execute(
            'INSERT INTO formula_herbs (formula_id, herb_id, dosage, unit, sequence) VALUES (?, ?, ?, ?, ?)',
            [id, component.herb_id, component.dosage, component.unit || '', component.sequence || 0]
          );
        }
      }

      // 获取更新后的方剂信息
      return this.getFormulaById(id);
    });
  },

  /**
   * 删除方剂
   * @param {number} id - 方剂ID
   * @returns {Promise<Object>} 结果
   */
  async deleteFormula(id) {
    if (!id || typeof id !== 'number') {
      return {
        success: false,
        error: '无效的方剂ID'
      };
    }

    // 开始事务
    return databaseService.executeTransaction(async (tx) => {
      // 检查方剂是否存在
      const formulaExists = await tx.query('SELECT id FROM formulas WHERE id = ?', [id]);
      if (formulaExists.length === 0) {
        throw new Error('找不到该方剂');
      }

      // 检查是否被处方使用
      const usageCheck = await tx.query(
        'SELECT p.id, p.created_at FROM prescriptions p
        JOIN prescription_herbs ph ON p.id = ph.prescription_id
        WHERE ph.formula_id = ? LIMIT 1',
        [id]
      );

      if (usageCheck.length > 0) {
        throw new Error('该方剂已被处方使用，无法删除');
      }

      // 删除药材组成
      await tx.execute('DELETE FROM formula_herbs WHERE formula_id = ?', [id]);

      // 删除方剂
      await tx.execute('DELETE FROM formulas WHERE id = ?', [id]);

      return {
        success: true,
        message: '方剂删除成功'
      };
    });
  },

  /**
   * 将方剂应用到处方
   * @param {number} formulaId - 方剂ID
   * @param {number} prescriptionId - 处方ID
   * @param {number} doseCount - 剂数
   * @returns {Promise<Object>} 结果
   */
  async applyFormulaToPrescription(formulaId, prescriptionId, doseCount = 1) {
    if (!formulaId || typeof formulaId !== 'number') {
      return {
        success: false,
        error: '无效的方剂ID'
      };
    }

    if (!prescriptionId || typeof prescriptionId !== 'number') {
      return {
        success: false,
        error: '无效的处方ID'
      };
    }

    if (typeof doseCount !== 'number' || doseCount <= 0) {
      return {
        success: false,
        error: '剂数必须是大于0的数字'
      };
    }

    // 开始事务
    return databaseService.executeTransaction(async (tx) => {
      // 检查方剂是否存在
      const formulaResult = await tx.query('SELECT * FROM formulas WHERE id = ?', [formulaId]);
      if (formulaResult.length === 0) {
        throw new Error('找不到该方剂');
      }

      const formula = formulaResult[0];

      // 检查处方是否存在
      const prescriptionResult = await tx.query('SELECT * FROM prescriptions WHERE id = ?', [prescriptionId]);
      if (prescriptionResult.length === 0) {
        throw new Error('找不到该处方');
      }

      const prescription = prescriptionResult[0];

      // 确保处方类型为中药
      if (prescription.type !== '中药') {
        throw new Error('只能将方剂应用到中药处方');
      }

      // 更新处方信息（设置方剂ID和剂数）
      await tx.execute(
        'UPDATE prescriptions SET formula_id = ?, dose_count = ?, updated_at = datetime(\'now\') WHERE id = ?',
        [formulaId, doseCount, prescriptionId]
      );

      // 删除处方原有的药材
      await tx.execute('DELETE FROM prescription_herbs WHERE prescription_id = ?', [prescriptionId]);

      // 获取方剂的药材组成
      const formulaHerbs = await tx.query('SELECT * FROM formula_herbs WHERE formula_id = ? ORDER BY sequence ASC', [formulaId]);

      // 将方剂药材添加到处方
      for (const herb of formulaHerbs) {
        await tx.execute(
          'INSERT INTO prescription_herbs (prescription_id, herb_id, dosage, unit, sequence, formula_id) VALUES (?, ?, ?, ?, ?, ?)',
          [
            prescriptionId,
            herb.herb_id,
            herb.dosage,
            herb.unit,
            herb.sequence,
            formulaId
          ]
        );
      }

      // 返回更新后的处方信息
      const updatedPrescription = await tx.query('SELECT * FROM prescriptions WHERE id = ?', [prescriptionId]);

      // 获取处方药材
      const prescriptionHerbs = await tx.query('SELECT * FROM prescription_herbs WHERE prescription_id = ? ORDER BY sequence ASC', [prescriptionId]);

      return {
        success: true,
        data: {
          ...updatedPrescription[0],
          herbs: prescriptionHerbs
        }
      };
    });
  }
};