import React, { useState, useEffect } from 'react';

/**
 * 药品选择器组件
 * 功能：提供药品搜索和添加功能，支持中药和西药
 */
const MedicineSelector = ({ type = 'herb', onAdd }) => {
  // 状态管理
  const [medicines, setMedicines] = useState([]); // 药品列表
  const [searchTerm, setSearchTerm] = useState(''); // 搜索词
  const [filteredMedicines, setFilteredMedicines] = useState([]); // 过滤后的药品
  const [selectedMedicine, setSelectedMedicine] = useState(null); // 选中的药品
  const [dosage, setDosage] = useState(''); // 剂量
  const [unit, setUnit] = useState(type === 'herb' ? 'g' : '片'); // 单位
  const [usage, setUsage] = useState(''); // 用法（西药）
  const [isLoading, setIsLoading] = useState(true); // 加载状态
  
  // 单位选项
  const unitOptions = type === 'herb' ? ['g', 'kg', 'mg'] : ['片', '粒', '瓶', '盒'];
  
  // 模拟加载药品数据
  useEffect(() => {
    // 实际应用中，这里应该是API调用
    const loadMedicines = async () => {
      try {
        // 模拟API延迟
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // 模拟药品数据
        let mockMedicines = [];
        
        if (type === 'herb') {
          // 中药数据
          mockMedicines = [
            { id: 1, name: '桂枝', properties: '辛、甘，温', meridians: '归心、肺、膀胱经' },
            { id: 2, name: '白芍', properties: '苦、酸，微寒', meridians: '归肝、脾经' },
            { id: 3, name: '甘草', properties: '甘，平', meridians: '归心、肺、脾、胃经' },
            { id: 4, name: '麻黄', properties: '辛、微苦，温', meridians: '归肺、膀胱经' },
            { id: 5, name: '杏仁', properties: '苦，微温', meridians: '归肺、大肠经' }
          ];
        } else {
          // 西药数据
          mockMedicines = [
            { id: 1, name: '阿莫西林胶囊', specification: '0.25g*24粒', manufacturer: '珠海联邦制药' },
            { id: 2, name: '布洛芬缓释胶囊', specification: '0.3g*20粒', manufacturer: '中美天津史克制药' },
            { id: 3, name: '维生素C片', specification: '100mg*30片', manufacturer: '拜耳医药保健' },
            { id: 4, name: '罗红霉素胶囊', specification: '0.15g*12粒', manufacturer: '扬子江药业' },
            { id: 5, name: '对乙酰氨基酚片', specification: '0.5g*12片', manufacturer: '西南药业' }
          ];
        }
        
        setMedicines(mockMedicines);
        setFilteredMedicines(mockMedicines);
        setIsLoading(false);
      } catch (error) {
        console.error('加载药品失败:', error);
        setIsLoading(false);
      }
    };
    
    loadMedicines();
  }, [type]);
  
  // 处理搜索
  useEffect(() => {
    if (!searchTerm) {
      setFilteredMedicines(medicines);
    } else {
      const filtered = medicines.filter(medicine =>
        medicine.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredMedicines(filtered);
    }
  }, [searchTerm, medicines]);
  
  // 处理选择药品
  const handleSelect = (medicine) => {
    setSelectedMedicine(medicine);
  };
  
  // 处理添加
  const handleAdd = () => {
    if (!selectedMedicine || !dosage) {
      alert('请选择药品并输入剂量');
      return;
    }
    
    if (onAdd) {
      onAdd(selectedMedicine, Number(dosage), unit, usage);
    }
    
    // 重置表单
    setSelectedMedicine(null);
    setDosage('');
    setUsage('');
  };
  
  return (
    <div className="medicine-selector">
      {/* 搜索框 */}
      <div className="search-container">
        <input
          type="text"
          placeholder={`搜索${type === 'herb' ? '中药' : '西药'}...`}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>
      
      {/* 药品列表 */}
      <div className="medicine-list">
        {isLoading ? (
          <div>加载中...</div>
        ) : filteredMedicines.length > 0 ? (
          <ul>
            {filteredMedicines.map(medicine => (
              <li
                key={medicine.id}
                onClick={() => handleSelect(medicine)}
                className={`medicine-item ${selectedMedicine?.id === medicine.id ? 'selected' : ''}`}
              >
                {medicine.name}
                {type !== 'herb' && <span className="specification">({medicine.specification})</span>}
              </li>
            ))}
          </ul>
        ) : (
          <div>未找到匹配的{type === 'herb' ? '中药' : '西药'}</div>
        )}
      </div>
      
      {/* 选中的药品信息 */}
      {selectedMedicine && (
        <div className="selected-medicine">
          <h4>已选{type === 'herb' ? '中药' : '西药'}:</h4>
          <div className="medicine-info">
            <p><strong>名称:</strong> {selectedMedicine.name}</p>
            {type === 'herb' ? (
              <>
                <p><strong>性味:</strong> {selectedMedicine.properties}</p>
                <p><strong>归经:</strong> {selectedMedicine.meridians}</p>
              </>
            ) : (
              <>
                <p><strong>规格:</strong> {selectedMedicine.specification}</p>
                <p><strong>生产厂家:</strong> {selectedMedicine.manufacturer}</p>
              </>
            )}
          </div>
          
          {/* 剂量和单位 */}
          <div className="dosage-container">
            <label>
              剂量:
              <input
                type="number"
                value={dosage}
                onChange={(e) => setDosage(e.target.value)}
                step={type === 'herb' ? 0.5 : 1}
              />
            </label>
            <label>
              单位:
              <select value={unit} onChange={(e) => setUnit(e.target.value)}>
                {unitOptions.map((u, index) => (
                  <option key={index} value={u}>{u}</option>
                ))}
              </select>
            </label>
          </div>
          
          {/* 用法（西药） */}
          {type !== 'herb' && (
            <div className="usage-container">
              <label>
                用法:
                <input
                  type="text"
                  value={usage}
                  onChange={(e) => setUsage(e.target.value)}
                  placeholder="如：一日三次，一次一片"
                />
              </label>
            </div>
          )}
          
          {/* 添加按钮 */}
          <button onClick={handleAdd}>添加到处方</button>
        </div>
      )}
    </div>
  );
};

export default MedicineSelector;