import React, { useState, useEffect } from 'react';

/**
 * 方剂选择器组件
 * 功能：提供方剂搜索和选择功能，支持模糊搜索
 */
const FormulaSelector = ({ onSelect }) => {
  // 状态管理
  const [formulas, setFormulas] = useState([]); // 方剂列表
  const [searchTerm, setSearchTerm] = useState(''); // 搜索词
  const [filteredFormulas, setFilteredFormulas] = useState([]); // 过滤后的方剂
  const [isLoading, setIsLoading] = useState(true); // 加载状态
  
  // 模拟加载方剂数据
  useEffect(() => {
    // 实际应用中，这里应该是API调用
    const loadFormulas = async () => {
      try {
        // 模拟API延迟
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // 模拟方剂数据
        const mockFormulas = [
          { id: 1, name: '桂枝汤', herbs: [/* 药材数据 */] },
          { id: 2, name: '麻黄汤', herbs: [/* 药材数据 */] },
          { id: 3, name: '银翘散', herbs: [/* 药材数据 */] },
          { id: 4, name: '白虎汤', herbs: [/* 药材数据 */] },
          { id: 5, name: '四物汤', herbs: [/* 药材数据 */] }
        ];
        
        setFormulas(mockFormulas);
        setFilteredFormulas(mockFormulas);
        setIsLoading(false);
      } catch (error) {
        console.error('加载方剂失败:', error);
        setIsLoading(false);
      }
    };
    
    loadFormulas();
  }, []);
  
  // 处理搜索
  useEffect(() => {
    if (!searchTerm) {
      setFilteredFormulas(formulas);
    } else {
      const filtered = formulas.filter(formula =>
        formula.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredFormulas(filtered);
    }
  }, [searchTerm, formulas]);
  
  // 处理选择方剂
  const handleSelect = (formula) => {
    if (onSelect) {
      onSelect(formula);
    }
  };
  
  return (
    <div className="formula-selector">
      {/* 搜索框 */}
      <div className="search-container">
        <input
          type="text"
          placeholder="搜索方剂..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>
      
      {/* 方剂列表 */}
      <div className="formula-list">
        {isLoading ? (
          <div>加载中...</div>
        ) : filteredFormulas.length > 0 ? (
          <ul>
            {filteredFormulas.map(formula => (
              <li
                key={formula.id}
                onClick={() => handleSelect(formula)}
                className="formula-item"
              >
                {formula.name}
              </li>
            ))}
          </ul>
        ) : (
          <div>未找到匹配的方剂</div>
        )}
      </div>
    </div>
  );
};

export default FormulaSelector;