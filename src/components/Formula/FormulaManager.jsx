// src/components/Formula/FormulaManager.jsx
import React, { useState, useEffect } from 'react';
import { Table, Input, Button, Space, message, Tooltip } from 'antd';
import { PlusOutlined, SearchOutlined, EditOutlined, DeleteOutlined, InfoOutlined } from '@ant-design/icons';
import { formulaService } from '../../services/formulaService';
import FormulaEditorModal from './FormulaEditorModal';
import FormulaCard from './FormulaCard';

const { Search } = Input;

const FormulaManager = () => {
  const [formulas, setFormulas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [isEditorModalOpen, setIsEditorModalOpen] = useState(false);
  const [currentFormula, setCurrentFormula] = useState(null);
  const [isViewMode, setIsViewMode] = useState(false);
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0
  });

  // 获取方剂列表
  const fetchFormulas = async () => {
    setLoading(true);
    try {
      const result = await formulaService.getFormulas({
        name: searchKeyword,
        page: pagination.current,
        pageSize: pagination.pageSize
      });

      if (result.success) {
        setFormulas(result.data.items || []);
        setPagination(prev => ({
          ...prev,
          total: result.data.total || 0
        }));
      } else {
        message.error(`获取方剂列表失败: ${result.error}`);
      }
    } catch (error) {
      message.error(`获取方剂列表异常: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // 初始加载和分页变化时重新加载
  useEffect(() => {
    fetchFormulas();
  }, [pagination.current, pagination.pageSize]);

  // 搜索功能
  const handleSearch = () => {
    setPagination(prev => ({
      ...prev,
      current: 1
    }));
    fetchFormulas();
  };

  // 新建方剂
  const handleCreateFormula = () => {
    setCurrentFormula(null);
    setIsViewMode(false);
    setIsEditorModalOpen(true);
  };

  // 编辑方剂
  const handleEditFormula = (formula) => {
    setCurrentFormula(formula);
    setIsViewMode(false);
    setIsEditorModalOpen(true);
  };

  // 查看方剂详情
  const handleViewFormula = (formula) => {
    setCurrentFormula(formula);
    setIsViewMode(true);
    setIsEditorModalOpen(true);
  };

  // 删除方剂
  const handleDeleteFormula = async (id) => {
    try {
      const result = await formulaService.deleteFormula(id);
      if (result.success) {
        message.success('方剂删除成功');
        fetchFormulas();
      } else {
        message.error(`方剂删除失败: ${result.error}`);
      }
    } catch (error) {
      message.error(`方剂删除异常: ${error.message}`);
    }
  };

  // 方剂创建/更新成功后刷新列表
  const handleFormulaSaved = () => {
    setIsEditorModalOpen(false);
    fetchFormulas();
  };

  // 表格列定义
  const columns = [
    {
      title: '方剂名称',
      dataIndex: 'name',
      key: 'name',
      sorter: (a, b) => a.name.localeCompare(b.name),
      render: (text, record) => (
        <a onClick={() => handleViewFormula(record)}>{text}</a>
      )
    },
    {
      title: '出处',
      dataIndex: 'source',
      key: 'source'
    },
    {
      title: '药材数量',
      dataIndex: 'herbCount',
      key: 'herbCount',
      sorter: (a, b) => a.herbCount - b.herbCount
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      sorter: (a, b) => new Date(a.created_at) - new Date(b.created_at)
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space size="middle">
          <Tooltip title="查看详情">
            <Button type="primary" icon={<InfoOutlined />} onClick={() => handleViewFormula(record)} />
          </Tooltip>
          <Tooltip title="编辑">
            <Button type="default" icon={<EditOutlined />} onClick={() => handleEditFormula(record)} />
          </Tooltip>
          <Tooltip title="删除">
            <Button type="danger" icon={<DeleteOutlined />} onClick={() => handleDeleteFormula(record.id)} />
          </Tooltip>
        </Space>
      )
    }
  ];

  return (
    <div className="formula-manager-container">
      <div className="header-actions">
        <Space size="middle">
          <Search
            placeholder="搜索方剂名称"
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            onPressEnter={handleSearch}
            style={{ width: 240 }}
          />
          <Button
            type="primary"
            icon={<SearchOutlined />}
            onClick={handleSearch}
          >
            搜索
          </Button>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={handleCreateFormula}
          >
            新建方剂
          </Button>
        </Space>
      </div>

      <div className="formula-table-container">
        <Table
          columns={columns}
          dataSource={formulas}
          loading={loading}
          pagination={pagination}
          onChange={(newPagination) => setPagination(newPagination)}
          rowKey="id"
          bordered
        />
      </div>

      {/* 方剂编辑/查看模态框 */}
      {isEditorModalOpen && (
        <FormulaEditorModal
          visible={isEditorModalOpen}
          onCancel={() => setIsEditorModalOpen(false)}
          onSave={handleFormulaSaved}
          formula={currentFormula}
          isViewMode={isViewMode}
        />
      )}
    </div>
  );
};

export default FormulaManager;