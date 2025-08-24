// src/components/Formula/FormulaCard.jsx
import React from 'react';
import { Card, Button, Tag, Tooltip, Divider } from 'antd';
import { CheckOutlined, InfoOutlined, FileTextOutlined } from '@ant-design/icons';

const { Meta } = Card;

const FormulaCard = ({ formula, onClick, onSelect, isSelected = false }) => {
  // 限制显示的药材数量
  const MAX_HERBS_DISPLAY = 5;
  const displayedHerbs = formula.herbs ? formula.herbs.slice(0, MAX_HERBS_DISPLAY) : [];
  const hasMoreHerbs = formula.herbs && formula.herbs.length > MAX_HERBS_DISPLAY;

  return (
    <Card
      hoverable
      style={{ height: '100%' }}
      bordered={isSelected}
      className={isSelected ? 'selected-formula-card' : ''}
      onClick={() => onClick && onClick(formula)}
    >
      <div style={{ position: 'absolute', top: 10, right: 10 }}>
        {isSelected && (
          <Tag color="success" icon={<CheckOutlined size={14} />}>已选择</Tag>
        )}
        {!formula.is_custom && (
          <Tooltip title="系统预设方剂">
            <Tag color="blue" icon={<FileTextOutlined size={14} />}>经典方剂</Tag>
          </Tooltip>
        )}
      </div>

      <Meta
        title={formula.name}
        description={formula.source ? `出处: ${formula.source}` : '无出处信息'}
      />

      <Divider style={{ margin: '12px 0' }} />

      <div className="herb-list">
        <p><b>组成:</b></p>
        <ul style={{ listStyleType: 'none', paddingLeft: 0 }}>
          {displayedHerbs.map((herb, index) => (
            <li key={index} style={{ marginBottom: 4 }}>
              {herb.herb_name} ({herb.dosage} {herb.unit})
              {herb.note && (
                <Tooltip title={herb.note}>
                  <Tag size="small" color="warning" style={{ marginLeft: 4 }}>{herb.note}</Tag>
                </Tooltip>
              )}
            </li>
          ))}
        </ul>
        {hasMoreHerbs && (
          <p style={{ color: '#1890ff', cursor: 'pointer', marginTop: 4 }}>
            显示全部 {formula.herbs.length} 味药材 <InfoOutlined size={14} />
          </p>
        )}
      </div>

      <Divider style={{ margin: '12px 0' }} />

      <div className="actions" style={{ display: 'flex', justifyContent: 'space-between' }}>
        <Button
          type="primary"
          size="small"
          onClick={(e) => {
            e.stopPropagation();
            onSelect && onSelect(formula);
          }}
        >
          选择此方剂
        </Button>
      </div>
    </Card>
  );
};

export default FormulaCard;