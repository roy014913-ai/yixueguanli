// src/components/Formula/FormulaSelectionModal.jsx
import React, { useState, useEffect } from 'react';
import { Modal, Button, Input, Form, Row, Col, message } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { formulaService } from '../../services/formulaService';
import FormulaCard from './FormulaCard';

const FormulaSelectionModal = ({ visible, onCancel, onSelect }) => {
  const [form] = Form.useForm();
  const [formulas, setFormulas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedFormula, setSelectedFormula] = useState(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 12;

  // 搜索方剂
  const searchFormulas = async () => {
    try {
      const values = await form.validateFields();
      const keyword = values.keyword || '';

      setLoading(true);
      const result = await formulaService.getFormulas({
        keyword,
        page,
        pageSize
      });

      if (result.success) {
        setFormulas(result.data || []);
        setTotal(result.total || 0);
      } else {
        message.error(`获取方剂列表失败: ${result.error}`);
        setFormulas([]);
        setTotal(0);
      }
    } catch (error) {
      message.error(`搜索方剂异常: ${error.message}`);
      setFormulas([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  // 初始化加载方剂列表
  useEffect(() => {
    if (visible) {
      searchFormulas();
    }
  }, [visible, page]);

  // 处理方剂选择
  const handleFormulaSelect = (formula) => {
    setSelectedFormula(formula);
  };

  // 确认选择
  const handleConfirmSelect = () => {
    if (!selectedFormula) {
      message.warning('请先选择一个方剂');
      return;
    }

    onSelect(selectedFormula);
    onCancel();
  };

  // 翻页
  const handlePageChange = (newPage) => {
    setPage(newPage);
  };

  return (
    <Modal
      title="选择方剂模板"
      visible={visible}
      onCancel={onCancel}
      footer={[
        <Button key="cancel" onClick={onCancel}>取消</Button>,
        <Button
          key="confirm"
          type="primary"
          onClick={handleConfirmSelect}
          loading={loading}
        >
          确认选择
        </Button>
      ]}
      width={1000}
      destroyOnClose
    >
      {/* 搜索框 */}
      <Form form={form} layout="inline" style={{ marginBottom: 16 }}>
        <Form.Item name="keyword">
          <Input
            prefix={<SearchOutlined />}
            placeholder="搜索方剂名称"
            style={{ width: 250 }}
          />
        </Form.Item>
        <Form.Item>
          <Button type="primary" onClick={searchFormulas} loading={loading}>
            搜索
          </Button>
        </Form.Item>
      </Form>

      {/* 方剂列表 */}
      <div className="formula-list">
        {formulas.length > 0 ? (
          <Row gutter={[16, 16]}>
            {formulas.map((formula) => (
              <Col key={formula.id} xs={24} sm={12} md={8} lg={6} xl={6}>
                <FormulaCard
                  formula={formula}
                  onClick={() => handleFormulaSelect(formula)}
                  onSelect={() => handleFormulaSelect(formula)}
                  isSelected={selectedFormula && selectedFormula.id === formula.id}
                />
              </Col>
            ))}
          </Row>
        ) : (
          <div style={{ textAlign: 'center', padding: 40 }}>
            {loading ? '加载中...' : '没有找到匹配的方剂'}
          </div>
        )}
      </div>

      {/* 分页控制 */}
      <div className="pagination" style={{ marginTop: 16, textAlign: 'right' }}>
        <Button
          disabled={page === 1 || loading}
          onClick={() => handlePageChange(page - 1)}
        >
          上一页
        </Button>
        <span style={{ margin: '0 12px' }}>
          第 {page} 页 / 共 {Math.ceil(total / pageSize)} 页
        </span>
        <Button
          disabled={page >= Math.ceil(total / pageSize) || loading}
          onClick={() => handlePageChange(page + 1)}
        >
          下一页
        </Button>
      </div>
    </Modal>
  );
};

export default FormulaSelectionModal;