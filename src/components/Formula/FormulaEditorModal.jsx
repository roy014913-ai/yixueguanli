// src/components/Formula/FormulaEditorModal.jsx
import React, { useState, useEffect } from 'react';
import { Modal, Form, Input, TextArea, Table, Button, Space, message, Select, InputNumber, Tooltip } from 'antd';
import { PlusOutlined, MinusOutlined, SaveOutlined, ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';
import { formulaService } from '../../services/formulaService';
import { medicineService } from '../../services/medicineService';

const { Option } = Select;

const FormulaEditorModal = ({ visible, onCancel, onSave, formula, isViewMode = false }) => {
  const [form] = Form.useForm();
  const [herbComponents, setHerbComponents] = useState([]);
  const [availableHerbs, setAvailableHerbs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [doseCount, setDoseCount] = useState(1);
  const [nextSequence, setNextSequence] = useState(1);

  // 加载可用中药材
  const fetchAvailableHerbs = async () => {
    try {
      const result = await medicineService.getHerbs();
      if (result.success) {
        setAvailableHerbs(result.data || []);
      } else {
        message.error(`获取中药材列表失败: ${result.error}`);
      }
    } catch (error) {
      message.error(`获取中药材列表异常: ${error.message}`);
    }
  };

  // 加载方剂数据
  const loadFormulaData = async () => {
    if (!formula || !formula.id) return;

    setLoading(true);
    try {
      const result = await formulaService.getFormulaById(formula.id);
      if (result.success) {
        const formulaData = result.data;
        form.setFieldsValue({
          name: formulaData.name,
          source: formulaData.source,
          analysis: formulaData.analysis,
          indications: formulaData.indications,
          contraindications: formulaData.contraindications
        });
        setHerbComponents(formulaData.herbs || []);
        // 设置下一个序列号
        if (formulaData.herbs && formulaData.herbs.length > 0) {
          const maxSequence = Math.max(...formulaData.herbs.map(h => h.sequence || 0));
          setNextSequence(maxSequence + 1);
        }
      } else {
        message.error(`获取方剂详情失败: ${result.error}`);
      }
    } catch (error) {
      message.error(`获取方剂详情异常: ${error.message}`);
    }
    setLoading(false);
  };

  // 初始化
  useEffect(() => {
    fetchAvailableHerbs();
    if (visible && formula && formula.id) {
      loadFormulaData();
    } else if (visible) {
      // 新建方剂时重置状态
      form.resetFields();
      setHerbComponents([]);
      setNextSequence(1);
      setDoseCount(1);
    }
  }, [visible, formula]);

  // 添加药材
  const addHerb = () => {
    if (availableHerbs.length === 0) {
      message.warning('没有可用的中药材，请先添加中药材');
      return;
    }

    const newHerb = {
      herb_id: availableHerbs[0].id,
      herb_name: availableHerbs[0].name,
      dosage: 10,
      unit: 'g',
      note: '',
      sequence: nextSequence
    };

    setHerbComponents([...herbComponents, newHerb]);
    setNextSequence(nextSequence + 1);
  };

  // 删除药材
  const removeHerb = (index) => {
    const newComponents = [...herbComponents];
    newComponents.splice(index, 1);
    setHerbComponents(newComponents);
  };

  // 更新药材信息
  const updateHerb = (index, field, value) => {
    const newComponents = [...herbComponents];

    if (field === 'herb_id') {
      // 查找药材名称
      const selectedHerb = availableHerbs.find(herb => herb.id === value);
      newComponents[index].herb_id = value;
      newComponents[index].herb_name = selectedHerb ? selectedHerb.name : '';
    } else {
      newComponents[index][field] = value;
    }

    setHerbComponents(newComponents);
  };

  // 调整药材顺序
  const moveHerb = (index, direction) => {
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === herbComponents.length - 1)) {
      return;
    }

    const newComponents = [...herbComponents];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const temp = newComponents[index];

    // 交换位置
    newComponents[index] = newComponents[targetIndex];
    newComponents[targetIndex] = temp;

    // 更新序列号
    newComponents[index].sequence = index + 1;
    newComponents[targetIndex].sequence = targetIndex + 1;

    setHerbComponents(newComponents);
  };

  // 保存方剂
  const handleSave = async () => {
    try {
      // 验证表单
      const formData = await form.validateFields();

      // 准备方剂数据
      const formulaData = {
        name: formData.name,
        source: formData.source,
        analysis: formData.analysis,
        indications: formData.indications,
        contraindications: formData.contraindications
      };

      setLoading(true);

      let result;
      if (formula && formula.id) {
        // 更新方剂
        result = await formulaService.updateFormula(formula.id, formulaData, herbComponents);
      } else {
        // 创建新方剂
        result = await formulaService.createFormula(formulaData, herbComponents);
      }

      if (result.success) {
        message.success(formula && formula.id ? '方剂更新成功' : '方剂创建成功');
        onSave();
      } else {
        message.error(`${formula && formula.id ? '方剂更新' : '方剂创建'}失败: ${result.error}`);
        if (result.details) {
          console.error('详细错误:', result.details);
        }
      }
    } catch (error) {
      if (error.errorFields) {
        // 表单验证错误
        return;
      }
      message.error(`${formula && formula.id ? '方剂更新' : '方剂创建'}异常: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // 药材表格列定义
  const herbColumns = [
    {
      title: '序号',
      dataIndex: 'sequence',
      key: 'sequence',
      width: 60
    },
    {
      title: '药材名称',
      dataIndex: 'herb_name',
      key: 'herb_name',
      width: 150,
      render: (text, record, index) => (
        isViewMode ? (
          text
        ) : (
          <Select
            value={record.herb_id}
            style={{ width: '100%' }}
            onChange={(value) => updateHerb(index, 'herb_id', value)}
          >
            {availableHerbs.map(herb => (
              <Option key={herb.id} value={herb.id}>{herb.name}</Option>
            ))}
          </Select>
        )
      )
    },
    {
      title: '单剂剂量',
      dataIndex: 'dosage',
      key: 'dosage',
      width: 100,
      render: (text, record, index) => (
        isViewMode ? (
          `${text} ${record.unit}`
        ) : (
          <Space>
            <InputNumber
              value={record.dosage}
              min={0.1}
              step={0.1}
              onChange={(value) => updateHerb(index, 'dosage', value)}
              style={{ width: 80 }}
            />
            <Select
              value={record.unit}
              style={{ width: 60 }}
              onChange={(value) => updateHerb(index, 'unit', value)}
            >
              <Option value="g">g</Option>
              <Option value="kg">kg</Option>
              <Option value="mg">mg</Option>
              <Option value="ml">ml</Option>
            </Select>
          </Space>
        )
      )
    },
    {
      title: '总剂量',
      key: 'total_dosage',
      width: 100,
      render: (_, record) => (
        <span>{(record.dosage * doseCount).toFixed(1)} {record.unit}</span>
      )
    },
    {
      title: '特殊备注',
      dataIndex: 'note',
      key: 'note',
      render: (text, record, index) => (
        isViewMode ? (
          text || '-' 
        ) : (
          <Input
            value={record.note}
            onChange={(e) => updateHerb(index, 'note', e.target.value)}
            placeholder="如'先煎'、'后下'" 
          />
        )
      )
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_, record, index) => (
        isViewMode ? (
          <Space size="middle">
            <Tooltip title="上移">
              <Button
                icon={<ArrowUpOutlined />}
                disabled={index === 0 || isViewMode}
                onClick={() => moveHerb(index, 'up')}
                size="small"
              />
            </Tooltip>
            <Tooltip title="下移">
              <Button
                icon={<ArrowDownOutlined />}
                disabled={index === herbComponents.length - 1 || isViewMode}
                onClick={() => moveHerb(index, 'down')}
                size="small"
              />
            </Tooltip>
          </Space>
        ) : (
          <Space size="middle">
            <Tooltip title="上移">
              <Button
                icon={<ArrowUpOutlined />}
                disabled={index === 0}
                onClick={() => moveHerb(index, 'up')}
                size="small"
              />
            </Tooltip>
            <Tooltip title="下移">
              <Button
                icon={<ArrowDownOutlined />}
                disabled={index === herbComponents.length - 1}
                onClick={() => moveHerb(index, 'down')}
                size="small"
              />
            </Tooltip>
            <Tooltip title="删除">
              <Button
                icon={<MinusOutlined />}
                type="danger"
                onClick={() => removeHerb(index)}
                size="small"
              />
            </Tooltip>
          </Space>
        )
      )
    }
  ];

  return (
    <Modal
      title={isViewMode ? '方剂详情' : (formula && formula.id ? '编辑方剂' : '新建方剂')}
      visible={visible}
      onCancel={onCancel}
      footer={[
        <Button key="cancel" onClick={onCancel} disabled={loading}>
          取消
        </Button>,
        !isViewMode && (
          <Button
            key="save"
            type="primary"
            icon={<SaveOutlined />}
            onClick={handleSave}
            loading={loading}
          >
            保存
          </Button>
        )
      ]}
      width={isViewMode ? 800 : 1000}
      destroyOnClose
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{}
        }
      >
        <Form.Item
          name="name"
          label="方剂名称"
          rules={[{ required: true, message: '请输入方剂名称' }]}
          disabled={isViewMode}
        >
          <Input placeholder="如'桂枝汤'" />
        </Form.Item>

        <Form.Item
          name="source"
          label="出处"
          disabled={isViewMode}
        >
          <Input placeholder="如'《伤寒论》'" />
        </Form.Item>

        <Form.Item
          name="analysis"
          label="方解"
          disabled={isViewMode}
        >
          <TextArea rows={4} placeholder="请输入方剂的方理解析" />
        </Form.Item>

        <Form.Item
          name="indications"
          label="主治"
          disabled={isViewMode}
        >
          <TextArea rows={3} placeholder="请输入方剂的主治病症" />
        </Form.Item>

        <Form.Item
          name="contraindications"
          label="禁忌"
          disabled={isViewMode}
        >
          <TextArea rows={2} placeholder="请输入方剂的禁忌事项" />
        </Form.Item>
      </Form>

      <div className="herb-components-section">
        <h3>方剂组成</h3>

        {!isViewMode && (
          <div className="dose-count-control" style={{ marginBottom: 16 }}>
            <span>剂数: </span>
            <InputNumber
              value={doseCount}
              min={1}
              max={100}
              onChange={setDoseCount}
              style={{ width: 80, marginLeft: 8, marginRight: 8 }}
            />
            <span>剂</span>
          </div>
        )}

        {isViewMode && (
          <div className="dose-count-info" style={{ marginBottom: 16, fontWeight: 'bold' }}>
            剂数: {doseCount}剂
          </div>
        )}

        <div className="herb-table-container">
          <Table
            columns={herbColumns}
            dataSource={herbComponents}
            pagination={false}
            rowKey={(record, index) => index}
            bordered
            footer={() => (
              !isViewMode && (
                <Button
                  type="dashed"
                  icon={<PlusOutlined />}
                  onClick={addHerb}
                  style={{ width: '100%' }}
                >
                  添加药材
                </Button>
              )
            )}
          />
        </div>
      </div>
    </Modal>
  );
};

export default FormulaEditorModal;