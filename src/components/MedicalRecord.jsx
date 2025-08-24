// src/components/MedicalRecord.jsx
import React, { useState, useEffect } from 'react';
import {
  Form,
  Select,
  Button,
  Modal,
  Input,
  TextArea,
  message,
  Row,
  Col
} from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { diagnosisService } from '../services/diagnosisService';

const MedicalRecord = () => {
  const [form] = Form.useForm();
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [customDiagnosisForm] = Form.useForm();
  const [tcmDiagnoses, setTcmDiagnoses] = useState([]);
  const [westernDiagnoses, setWesternDiagnoses] = useState([]);
  const [loading, setLoading] = useState(false);

  // 获取诊断列表
  const fetchDiagnoses = async () => {
    setLoading(true);
    try {
      // 获取中医诊断
      const tcmData = await diagnosisService.getDiagnoses('中医');
      setTcmDiagnoses(tcmData);

      // 获取西医诊断
      const westernData = await diagnosisService.getDiagnoses('西医');
      setWesternDiagnoses(westernData);
    } catch (error) {
      message.error('获取诊断列表失败');
      console.error('获取诊断列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  // 显示新增诊断模态框
  const showModal = () => {
    customDiagnosisForm.resetFields();
    setIsModalVisible(true);
  };

  // 关闭模态框
  const handleCancel = () => {
    setIsModalVisible(false);
  };

  // 提交自定义诊断表单
  const handleDiagnosisSubmit = async () => {
    try {
      const values = await customDiagnosisForm.validateFields();
      const result = await diagnosisService.addCustomDiagnosis(values);
      if (result.success) {
        message.success('新增诊断成功');
        setIsModalVisible(false);
        fetchDiagnoses(); // 刷新诊断列表

        // 自动选择新添加的诊断
        if (values.type === '中医') {
          form.setFieldValue('tcmDiagnosis', result.data.id);
        } else {
          form.setFieldValue('westernDiagnosis', result.data.id);
        }
      } else {
        message.error(result.error || '新增诊断失败');
      }
    } catch (error) {
      message.error('表单验证失败，请检查输入');
      console.error('表单验证失败:', error);
    }
  };

  // 初始化获取数据
  useEffect(() => {
    fetchDiagnoses();
  }, []);

  return (
    <div className="medical-record-container" style={{ padding: '24px' }}>
      <h2>病历创建</h2>

      <Form form={form} layout="vertical">
        {/* 患者信息部分 */}
        <div style={{ marginBottom: '24px' }}>
          <h3>患者信息</h3>
          <Row gutter={[16, 16]}>
            <Col span={8}>
              <Form.Item
                name="patientName"
                label="患者姓名"
                rules={[{ required: true, message: '请输入患者姓名' }]}
              >
                <Input placeholder="请输入患者姓名" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="patientAge"
                label="年龄"
                rules={[{ required: true, message: '请输入年龄' }]}
              >
                <Input type="number" placeholder="请输入年龄" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="patientGender"
                label="性别"
                rules={[{ required: true, message: '请选择性别' }]}
              >
                <Select placeholder="请选择性别">
                  <Select.Option value="男">男</Select.Option>
                  <Select.Option value="女">女</Select.Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
        </div>

        {/* 诊断部分 */}
        <div style={{ marginBottom: '24px' }}>
          <h3>诊断信息</h3>
          <Row gutter={[16, 16]}>
            <Col span={11}>
              <Form.Item
                name="tcmDiagnosis"
                label="中医诊断"
                rules={[{ required: true, message: '请选择中医诊断' }]}
              >
                <Select
                  placeholder="请选择中医诊断"
                  loading={loading}
                  showSearch
                  optionFilterProp="children"
                >
                  {tcmDiagnoses.map((diagnosis) => (
                    <Select.Option key={diagnosis.id} value={diagnosis.id}>
                      {diagnosis.name}
                      {diagnosis.is_custom ? ' (自定义)' : ''}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={1} style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
              <Button
                type="dashed"
                icon={<PlusOutlined />}
                onClick={() => {
                  showModal();
                  // 默认设置为中医诊断
                  customDiagnosisForm.setFieldValue('type', '中医');
                }}
                style={{ minWidth: '32px', height: '32px' }}
              />
            </Col>
            <Col span={11}>
              <Form.Item
                name="westernDiagnosis"
                label="西医诊断"
                rules={[{ required: true, message: '请选择西医诊断' }]}
              >
                <Select
                  placeholder="请选择西医诊断"
                  loading={loading}
                  showSearch
                  optionFilterProp="children"
                >
                  {westernDiagnoses.map((diagnosis) => (
                    <Select.Option key={diagnosis.id} value={diagnosis.id}>
                      {diagnosis.name}
                      {diagnosis.is_custom ? ' (自定义)' : ''}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={1} style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
              <Button
                type="dashed"
                icon={<PlusOutlined />}
                onClick={() => {
                  showModal();
                  // 默认设置为西医诊断
                  customDiagnosisForm.setFieldValue('type', '西医');
                }}
                style={{ minWidth: '32px', height: '32px' }}
              />
            </Col>
          </Row>
        </div>

        {/* 病情描述 */}
        <Form.Item
          name="conditionDescription"
          label="病情描述"
          rules={[{ required: true, message: '请输入病情描述' }]}
        >
          <TextArea rows={4} placeholder="请输入病情描述" />
        </Form.Item>

        {/* 治疗方案 */}
        <Form.Item
          name="treatmentPlan"
          label="治疗方案"
          rules={[{ required: true, message: '请输入治疗方案' }]}
        >
          <TextArea rows={4} placeholder="请输入治疗方案" />
        </Form.Item>

        <Form.Item>
          <Button type="primary" style={{ backgroundColor: '#165DFF' }}>
            保存病历
          </Button>
        </Form.Item>
      </Form>

      {/* 新增诊断模态框 */}
      <Modal
        title="新增诊断"
        visible={isModalVisible}
        onCancel={handleCancel}
        footer={[
          <Button key="cancel" onClick={handleCancel}>
            取消
          </Button>,
          <Button
            key="submit"
            type="primary"
            onClick={handleDiagnosisSubmit}
            style={{ backgroundColor: '#165DFF' }}
          >
            提交
          </Button>,
        ]}
      >
        <Form form={customDiagnosisForm} layout="vertical">
          <Form.Item
            name="name"
            label="诊断名称"
            rules={[{ required: true, message: '请输入诊断名称' }]}
          >
            <Input placeholder="请输入诊断名称" />
          </Form.Item>

          <Form.Item
            name="type"
            label="诊断类型"
            rules={[{ required: true, message: '请选择诊断类型' }]}
          >
            <Select placeholder="请选择诊断类型">
              <Select.Option value="中医">中医</Select.Option>
              <Select.Option value="西医">西医</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item name="description" label="描述">
            <TextArea rows={3} placeholder="请输入描述" />
          </Form.Item>

          <Form.Item name="icdCode" label="ICD编码 (选填)">>
            <Input placeholder="请输入ICD编码" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default MedicalRecord;