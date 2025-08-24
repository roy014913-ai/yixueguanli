// src/components/Prescription/PrescriptionPage.jsx
import React, { useState, useEffect, useRef } from 'react';
import {
  Tabs,
  Form,
  Input,
  Select,
  Button,
  Table,
  Modal,
  message,
  Row,
  Col,
  InputNumber,
  Divider,
  Tooltip,
  AutoComplete
} from 'antd';
import {
  PlusOutlined,
  SaveOutlined,
  FileTextOutlined,
  PrinterOutlined,
  SearchOutlined,
  TrashOutlined,
  EditOutlined,
  CheckOutlined,
  ArrowLeftOutlined
} from '@ant-design/icons';
import { formulaService } from '../../services/formulaService';
import { medicineService } from '../../services/medicineService';
import { prescriptionService } from '../../services/prescriptionService';
import useAppStore from '../../store';

const { TabPane } = Tabs;
const { Option } = Select;

const PrescriptionPage = () => {
  // 局部状态
  const [formulaList, setFormulaList] = useState([]);
  const [searchFormulaText, setSearchFormulaText] = useState('');
  const [herbList, setHerbList] = useState([]);
  const [medicineList, setMedicineList] = useState([]);
  const [searchHerbText, setSearchHerbText] = useState('');
  const [searchMedicineText, setSearchMedicineText] = useState('');
  const [totalDosage, setTotalDosage] = useState(0);
  const [isHerbModalVisible, setIsHerbModalVisible] = useState(false);
  const [isMedicineModalVisible, setIsMedicineModalVisible] = useState(false);
  const [selectedHerb, setSelectedHerb] = useState(null);
  const [selectedMedicine, setSelectedMedicine] = useState(null);
  const [dose, setDose] = useState(10);
  const [days, setDays] = useState(7);
  const [form] = Form.useForm();
  const [isSaving, setIsSaving] = useState(false);
  const [savedTemplates, setSavedTemplates] = useState([]);
  const [templateName, setTemplateName] = useState('');
  const [isSaveAsTemplateModalVisible, setIsSaveAsTemplateModalVisible] = useState(false);

  // 全局状态
  const selectedPatient = useAppStore(state => state.selectedPatient);
  const prescriptionWizard = useAppStore(state => state.prescriptionWizard);
  const updatePrescriptionDraft = useAppStore(state => state.updatePrescriptionDraft);
  const resetPrescriptionWizard = useAppStore(state => state.resetPrescriptionWizard);
  const setSelectedPatient = useAppStore(state => state.setSelectedPatient);

  // 从全局状态获取处方类型和项目
  const prescriptionType = prescriptionWizard.draftData.type;
  const selectedFormula = prescriptionWizard.draftData.selectedFormula;
  const prescriptionItems = prescriptionWizard.draftData.items || [];
  const quantity = prescriptionWizard.draftData.quantity || 1;

  // 搜索方剂
  const searchFormulas = async (text) => {
    setSearchFormulaText(text);
    if (text.length > 1) {
      try {
        const data = await formulaService.searchFormulas(text);
        setFormulaList(data);
      } catch (error) {
        message.error('搜索方剂失败');
        console.error('搜索方剂失败:', error);
      }
    } else {
      setFormulaList([]);
    }
  };

  // 选择方剂
  const handleFormulaSelect = async (formulaId) => {
    try {
      const formula = await formulaService.getFormulaById(formulaId);
      // 更新全局状态
      updatePrescriptionDraft({
        selectedFormula: formula,
        items: formula && formula.herbs ? formula.herbs.map(herb => ({
          ...herb,
          totalDose: herb.dose * quantity
        })) : []
      });
      calculateTotalDosage();
    } catch (error) {
      message.error('获取方剂详情失败');
      console.error('获取方剂详情失败:', error);
    }
  };

  // 搜索药材
  const searchHerbs = async (text) => {
    setSearchHerbText(text);
    if (text.length > 1) {
      try {
        const data = await medicineService.searchHerbs(text);
        setHerbList(data);
      } catch (error) {
        message.error('搜索药材失败');
        console.error('搜索药材失败:', error);
      }
    } else {
      setHerbList([]);
    }
  };

  // 搜索西药
  const searchMedicines = async (text) => {
    setSearchMedicineText(text);
    if (text.length > 1) {
      try {
        const data = await medicineService.searchMedicines(text);
        setMedicineList(data);
      } catch (error) {
        message.error('搜索西药失败');
        console.error('搜索西药失败:', error);
      }
    } else {
      setMedicineList([]);
    }
  };

  // 选择药材
  const handleHerbSelect = (herb) => {
    setSelectedHerb(herb);
  };

  // 选择西药
  const handleMedicineSelect = (medicine) => {
    setSelectedMedicine(medicine);
  };

  // 添加药材到处方
  const addHerbToPrescription = () => {
    if (!selectedHerb) {
      message.warning('请先选择药材');
      return;
    }

    const newItem = {
      id: selectedHerb.id,
      name: selectedHerb.name,
      dose: dose,
      unit: 'g',
      totalDose: dose * quantity
    };

    updatePrescriptionDraft({
      items: [...prescriptionItems, newItem]
    });
    calculateTotalDosage();
    setIsHerbModalVisible(false);
    setSelectedHerb(null);
    setDose(10);
  };


  // 添加西药到处方
  const addMedicineToPrescription = () => {
    if (!selectedMedicine) {
      message.warning('请先选择药品');
      return;
    }

    const newItem = {
      id: selectedMedicine.id,
      name: selectedMedicine.name,
      specification: selectedMedicine.specification,
      usage: '口服',
      frequency: '一日三次',
      dosage: dose,
      unit: selectedMedicine.unit,
      days: days,
      totalQuantity: dose * days
    };

    updatePrescriptionDraft({
      items: [...prescriptionItems, newItem]
    });
    setIsMedicineModalVisible(false);
    setSelectedMedicine(null);
    setDose(1);
    setDays(7);
  };

  // 计算总剂量
  const calculateTotalDosage = () => {
    if (prescriptionType === 'chinese') {
      const total = prescriptionItems.reduce((sum, item) => sum + item.totalDose, 0);
      setTotalDosage(total);
    }
  };

  // 更新剂数
  const handleQuantityChange = (value) => {
    // 更新全局状态中的剂数和项目
    const updatedItems = prescriptionItems.map(item => ({
      ...item,
      totalDose: item.dose * value
    }));
    updatePrescriptionDraft({
      quantity: value,
      items: updatedItems
    });
    calculateTotalDosage();
  };

  // 删除处方项目
  const deletePrescriptionItem = (index) => {
    const newItems = [...prescriptionItems];
    newItems.splice(index, 1);
    updatePrescriptionDraft({
      items: newItems
    });
    calculateTotalDosage();
  };

  // 保存处方
  const savePrescription = async () => {
    try {
      setIsSaving(true);
      if (!selectedPatient) {
        message.error('请先选择患者');
        setIsSaving(false);
        return;
      }
      const formValues = await form.validateFields();
      const prescriptionData = {
        type: prescriptionType,
        patient_id: selectedPatient.id,
        doctor_id: 1, // 假设当前医生ID为1
        diagnosis: formValues.diagnosis,
        items: prescriptionItems,
        quantity: quantity,
        notes: formValues.notes
      };

      const result = await prescriptionService.createPrescription(prescriptionData);
      if (result.success) {
        message.success('处方保存成功');
        // 重置表单
        resetPrescription();
      } else {
        message.error(result.error || '处方保存失败');
      }
    } catch (error) {
      message.error('表单验证失败或保存失败');
      console.error('保存处方失败:', error);
    } finally {
      setIsSaving(false);
    }
  };

  // 暂存处方
  const draftPrescription = async () => {
    try {
      setIsSaving(true);
      if (!selectedPatient) {
        message.error('请先选择患者');
        setIsSaving(false);
        return;
      }
      const formValues = await form.validateFields();
      const prescriptionData = {
        type: prescriptionType,
        patient_id: selectedPatient.id,
        doctor_id: 1,
        diagnosis: formValues.diagnosis,
        items: prescriptionItems,
        quantity: quantity,
        notes: formValues.notes,
        status: 'draft'
      };

      const result = await prescriptionService.createPrescription(prescriptionData);
      if (result.success) {
        message.success('处方暂存成功');
      } else {
        message.error(result.error || '处方暂存失败');
      }
    } catch (error) {
      message.error('表单验证失败或暂存失败');
      console.error('暂存处方失败:', error);
    } finally {
      setIsSaving(false);
    }
  };

  // 导出Word
  const exportToWord = () => {
    message.info('导出Word功能开发中');
    // 实际项目中实现导出Word逻辑
  };

  // 打印预览
  const printPreview = () => {
    message.info('打印预览功能开发中');
    // 实际项目中实现打印预览逻辑
  };

  // 重置处方
  const resetPrescription = () => {
    form.resetFields();
    resetPrescriptionWizard();
    setTotalDosage(0);
  };

  // 保存为模板
  const saveAsTemplate = async () => {
    if (!templateName) {
      message.warning('请输入模板名称');
      return;
    }

    try {
      const templateData = {
        name: templateName,
        type: prescriptionType,
        items: prescriptionItems
      };

      const result = await formulaService.createFormula(templateData);
      if (result.success) {
        message.success('模板保存成功');
        setIsSaveAsTemplateModalVisible(false);
        setTemplateName('');
        // 刷新模板列表
        fetchTemplates();
      } else {
        message.error(result.error || '模板保存失败');
      }
    } catch (error) {
      message.error('保存模板失败');
      console.error('保存模板失败:', error);
    }
  };

  // 获取模板列表
  const fetchTemplates = async () => {
    try {
      const data = await formulaService.getFormulas();
      setSavedTemplates(data);
    } catch (error) {
      console.error('获取模板列表失败:', error);
    }
  };

  // 初始化
  useEffect(() => {
    fetchTemplates();
  }, []);

  // 切换处方类型
    const handleTabChange = (key) => {
      updatePrescriptionDraft({
        type: key,
        selectedFormula: null,
        items: []
      });
      setTotalDosage(0);
      setQuantity(1);
    };

  // 中药处方列定义
  const chineseColumns = [
    {
      title: '药材名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '剂量 (g)',
      dataIndex: 'dose',
      key: 'dose',
    },
    {
      title: '总剂量 (g)',
      dataIndex: 'totalDose',
      key: 'totalDose',
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record, index) => (
        <Button
          type="text"
          icon={<TrashOutlined />}
          onClick={() => deletePrescriptionItem(index)}
          style={{ color: '#ff4d4f' }}
        >
          删除
        </Button>
      ),
    },
  ];

  // 西药处方列定义
  const westernColumns = [
    {
      title: '药品名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '规格',
      dataIndex: 'specification',
      key: 'specification',
    },
    {
      title: '用法用量',
      key: 'usage',
      render: (record) => (
        `${record.usage}，${record.frequency}，一次${record.dosage}${record.unit}`
      ),
    },
    {
      title: '天数',
      dataIndex: 'days',
      key: 'days',
    },
    {
      title: '总量',
      key: 'total',
      render: (record) => (
        `${record.totalQuantity}${record.unit}`
      ),
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record, index) => (
        <Button
          type="text"
          icon={<TrashOutlined />}
          onClick={() => deletePrescriptionItem(index)}
          style={{ color: '#ff4d4f' }}
        >
          删除
        </Button>
      ),
    },
  ];

  return (
    <div className="prescription-page" style={{ padding: '24px' }}>
      <Row justify="space-between" align="middle" style={{ marginBottom: '24px' }}>
        <Col><h2>处方开具</h2></Col>
        <Col>
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={() => window.history.back()}
            style={{ marginRight: '8px' }}
          >
            返回
          </Button>
        </Col>
      </Row>

      {/* 患者信息 */}
      <div className="patient-info-card" style={{ marginBottom: '24px', padding: '16px', border: '1px solid #e8e8e8', borderRadius: '4px' }}>
        {selectedPatient ? (
          <div>
            <h3>患者信息</h3>
            <p>姓名: {selectedPatient.name} | 性别: {selectedPatient.gender} | 年龄: {selectedPatient.age}岁</p>
            <p>病历号: {selectedPatient.medical_record_number} | 联系方式: {selectedPatient.phone}</p>
          </div>
        ) : (
          <Button type="primary" style={{ backgroundColor: '#165DFF' }} onClick={() => window.location.href='/patient-management'}>
            选择患者
          </Button>
        )}
      </div>

      <Form form={form} layout="vertical">
        <Form.Item
          name="diagnosis"
          label="诊断"
          rules={[{ required: true, message: '请输入诊断' }]}
        >
          <Input placeholder="请输入诊断" />
        </Form.Item>

        {/* 处方类型切换 */}
        <Tabs
          activeKey={prescriptionType}
          onChange={handleTabChange}
          style={{ marginBottom: '24px' }}
        >
          <TabPane tab="中药处方" key="chinese">
            <div className="chinese-prescription">
              {/* 方剂选择 */}
              <div style={{ marginBottom: '16px' }}>
                <AutoComplete
                  dataSource={formulaList.map(formula => (
                    <Option key={formula.id} value={formula.name}>
                      {formula.name} - {formula.description}
                    </Option>
                  ))}
                  placeholder="搜索方剂..."
                  value={searchFormulaText}
                  onChange={searchFormulas}
                  onSelect={handleFormulaSelect}
                  style={{ width: '100%', marginBottom: '16px' }}
                />

                {selectedFormula && (
                  <div
                    className="selected-formula"
                    style={{ padding: '12px', border: '1px solid #e8e8e8', borderRadius: '4px', marginBottom: '16px' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <h3>{selectedFormula.name}</h3>
                      <Button
                        type="text"
                        icon={<TrashOutlined />}
                        onClick={() => {
                          setSelectedFormula(null);
                          setPrescriptionItems([]);
                          setTotalDosage(0);
                        }}
                        style={{ color: '#ff4d4f' }}
                      >
                        清除
                      </Button>
                    </div>
                    <p>{selectedFormula.description}</p>
                  </div>
                )}

                {/* 剂数设置 */}
                <Row gutter={[16, 16]} align="middle">
                  <Col>剂数:</Col>
                  <Col>
                    <InputNumber
                      min={1}
                      max={30}
                      value={quantity}
                      onChange={handleQuantityChange}
                      style={{ width: '100px' }}
                    />
                  </Col>
                  <Col flex="auto"></Col>
                  <Col>
                    <Button
                      type="primary"
                      icon={<PlusOutlined />}
                      onClick={() => setIsHerbModalVisible(true)}
                      style={{ backgroundColor: '#165DFF' }}
                    >
                      添加药材
                    </Button>
                  </Col>
                </Row>
              </div>

              {/* 药材列表 */}
              <Table
                columns={chineseColumns}
                dataSource={prescriptionItems}
                rowKey="id"
                pagination={false}
                style={{ marginBottom: '16px' }}
              />

              {/* 总剂量 */}
              <Row justify="end" style={{ marginBottom: '16px' }}>
                <Col>
                  <span style={{ fontWeight: 'bold', marginRight: '8px' }}>总剂量:</span>
                  <span>{totalDosage} g</span>
                </Col>
              </Row>

              {/* 保存为模板按钮 */}
              <Row justify="end" style={{ marginBottom: '16px' }}>
                <Button
                  icon={<SaveOutlined />}
                  onClick={() => setIsSaveAsTemplateModalVisible(true)}
                  disabled={prescriptionItems.length === 0}
                >
                  保存为模板
                </Button>
              </Row>
            </div>
          </TabPane>

          <TabPane tab="西药处方" key="western">
            <div className="western-prescription">
              {/* 添加西药按钮 */}
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => setIsMedicineModalVisible(true)}
                style={{ backgroundColor: '#165DFF', marginBottom: '16px' }}
              >
                添加药品
              </Button>

              {/* 西药列表 */}
              <Table
                columns={westernColumns}
                dataSource={prescriptionItems}
                rowKey="id"
                pagination={false}
                style={{ marginBottom: '16px' }}
              />
            </div>
          </TabPane>
        </Tabs>

        <Form.Item name="notes" label="备注">
          <Input.TextArea rows={4} placeholder="请输入备注信息" />
        </Form.Item>
      </Form>

      {/* 操作按钮区域 */}
      <Row justify="end" gutter={[16, 16]} style={{ marginTop: '24px' }}>
        <Col>
          <Button onClick={draftPrescription} disabled={isSaving}>暂存</Button>
        </Col>
        <Col>
          <Button onClick={exportToWord} disabled={isSaving || prescriptionItems.length === 0}>导出Word</Button>
        </Col>
        <Col>
          <Button onClick={printPreview} disabled={isSaving || prescriptionItems.length === 0}>打印预览</Button>
        </Col>
        <Col>
          <Button
            type="primary"
            onClick={savePrescription}
            disabled={isSaving || !patientInfo || prescriptionItems.length === 0}
            style={{ backgroundColor: '#165DFF' }}
          >
            开具处方
          </Button>
        </Col>
      </Row>

      {/* 添加药材模态框 */}
      <Modal
        title="添加药材"
        visible={isHerbModalVisible}
        onCancel={() => setIsHerbModalVisible(false)}
        footer={[
          <Button key="cancel" onClick={() => setIsHerbModalVisible(false)}>
            取消
          </Button>,
          <Button
            key="add"
            type="primary"
            onClick={addHerbToPrescription}
            style={{ backgroundColor: '#165DFF' }}
            disabled={!selectedHerb}
          >
            添加
          </Button>
        ]}
      >
        <div style={{ marginBottom: '16px' }}>
          <AutoComplete
            dataSource={herbList.map(herb => (
              <Option key={herb.id} value={herb.name}>
                {herb.name} - {herb.effects.substring(0, 50)}...
              </Option>
            ))}
            placeholder="搜索药材..."
            value={searchHerbText}
            onChange={searchHerbs}
            onSelect={(value, option) => handleHerbSelect(herbList.find(h => h.id === option.key))}
            style={{ width: '100%' }}
          />
        </div>

        {selectedHerb && (
          <div style={{ marginBottom: '16px', padding: '12px', border: '1px solid #e8e8e8', borderRadius: '4px' }}>
            <h3>{selectedHerb.name}</h3>
            <p>性味归经: {selectedHerb.properties}</p>
            <p>功效: {selectedHerb.effects}</p>
          </div>
        )}

        <Form.Item label="剂量 (g)">
          <InputNumber
            min={1}
            max={100}
            value={dose}
            onChange={setDose}
            style={{ width: '100%' }}
          />
        </Form.Item>
      </Modal>

      {/* 添加西药模态框 */}
      <Modal
        title="添加药品"
        visible={isMedicineModalVisible}
        onCancel={() => setIsMedicineModalVisible(false)}
        footer={[
          <Button key="cancel" onClick={() => setIsMedicineModalVisible(false)}>
            取消
          </Button>,
          <Button
            key="add"
            type="primary"
            onClick={addMedicineToPrescription}
            style={{ backgroundColor: '#165DFF' }}
            disabled={!selectedMedicine}
          >
            添加
          </Button>
        ]}
      >
        <div style={{ marginBottom: '16px' }}>
          <AutoComplete
            dataSource={medicineList.map(medicine => (
              <Option key={medicine.id} value={medicine.name}>
                {medicine.name} - {medicine.specification}
              </Option>
            ))}
            placeholder="搜索药品..."
            value={searchMedicineText}
            onChange={searchMedicines}
            onSelect={(value, option) => handleMedicineSelect(medicineList.find(m => m.id === option.key))}
            style={{ width: '100%' }}
          />
        </div>

        {selectedMedicine && (
          <div style={{ marginBottom: '16px', padding: '12px', border: '1px solid #e8e8e8', borderRadius: '4px' }}>
            <h3>{selectedMedicine.name}</h3>
            <p>规格: {selectedMedicine.specification}</p>
            <p>适应症: {selectedMedicine.indications}</p>
            <p>用法用量: {selectedMedicine.dosage}</p>
          </div>
        )}

        <Row gutter={[16, 16]}>
          <Col span={12}>
            <Form.Item label="单次用量">
              <InputNumber
                min={1}
                max={100}
                value={dose}
                onChange={setDose}
                style={{ width: '100%' }}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item label="天数">
              <InputNumber
                min={1}
                max={30}
                value={days}
                onChange={setDays}
                style={{ width: '100%' }}
              />
            </Form.Item>
          </Col>
        </Row>
      </Modal>

      {/* 保存为模板模态框 */}
      <Modal
        title="保存为模板"
        visible={isSaveAsTemplateModalVisible}
        onCancel={() => setIsSaveAsTemplateModalVisible(false)}
        footer={[
          <Button key="cancel" onClick={() => setIsSaveAsTemplateModalVisible(false)}>
            取消
          </Button>,
          <Button
            key="save"
            type="primary"
            onClick={saveAsTemplate}
            style={{ backgroundColor: '#165DFF' }}
            disabled={!templateName}
          >
            保存
          </Button>
        ]}
      >
        <Form.Item label="模板名称">
          <Input
            value={templateName}
            onChange={(e) => setTemplateName(e.target.value)}
            placeholder="请输入模板名称"
          />
        </Form.Item>
      </Modal>
    </div>
  );
};

export default PrescriptionPage;