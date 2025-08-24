// src/components/PatientManagement.jsx
import React, { useState, useEffect } from 'react';
import {
  Table,
  Button,
  Modal,
  Form,
  Input,
  Select,
  DatePicker,
  message,
  Row,
  Col,
  InputSearch
} from 'antd';
import { PlusOutlined, EditOutlined, TrashOutlined } from '@ant-design/icons';
import { patientService } from '../services/patientService';
import useAppStore from '../store';

const { Option } = Select;
const { RangePicker } = DatePicker;

const PatientManagement = () => {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [form] = Form.useForm();
  const [searchText, setSearchText] = useState('');
  const [filteredPatients, setFilteredPatients] = useState([]);
  const [genderFilter, setGenderFilter] = useState('all');
  const [ageRange, setAgeRange] = useState([]);

  // 使用全局状态
  const selectedPatient = useAppStore(state => state.selectedPatient);
  const setSelectedPatient = useAppStore(state => state.setSelectedPatient);
  const clearSelectedPatient = useAppStore(state => state.clearSelectedPatient);

  // 获取患者列表
  const fetchPatients = async () => {
    setLoading(true);
    try {
      const data = await patientService.getPatients();
      setPatients(data);
      setFilteredPatients(data);
      applyFilters();
    } catch (error) {
      message.error('获取患者列表失败');
      console.error('获取患者列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  // 搜索过滤
  const handleSearch = (value) => {
    setSearchText(value);
    applyFilters();
  };

  // 性别过滤
  const handleGenderFilter = (value) => {
    setGenderFilter(value);
    applyFilters();
  };

  // 年龄范围过滤
  const handleAgeRangeFilter = (dates) => {
    setAgeRange(dates || []);
    applyFilters();
  };

  // 应用所有过滤条件
  const applyFilters = () => {
    let filtered = [...patients];

    // 搜索框过滤
    if (searchText) {
      filtered = filtered.filter(patient =>
        patient.name.toLowerCase().includes(searchText.toLowerCase()) ||
        patient.id_card.toLowerCase().includes(searchText.toLowerCase()) ||
        patient.phone.toLowerCase().includes(searchText.toLowerCase())
      );
    }

    // 性别过滤
    if (genderFilter !== 'all') {
      filtered = filtered.filter(patient => patient.gender === genderFilter);
    }

    // 年龄范围过滤
    if (ageRange.length === 2) {
      const [start, end] = ageRange;
      filtered = filtered.filter(patient => {
        const birthDate = new Date(patient.date_of_birth);
        const age = calculateAge(birthDate);
        return age >= start && age <= end;
      });
    }

    setFilteredPatients(filtered);
  };

  // 计算年龄
  const calculateAge = (birthDate) => {
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  // 显示新增/编辑患者模态框
  const showModal = (patient = null) => {
    if (patient) {
      setIsEditing(true);
      form.setFieldsValue({
        ...patient,
        date_of_birth: patient.date_of_birth ? new Date(patient.date_of_birth) : null
      });
    } else {
      setIsEditing(false);
      form.resetFields();
    }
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
      // 格式化日期
      if (values.date_of_birth) {
        values.date_of_birth = values.date_of_birth.format('YYYY-MM-DD');
      }

      let result;
      if (isEditing && currentPatient) {
        // 编辑患者
        result = await patientService.updatePatient(currentPatient.id, values);
      } else {
        // 新增患者
        result = await patientService.createPatient(values);
      }

      if (result.success) {
        message.success(isEditing ? '编辑患者成功' : '新增患者成功');
        setIsModalVisible(false);
        fetchPatients(); // 刷新列表
      } else {
        message.error(result.error || (isEditing ? '编辑患者失败' : '新增患者失败'));
      }
    } catch (error) {
      message.error('表单验证失败，请检查输入');
      console.error('表单验证失败:', error);
    }
  };

  // 删除患者
  const deletePatient = async (id) => {
    try {
      const result = await patientService.deletePatient(id);
      if (result.success) {
        message.success('删除患者成功');
        fetchPatients(); // 刷新列表
      } else {
        message.error(result.error || '删除患者失败');
      }
    } catch (error) {
      message.error('删除患者失败');
      console.error('删除患者失败:', error);
    }
  };

  // 初始化获取数据
  useEffect(() => {
    fetchPatients();
  }, []);

  // 列定义
  const columns = [
    {
      title: '姓名',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '性别',
      dataIndex: 'gender',
      key: 'gender',
      render: (gender) => (gender === 'male' ? '男' : '女'),
    },
    {
      title: '年龄',
      key: 'age',
      render: (_, record) => {
        if (!record.date_of_birth) return '-';
        return calculateAge(new Date(record.date_of_birth));
      },
    },
    {
      title: '身份证号',
      dataIndex: 'id_card',
      key: 'id_card',
    },
    {
      title: '联系方式',
      dataIndex: 'phone',
      key: 'phone',
    },
    {
      title: '地址',
      dataIndex: 'address',
      key: 'address',
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <div>
          <Button
            type="text"
            icon={<EditOutlined />}
            onClick={() => {
              setSelectedPatient(record);
              showModal(record);
            }}
            style={{ color: '#1890ff', marginRight: '8px' }}
          >
            编辑
          </Button>
          <Button
            type="text"
            icon={<TrashOutlined />}
            onClick={() => deletePatient(record.id)}
            style={{ color: '#ff4d4f' }}
          >
            删除
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="patient-management-container" style={{ padding: '24px' }}>
      <h2>患者管理</h2>

      {/* 搜索和筛选区域 */}
      <Row gutter={[16, 16]} style={{ marginBottom: '16px' }}>
        <Col flex="auto">
          <InputSearch
            placeholder="搜索患者..."
            value={searchText}
            onChange={handleSearch}
            style={{ width: '100%' }}
          />
        </Col>
        <Col>
          <Select
            defaultValue="all"
            style={{ width: 120 }}
            onChange={handleGenderFilter}
          >
            <Option value="all">全部性别</Option>
            <Option value="male">男</Option>
            <Option value="female">女</Option>
          </Select>
        </Col>
        <Col>
          <RangePicker
            placeholder={['最小年龄', '最大年龄']}
            onChange={handleAgeRangeFilter}
            style={{ width: 200 }}
          />
        </Col>
        <Col>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => showModal()}
            style={{ backgroundColor: '#165DFF' }}
          >
            新增患者
          </Button>
        </Col>
      </Row>

      {/* 患者列表 */}
      <Table
        columns={columns}
        dataSource={filteredPatients}
        rowKey="id"
        loading={loading}
        pagination={{ pageSize: 10 }}
        style={{ marginTop: '16px' }}
      />

      {/* 新增/编辑患者模态框 */}
      <Modal
        title={isEditing ? "编辑患者" : "新增患者"}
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
            {isEditing ? "更新" : "提交"}
          </Button>,
        ]}
      >
        <Form form={form} layout="vertical">
          <Row gutter={[16, 16]}>
            <Col span={12}>
              <Form.Item
                name="name"
                label="姓名"
                rules={[{ required: true, message: '请输入姓名' }]}
              >
                <Input placeholder="请输入姓名" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="gender"
                label="性别"
                rules={[{ required: true, message: '请选择性别' }]}
              >
                <Select placeholder="请选择性别">
                  <Option value="male">男</Option>
                  <Option value="female">女</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={[16, 16]}>
            <Col span={12}>
              <Form.Item
                name="date_of_birth"
                label="出生日期"
                rules={[{ required: true, message: '请选择出生日期' }]}
              >
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="id_card"
                label="身份证号"
                rules={[
                  { required: true, message: '请输入身份证号' },
                  { pattern: /(^\d{15}$)|(^\d{18}$)|(^\d{17}(\d|X|x)$)/, message: '请输入有效的身份证号' }
                ]}
              >
                <Input placeholder="请输入身份证号" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={[16, 16]}>
            <Col span={12}>
              <Form.Item
                name="phone"
                label="联系方式"
                rules={[
                  { required: true, message: '请输入联系方式' },
                  { pattern: /^1[3-9]\d{9}$/, message: '请输入有效的手机号码' }
                ]}
              >
                <Input placeholder="请输入手机号码" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="email" label="电子邮箱">
                <Input placeholder="请输入电子邮箱" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="address" label="地址">
            <Input.TextArea rows={2} placeholder="请输入地址" />
          </Form.Item>

          <Form.Item name="allergies" label="过敏史">
            <Input.TextArea rows={2} placeholder="请输入过敏史" />
          </Form.Item>

          <Form.Item name="medical_history" label="既往病史">
            <Input.TextArea rows={2} placeholder="请输入既往病史" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default PatientManagement;