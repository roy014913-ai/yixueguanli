import React, { useState } from 'react';
import MedicineSelector from './MedicineSelector';

/**
 * 西药处方组件
 * 功能：创建和管理西药处方，包括药品选择、规格、数量、用法等
 */
const WesternPrescription = () => {
  // 处方数据状态
  const [prescription, setPrescription] = useState({
    id: null,
    recordId: null,
    items: [], // 药品列表
    usageInstructions: '', // 用法说明
    days: 1 // 用药天数
  });
  
  // 添加药品到处方
  const addMedicine = (medicine, quantity, unit = '片', usage = '') => {
    setPrescription(prev => ({
      ...prev,
      items: [...prev.items, {
        medicine,
        quantity,
        unit,
        usage,
        specification: medicine.specification || ''
      }]
    }));
  };
  
  // 移除药品
  const removeMedicine = (index) => {
    setPrescription(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }));
  };
  
  // 更新药品数量
  const updateQuantity = (index, newQuantity) => {
    setPrescription(prev => ({
      ...prev,
      items: prev.items.map((item, i) =>
        i === index ? { ...item, quantity: newQuantity } : item
      )
    }));
  };
  
  // 更新用药天数
  const updateDays = (e) => {
    setPrescription(prev => ({
      ...prev,
      days: e.target.value
    }));
  };
  
  // 保存处方
  const savePrescription = () => {
    // 实现保存处方逻辑
    console.log('保存西药处方:', prescription);
    // 可以添加API调用等
  };
  
  return (
    <div className="western-prescription">
      <h2>西药处方</h2>
      
      {/* 添加药品 */}
      <div className="medicine-addition">
        <label>添加药品:</label>
        <MedicineSelector type="western" onAdd={addMedicine} />
      </div>
      
      {/* 药品列表 */}
      <div className="medicine-list">
        <h3>药品清单</h3>
        <table>
          <thead>
            <tr>
              <th>药品名称</th>
              <th>规格</th>
              <th>数量</th>
              <th>单位</th>
              <th>用法</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {prescription.items.map((item, index) => (
              <tr key={index}>
                <td>{item.medicine?.name || '未知药品'}</td>
                <td>{item.specification}</td>
                <td>
                  <input
                    type="number"
                    value={item.quantity}
                    onChange={(e) => updateQuantity(index, e.target.value)}
                  />
                </td>
                <td>{item.unit}</td>
                <td>{item.usage}</td>
                <td>
                  <button onClick={() => removeMedicine(index)}>移除</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      {/* 处方信息 */}
      <div className="prescription-info">
        <div>
          <label>用药天数:</label>
          <input
            type="number"
            value={prescription.days}
            onChange={updateDays}
          />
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

export default WesternPrescription;