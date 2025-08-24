// src/components/MedicalRecordCreation.jsx
import React, { useState, useEffect } from 'react';
import {
  Form,
  Input,
  Select,
  DatePicker,
  Button,
  message,
  Row,
  Col,
  Divider,
  InputSearch
} from 'antd';
import { PlusOutlined, SaveOutlined } from '@ant-design/icons';
import { Editor } from 'react-draft-wysiwyg';
import 'react-draft-wysiwyg/dist/react-draft-wysiwyg.css';
import { convertToRaw, EditorState } from 'draft-js';
import { patientService } from '../services/patientService';
import { medicalRecordService } from '../services/medicalRecordService';
import useAppStore from '../store';

const { Option } = Select;

const MedicalRecordCreation = () => {
  const [form] = Form.useForm();
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editorState, setEditorState] = useState(EditorState.createEmpty());
  const [diagnoses, setDiagnoses] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredDiagnoses, setFilteredDiagnoses] = useState([]);
  const [patientSearchResults, setPatientSearchResults] = useState([]);

  // 全局状态
  const selectedPatient = useAppStore(state => state.selectedPatient);
  const setSelectedPatient = useAppStore(state => state.setSelectedPatient);

  // 搜索患者
  const handlePatientSearch = async (value) => {
    if (!value || value.length < 2) {
      setPatientSearchResults([]);
      return;
    }

    try {
      const results = await patientService.getPatients({ search: value });
      setPatientSearchResults(results);
    } catch (error) {
      message.error('搜索患者失败');
      console.error('搜索患者失败:', error);
    }
  };

  // 选择患者
  const handlePatientSelect = (patient) => {
    setSelectedPatient(patient);
    form.setFieldsValue({
      patient_id: patient.id,
      patient_name: patient.name,
      patient_gender: patient.gender === 'male' ? '男' : '女',
      patient_age: calculateAge(new Date(patient.date_of_birth)),
      patient_id_card: patient.id_card,
      patient_phone: patient.phone
    });
    setPatientSearchResults([]);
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

  // 模拟获取诊断目录数据
  const fetchDiagnoses = () => {
    // 这里应该从数据库获取诊断目录数据
    // 为了演示，使用模拟数据
    const mockDiagnoses = [
      '上呼吸道感染',
      '肺炎',
      '高血压',
      '糖尿病',
      '冠心病',
      '胃炎',
      '胃溃疡',
      '过敏性鼻炎',
      '荨麻疹',
      '关节炎'
    ];
    setDiagnoses(mockDiagnoses);
    setFilteredDiagnoses(mockDiagnoses);
  };

  // 搜索诊断
  const handleDiagnosisSearch = (value) => {
    setSearchTerm(value);
    if (!value) {
      setFilteredDiagnoses(diagnoses);
    } else {
      setFilteredDiagnoses(
        diagnoses.filter(item =>
          item.toLowerCase().includes(value.toLowerCase())
        )
      );
    }
  };

  // 编辑器内容变化
  const handleEditorChange = (state) => {
    setEditorState(state);
  };

  // 提交表单
  const handleSubmit = async () => {
    try {
      if (!selectedPatient) {
        message.error('请先选择患者');
        return;
      }
      const values = await form.validateFields();

      // 获取编辑器内容
      const contentState = editorState.getCurrentContent();
      const rawContent = convertToRaw(contentState);
      const medical_record_content = JSON.stringify(rawContent);

      // 构建请求数据
      const recordData = {
        patient_id: selectedPatient.id,
        visit_date: values.visit_date.format('YYYY-MM-DD'),
        chief_complaint: values.chief_complaint,
        present_illness: values.present_illness,
        past_history: values.past_history,
        physical_exam: values.physical_exam,
        diagnosis: values.diagnosis,
        treatment_plan: values.treatment_plan,
        medical_record_content,
        doctor_id: 1, // 假设当前医生ID为1
        doctor_name: '张医生' // 假设当前医生姓名
      };

      // 调用服务保存数据
      const result = await medicalRecordService.createMedicalRecord(recordData);

      if (result.success) {
        message.success('病历创建成功');
        form.resetFields();
        setEditorState(EditorState.createEmpty());
        setSelectedPatient(null);
      } else {
        message.error(result.error || '病历创建失败');
      }
    } catch (error) {
      message.error('表单验证失败，请检查输入');
      console.error('表单验证失败:', error);
    }
  };

  // 初始化
  useEffect(() => {
    fetchDiagnoses();
  }, []);

  return (
    <div className="medical-record-creation-container" style={{ padding: '24px' }}>
      <h2>病历创建</h2>

      <Form form={form} layout="vertical">
        {/* 患者信息区域 */}
        <div style={{ marginBottom: '24px', padding: '16px', border: '1px solid #e8e8e8', borderRadius: '4px' }}>
          <h3 style={{ marginBottom: '16px' }}>患者信息</h3>

          <Row gutter={[16, 16]}>
            <Col span={12}>
              <Form.Item name="patient_name" label="患者姓名">
                <Input.Search
                  placeholder="搜索患者..."
                  onSearch={handlePatientSearch}
                  onChange={(e) => handlePatientSearch(e.target.value)}
                  style={{ width: '100%' }}
                  value={form.getFieldValue('patient_name') || ''}
                  notFoundContent={null}
                  filterOption={false}
                  onSelect={(_, option) => handlePatientSelect(option.patient)}
                  dropdownRender={menu => (
                    <div style={{ maxHeight: 300, overflow: 'auto' }}>
                      {patientSearchResults.map((patient) => (
                        <Option
                          key={patient.id}
                          value={patient.name}
                          patient={patient}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>{patient.name}</span>
                            <span>{patient.id_card}</span>
                          </div>
                          <div style={{ color: '#999', fontSize: '12px' }}>
                            {patient.gender === 'male' ? '男' : '女'}, {calculateAge(new Date(patient.date_of_birth))}岁, {patient.phone}
                          </div>
                        </Option>
                      ))}
                    </div>
                  )}
                />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="patient_gender" label="性别">
                <Input disabled />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="patient_age" label="年龄">
                <Input disabled />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={[16, 16]}>
            <Col span={12}>
              <Form.Item name="patient_id_card" label="身份证号">
                <Input disabled />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="patient_phone" label="联系方式">
                <Input disabled />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="patient_id" hidden>
            <Input />
          </Form.Item>
        </div>

        {/* 病历信息区域 */}
        <div style={{ marginBottom: '24px' }}>
          <h3 style={{ marginBottom: '16px' }}>病历信息</h3>

          <Row gutter={[16, 16]}>
            <Col span={12}>
              <Form.Item
                name="visit_date"
                label="就诊日期"
                rules={[{ required: true, message: '请选择就诊日期' }]}
              >
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="diagnosis"
                label="诊断"
                rules={[{ required: true, message: '请选择诊断' }]}
              >
                <Input.Search
                  placeholder="搜索诊断..."
                  onSearch={handleDiagnosisSearch}
                  onChange={(e) => handleDiagnosisSearch(e.target.value)}
                  style={{ width: '100%' }}
                  filterOption={false}
                  onSelect={handleDiagnosisSearch}
                  dropdownRender={menu => (
                    <div style={{ maxHeight: 300, overflow: 'auto' }}>
                      {filteredDiagnoses.map((item, index) => (
                        <Option key={index} value={item}>
                          {item}
                        </Option>
                      ))}
                    </div>
                  )}
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="chief_complaint"
            label="主诉"
            rules={[{ required: true, message: '请输入主诉' }]}
          >
            <Input.TextArea rows={2} placeholder="请输入主诉" />
          </Form.Item>

          <Form.Item
            name="present_illness"
            label="现病史"
            rules={[{ required: true, message: '请输入现病史' }]}
          >
            <Input.TextArea rows={3} placeholder="请输入现病史" />
          </Form.Item>

          <Form.Item name="past_history" label="既往史">
            <Input.TextArea rows={2} placeholder="请输入既往史" />
          </Form.Item>

          <Form.Item name="physical_exam" label="体格检查">
            <Input.TextArea rows={2} placeholder="请输入体格检查" />
          </Form.Item>

          <Form.Item name="treatment_plan" label="治疗计划">
            <Input.TextArea rows={2} placeholder="请输入治疗计划" />
          </Form.Item>

          <Divider orientation="left">详细病历内容</Divider>
          <div style={{ border: '1px solid #e8e8e8', borderRadius: '4px', padding: '8px' }}>
            <Editor
              editorState={editorState}
              onEditorStateChange={handleEditorChange}
              toolbar={{'
                inline: { inDropdown: true },
                list: { inDropdown: true },
                textAlign: { inDropdown: true },
                link: { inDropdown: true },
                history: { inDropdown: true },
              }}
              placeholder="请输入详细病历内容..."
              style={{ height: 300 }}/
          </div>
        </div>

        {/* 提交按钮 */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '24px' }}>
          <Button
            type="primary"
            icon={<SaveOutlined />}
            onClick={handleSubmit}
            style={{ backgroundColor: '#165DFF', marginRight: '16px' }}
          >
            保存病历
          </Button>
          <Button
            type="default"
            onClick={() => {
              form.resetFields();
              setEditorState(EditorState.createEmpty());
              // 使用全局状态管理系统重置患者选择
              setSelectedPatient(null);
            }}
          >
            重置
          </Button>
        </div>
      </Form>
    </div>
  );
};

export default MedicalRecordCreation;