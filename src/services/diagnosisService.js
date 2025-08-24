// src/services/diagnosisService.js
import { ipcRenderer } from 'electron';

export const diagnosisService = {
  /**
   * 添加自定义诊断
   * @param {Object} diagnosisData - 诊断数据
   * @param {string} diagnosisData.name - 诊断名称
   * @param {string} diagnosisData.type - 诊断类型 ('中医' 或 '西医')
   * @param {string} diagnosisData.description - 描述
   * @param {string} diagnosisData.icdCode - ICD编码 (选填)
   * @returns {Promise<Object>} 新增的诊断数据
   */
  async addCustomDiagnosis(diagnosisData) {
    try {
      const result = await ipcRenderer.invoke('db:execute', {
        query: `
          INSERT INTO diagnoses_catalog (name, type, description, icd_code, is_custom)
          VALUES (?, ?, ?, ?, 1)
        `,
        params: [
          diagnosisData.name,
          diagnosisData.type,
          diagnosisData.description || '',
          diagnosisData.icdCode || ''
        ]
      });

      return {
        success: true,
        data: {
          id: result.lastInsertId,
          ...diagnosisData,
          is_custom: 1
        }
      };
    } catch (error) {
      console.error('添加自定义诊断失败:', error);
      return {
        success: false,
        error: error.message
      };
    }
  },

  /**
   * 获取诊断列表
   * @param {string} type - 诊断类型 ('中医' 或 '西医'，可选)
   * @returns {Promise<Array>} 诊断列表
   */
  async getDiagnoses(type = '') {
    try {
      let query = 'SELECT * FROM diagnoses_catalog';
      const params = [];

      if (type) {
        query += ' WHERE type = ?';
        params.push(type);
      }

      query += ' ORDER BY name ASC';

      const result = await ipcRenderer.invoke('db:execute', {
        query,
        params
      });
      return result.rows;
    } catch (error) {
      console.error('获取诊断列表失败:', error);
      return [];
    }
  }
};