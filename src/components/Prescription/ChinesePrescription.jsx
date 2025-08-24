import React, { useState, useEffect } from 'react';
import { Button, message } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import MedicineSelector from './MedicineSelector';
import FormulaSelectionModal from '../Formula/FormulaSelectionModal';
import { formulaService } from '../../services/formulaService';

/**
 * 中药处方组件
 * 功能：创建和管理中药处方，包括方剂选择、药材添加、剂量计算等
 */
const ChinesePrescription = () => {
  // 处方数据状态
  const [prescription, setPrescription] = useState({
    id: null,
    recordId: null,
    formulaId: null,
    formulaName: '',
    items: [], // 药材列表
    doseCount: 1, // 剂数
    usageInstructions: '' // 用法说明
  });
  
  // 选择方剂时更新处方
  const handleFormulaSelect = (formula) => {
    setPrescription(prev => ({
      ...prev,
      formulaId: formula.id,
      formulaName: formula.name,
      items: formula.herbs || []
    }));
  };
  
  // 添加药材到处方
  const addHerb = (herb, dosage, unit = 'g') => {
    setPrescription(prev => ({
      ...prev,
      items: [...prev.items, { herb, dosage, unit }]
    }));
  };
  
  // 移除药材
  const removeHerb = (index) => {
    setPrescription(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }));
  };
  
  // 更新药材剂量
  const updateDosage = (index, newDosage) => {
    setPrescription(prev => ({
      ...prev,
      items: prev.items.map((item, i) =>
        i === index ? { ...item, dosage: newDosage } : item
      )
    }));
  };
  
  // 计算每剂总重量
  const calculateTotalWeight = () => {
    return prescription.items.reduce((total, item) => total + Number(item.dosage), 0);
  };
  
  // 保存处方
  const savePrescription = () => {
    // 实现保存处方逻辑
    console.log('保存中药处方:', prescription);
    // 可以添加API调用等
  };
  
  return (
    <div className="chinese-prescription">
      <h2>中药处方</h2>
      
      {/* 方剂选择 */}
      <div className="formula-selection">
        <label>方剂选择:</label>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={openFormulaModal}
        >
          从方剂模板选择
        </Button>
        {prescription.formulaName && (
          <div className="selected-formula" style={{ marginTop: 8 }}>
            <strong>已选择方剂:</strong> {prescription.formulaName}
          </div>
        )}
      </div>

      {/* 方剂选择模态框 */}
      <FormulaSelectionModal
        visible={formulaModalVisible}
        onCancel={closeFormulaModal}
        onSelect={handleFormulaSelect}
      />
      
      {/* 手动添加药材 */}
      <div className="herb-addition">
        <label>添加药材:</label>
        <MedicineSelector type="herb" onAdd={addHerb} />
      </div>
      
      {/* 药材列表 */}
      <div className="herb-list">
        <h3>药材清单</h3>
        <table>
          <thead>
            <tr>
              <th>药材名称</th>
              <th>剂量</th>
              <th>单位</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {prescription.items.map((item, index) => (
              <tr key={index}>
                <td>{item.herb?.name || '未知药材'}</td>
                <td>
                  <input
                    type="number"
                    value={item.dosage}
                    onChange={(e) => updateDosage(index, e.target.value)}
                  />
                </td>
                <td>{item.unit}</td>
                <td>
                  <button onClick={() => removeHerb(index)}>移除</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      {/* 处方信息 */}
      <div className="prescription-info">
        <div>
          <label>剂数:</label>
          <input
            type="number"
            value={prescription.doseCount}
            onChange={(e) => setPrescription({...prescription, doseCount: e.target.value})}
          />
        </div>
        <div>
          <label>每剂总重量:</label>
          <span>{calculateTotalWeight()} g</span>
        </div>
        <div>
          <label>用法说明:</label>
          <textarea
            value={prescription.usageInstructions}
            onChange={(e) => setPrescription({...prescription, usageInstructions: e.target.value})}
          />
        </div>
      </div>
      
      {/* 操作按钮 */}
      <div className="actions">
        <button onClick={savePrescription}>保存处方</button>
        <button>打印处方</button>
      </div>
    </div>
  );
};

export default ChinesePrescription;