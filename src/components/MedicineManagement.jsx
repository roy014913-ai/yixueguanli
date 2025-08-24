// src/components/MedicineManagement.jsx
import React, { useState, useEffect } from 'react';
import {
  Table,
  Button,
  Modal,
  Form,
  Input,
  TextArea,
  message,
  Row,
  Col,
  InputSearch
} from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { medicineService } from '../services/medicineService';

const MedicineManagement = () => {
  const [herbs, setHerbs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [form] = Form.useForm();
  const [searchText, setSearchText] = useState('');
  const [filteredHerbs, setFilteredHerbs] = useState([]);

  // 获取中药材列表
  const fetchHerbs = async () => {
    setLoading(true);
    try {
      const data = await medicineService.getHerbs();
      setHerbs(data);
      setFilteredHerbs(data);
    } catch (error) {
      message.error('获取中药材列表失败');
      console.error('获取中药材列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  // 搜索过滤
  const handleSearch = (value) => {
    setSearchText(value);
    if (value) {
      const filtered = herbs.filter(herb =>
        herb.name.toLowerCase().includes(value.toLowerCase()) ||
        herb.effects.toLowerCase().includes(value.toLowerCase()) ||
        herb.indications.toLowerCase().includes(value.toLowerCase())
      );
      setFilteredHerbs(filtered);
    } else {
      setFilteredHerbs(herbs);
    }
  };

  // 显示新增中药材模态框
  const showModal = () => {
    form.resetFields();
    setIsModalVisible(true);
  };

  // 关闭模态框
  const handleCancel = () => {
    setIsModalVisible(false);
  };

  // 提交表单
  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const result = await medicineService.addCustomHerb(values);
      if (result.success) {
        message.success('新增中药材成功');
        setIsModalVisible(false);
        fetchHerbs(); // 刷新列表
      } else {
        message.error(result.error || '新增中药材失败');
      }
    } catch (error) {
      message.error('表单验证失败，请检查输入');
      console.error('表单验证失败:', error);
    }
  };

  // 初始化获取数据
  useEffect(() => {
    fetchHerbs();
  }, []);

  // 列定义
  const columns = [
    {
      title: '中药名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '性味归经',
      dataIndex: 'properties',
      key: 'properties',
    },
    {
      title: '功效',
      dataIndex: 'effects',
      key: 'effects',
    },
    {
      title: '主治',
      dataIndex: 'indications',
      key: 'indications',
    },
    {
      title: '用法用量',
      dataIndex: 'dosage',
      key: 'dosage',
    },
    {
      title: '禁忌',
      dataIndex: 'contraindications',
      key: 'contraindications',
    },
    {
      title: '类型',
      dataIndex: 'is_custom',
      key: 'type',
      render: (isCustom) => (isCustom ? '自定义' : '系统内置'),
    },
  ];

  return (
    <div className="medicine-management-container" style={{ padding: '24px' }}>
      <h2>药品管理</h2>

      {/* 搜索和筛选区域 */}
      <Row gutter={[16, 16]} style={{ marginBottom: '16px' }}>
        <Col flex="auto">
          <InputSearch
            placeholder="搜索中药材..."
            value={searchText}
            onChange={handleSearch}
            style={{ width: '100%' }}
          />
        </Col>
        <Col>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={showModal}
            style={{ backgroundColor: '#165DFF' }}
          >
            新增中药材
          </Button>
        </Col>
      </Row>

      {/* 中药材列表 */}
      <Table
        columns={columns}
        dataSource={filteredHerbs}
        rowKey="id"
        loading={loading}
        pagination={{ pageSize: 10 }}
        style={{ marginTop: '16px' }}
      />

      {/* 新增中药材模态框 */}
      <Modal
        title="新增中药材"
        visible={isModalVisible}
        onCancel={handleCancel}
        footer={[
          <Button key="cancel" onClick={handleCancel}>
            取消
          </Button>,
          <Button
            key="submit"
            type="primary"
            onClick={handleSubmit}
            style={{ backgroundColor: '#165DFF' }}
          >
            提交
          </Button>,
        ]}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label="中药名称"
            rules={[{ required: true, message: '请输入中药名称' }]}
          >
            <Input placeholder="请输入中药名称" />
          </Form.Item>

          <Form.Item name="properties" label="性味归经">
            <TextArea rows={2} placeholder="请输入性味归经" />
          </Form.Item>

          <Form.Item name="effects" label="功效">
            <TextArea rows={2} placeholder="请输入功效" />
          </Form.Item>

          <Form.Item name="indications" label="主治">
            <TextArea rows={2} placeholder="请输入主治" />
          </Form.Item>

          <Form.Item name="dosage" label="用法用量">
            <TextArea rows={2} placeholder="请输入用法用量" />
          </Form.Item>

          <Form.Item name="contraindications" label="禁忌">
            <TextArea rows={2} placeholder="请输入禁忌" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default MedicineManagement;