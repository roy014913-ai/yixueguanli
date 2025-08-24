import React, { useState, useEffect } from 'react';
import ChinesePrescription from './ChinesePrescription';
import WesternPrescription from './WesternPrescription';

/**
 * 处方模板管理组件
 * 功能：创建、编辑、删除和使用处方模板
 */
const PrescriptionTemplates = () => {
  // 状态管理
  const [templates, setTemplates] = useState([]); // 模板列表
  const [newTemplateName, setNewTemplateName] = useState(''); // 新模板名称
  const [newTemplateType, setNewTemplateType] = useState('chinese'); // 新模板类型
  const [selectedTemplate, setSelectedTemplate] = useState(null); // 选中的模板
  const [isCreating, setIsCreating] = useState(false); // 是否正在创建模板
  const [isLoading, setIsLoading] = useState(true); // 加载状态
  
  // 模拟加载模板数据
  useEffect(() => {
    // 实际应用中，这里应该是API调用
    const loadTemplates = async () => {
      try {
        // 模拟API延迟
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // 模拟模板数据
        const mockTemplates = [
          { id: 1, name: '感冒常用方', type: 'chinese', data: { /* 中药处方数据 */ } },
          { id: 2, name: '退烧药组合', type: 'western', data: { /* 西药处方数据 */ } },
          { id: 3, name: '高血压调理方', type: 'chinese', data: { /* 中药处方数据 */ } },
          { id: 4, name: '消炎药套餐', type: 'western', data: { /* 西药处方数据 */ } }
        ];
        
        setTemplates(mockTemplates);
        setIsLoading(false);
      } catch (error) {
        console.error('加载模板失败:', error);
        setIsLoading(false);
      }
    };
    
    loadTemplates();
  }, []);
  
  // 创建新模板
  const createTemplate = () => {
    if (!newTemplateName.trim()) {
      alert('请输入模板名称');
      return;
    }
    
    // 模拟创建模板
    const newTemplate = {
      id: Date.now(),
      name: newTemplateName,
      type: newTemplateType,
      data: newTemplateType === 'chinese' ?
        { formulaName: '', items: [] } : // 中药模板数据
        { items: [] } // 西药模板数据
    };
    
    setTemplates([...templates, newTemplate]);
    setNewTemplateName('');
    setIsCreating(false);
    alert('模板创建成功');
  };
  
  // 删除模板
  const deleteTemplate = (id) => {
    if (window.confirm('确定要删除这个模板吗？')) {
      setTemplates(templates.filter(template => template.id !== id));
      alert('模板删除成功');
    }
  };
  
  // 使用模板
  const useTemplate = (template) => {
    setSelectedTemplate(template);
    alert(`已选择模板: ${template.name}`);
    // 这里可以将模板数据传递给处方组件
  };
  
  return (
    <div className="prescription-templates">
      <h2>处方模板管理</h2>
      
      {/* 创建新模板按钮 */}
      <button onClick={() => setIsCreating(!isCreating)}>
        {isCreating ? '取消创建' : '创建新模板'}
      </button>
      
      {/* 创建新模板表单 */}
      {isCreating && (
        <div className="create-template-form">
          <h3>创建新模板</h3>
          <div>
            <label>
              模板名称:
              <input
                type="text"
                value={newTemplateName}
                onChange={(e) => setNewTemplateName(e.target.value)}
              />
            </label>
          </div>
          <div>
            <label>
              模板类型:
              <select value={newTemplateType} onChange={(e) => setNewTemplateType(e.target.value)}>
                <option value="chinese">中药处方</option>
                <option value="western">西药处方</option>
              </select>
            </label>
          </div>
          <button onClick={createTemplate}>保存模板</button>
        </div>
      )}
      
      {/* 模板列表 */}
      <div className="templates-list">
        <h3>模板列表</h3>
        {isLoading ? (
          <div>加载中...</div>
        ) : templates.length > 0 ? (
          <table>
            <thead>
              <tr>
                <th>模板名称</th>
                <th>模板类型</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {templates.map(template => (
                <tr key={template.id}>
                  <td>{template.name}</td>
                  <td>{template.type === 'chinese' ? '中药处方' : '西药处方'}</td>
                  <td>
                    <button onClick={() => useTemplate(template)}>使用</button>
                    <button onClick={() => deleteTemplate(template.id)}>删除</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div>暂无模板，请创建新模板</div>
        )}
      </div>
      
      {/* 选中的模板预览 */}
      {selectedTemplate && (
          <div className="template-preview">
          <h3>模板预览: {selectedTemplate.name}</h3>
          {selectedTemplate.type === 'chinese' ? (
            <ChinesePrescription />
          ) : (
            <WesternPrescription />
          )}
        </div>
      )}
    </div>
  );
};

export default PrescriptionTemplates;