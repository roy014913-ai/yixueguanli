const { Client } = require('@notionhq/client');
require('dotenv').config();

// 检查环境变量
if (!process.env.NOTION_TOKEN) {
  console.error('错误: NOTION_TOKEN 环境变量未设置。请在 .env 文件中配置。');
  process.exit(1);
}
if (!process.env.NOTION_PARENT_PAGE_ID) {
  console.error('错误: NOTION_PARENT_PAGE_ID 环境变量未设置。请在 .env 文件中配置。');
  process.exit(1);
}

// 初始化Notion客户端
const notion = new Client({
  auth: process.env.NOTION_TOKEN,
});

// 父页面ID
const PARENT_PAGE_ID = process.env.NOTION_PARENT_PAGE_ID;

// 错误处理工具函数
function handleError(error, operation) {
  console.error(`[错误] ${operation} 失败:`, error.message);
  process.exit(1);
}

// 创建患者数据库
async function createPatientsDatabase() {
  try {
    const response = await notion.databases.create({
      parent: { page_id: PARENT_PAGE_ID },
      title: [
        {
          type: 'text',
          text: { content: '患者信息' }
        }
      ],
      properties: {
        '姓名': {
          title: {}
        },
        '性别': {
          select: {
            options: [
              { name: '男', color: 'blue' },
              { name: '女', color: 'pink' }
            ]
          }
        },
        '生日': {
          date: {}
        },
        '电话': {
          phone_number: {}
        },
        '过敏史': {
          rich_text: {}
        },
        '创建时间': {
          created_time: {}
        }
      }
    });
    console.log('患者数据库创建成功:', response.id);
    return response.id;
  } catch (error) {
    handleError(error, '创建患者数据库');
    return null;
  }
}

// 创建诊断库数据库
async function createDiagnosesCatalogDatabase() {
  try {
    const response = await notion.databases.create({
      parent: { page_id: PARENT_PAGE_ID },
      title: [
        {
          type: 'text',
          text: { content: '诊断库' }
        }
      ],
      properties: {
        '诊断名称': {
          title: {}
        },
        '诊断类型': {
          select: {
            options: [
              { name: '中医', color: 'green' },
              { name: '西医', color: 'purple' }
            ]
          }
        },
        '描述': {
          rich_text: {}
        }
      }
    });
    console.log('诊断库数据库创建成功:', response.id);
    return response.id;
  } catch (error) {
    handleError(error, '创建诊断库数据库');
    return null;
  }
}

// 创建病历数据库
async function createMedicalRecordsDatabase(patientsDbId, diagnosesDbId) {
  try {
    const response = await notion.databases.create({
      parent: { page_id: PARENT_PAGE_ID },
      title: [
        {
          type: 'text',
          text: { content: '病历记录' }
        }
      ],
      properties: {
        '病历编号': {
          title: {}
        },
        '患者': {
          relation: {
            database_id: patientsDbId,
            type: 'single'
          }
        },
        '就诊日期': {
          date: {}
        },
        '中医诊断': {
          relation: {
            database_id: diagnosesDbId,
            type: 'single'
          }
        },
        '西医诊断': {
          relation: {
            database_id: diagnosesDbId,
            type: 'single'
          }
        },
        '主诉': {
          rich_text: {}
        },
        '现病史': {
          rich_text: {}
        },
        '既往史': {
          rich_text: {}
        },
        '体格检查': {
          rich_text: {}
        },
        '处理意见': {
          rich_text: {}
        }
      }
    });
    console.log('病历数据库创建成功:', response.id);
    return response.id;
  } catch (error) {
    handleError(error, '创建病历数据库');
    return null;
  }
}

// 创建中药资料库
async function createHerbsDatabase() {
  try {
    const response = await notion.databases.create({
      parent: { page_id: PARENT_PAGE_ID },
      title: [
        {
          type: 'text',
          text: { content: '中药资料' }
        }
      ],
      properties: {
        '中药名称': {
          title: {}
        },
        '性味归经': {
          rich_text: {}
        },
        '功效': {
          rich_text: {}
        },
        '主治': {
          rich_text: {}
        },
        '用法用量': {
          rich_text: {}
        },
        '禁忌': {
          rich_text: {}
        }
      }
    });
    console.log('中药资料库创建成功:', response.id);
    return response.id;
  } catch (error) {
    handleError(error, '创建中药资料库');
    return null;
  }
}

// 创建药品库数据库
async function createMedicinesDatabase() {
  try {
    const response = await notion.databases.create({
      parent: { page_id: PARENT_PAGE_ID },
      title: [
        { type: 'text', text: { content: '药品库' } }
      ],
      properties: {
        '通用名': { title: {} },
        '商品名': { rich_text: {} },
        '规格': { rich_text: {} },
        '厂家': { rich_text: {} },
        '库存': { number: {} },
        '进货价': { number: {} },
        '零售价': { number: {} },
        '药品类型': {
          select: {
            options: [
              { name: '中药', color: 'green' },
              { name: '西药', color: 'blue' }
            ]
          }
        }
      }
    });
    console.log('药品库数据库创建成功:', response.id);
    return response.id;
  } catch (error) {
    handleError(error, '创建药品库数据库');
    return null;
  }
}

// 创建中药处方数据库
async function createHerbalPrescriptionsDatabase(medicalRecordsDbId, herbsDbId) {
  try {
    const response = await notion.databases.create({
      parent: { page_id: PARENT_PAGE_ID },
      title: [
        {
          type: 'text',
          text: { content: '中药处方' }
        }
      ],
      properties: {
        '处方编号': {
          title: {}
        },
        '关联病历': {
          relation: {
            database_id: medicalRecordsDbId,
            type: 'single'
          }
        },
        '开具日期': {
          date: {}
        },
        '方剂名称': {
          rich_text: {}
        },
        '中药组成': {
          relation: {
            database_id: herbsDbId,
            type: 'multi'
          }
        },
        '剂数': {
          number: {}
        },
        '用法用量': {
          rich_text: {}
        }
      }
    });
    console.log('中药处方数据库创建成功:', response.id);
    return response.id;
  } catch (error) {
    handleError(error, '创建中药处方数据库');
    return null;
  }
}

// 创建西药处方数据库
async function createWesternPrescriptionsDatabase(medicalRecordsDbId, medicinesDbId) {
  try {
    const response = await notion.databases.create({
      parent: { page_id: PARENT_PAGE_ID },
      title: [
        {
          type: 'text',
          text: { content: '西药处方' }
        }
      ],
      properties: {
        '处方编号': {
          title: {}
        },
        '关联病历': {
          relation: {
            database_id: medicalRecordsDbId,
            type: 'single'
          }
        },
        '开具日期': {
          date: {}
        },
        '药品': {
          relation: {
            database_id: medicinesDbId,
            type: 'multi'
          }
        },
        '用法用量': {
          rich_text: {}
        },
        '用药天数': {
          number: {}
        }
      }
    });
    console.log('西药处方数据库创建成功:', response.id);
    return response.id;
  } catch (error) {
    handleError(error, '创建西药处方数据库');
    return null;
  }
}

// 主函数
async function main() {
  // 1. 创建基础数据库
  const patientsDbId = await createPatientsDatabase();
  if (!patientsDbId) return;

  const diagnosesDbId = await createDiagnosesCatalogDatabase();
  if (!diagnosesDbId) return;

  const herbsDbId = await createHerbsDatabase();
  if (!herbsDbId) return;

  const medicinesDbId = await createMedicinesDatabase();
  if (!medicinesDbId) return;

  // 2. 创建依赖其他数据库的关联数据库
  const medicalRecordsDbId = await createMedicalRecordsDatabase(patientsDbId, diagnosesDbId);
  if (!medicalRecordsDbId) return;

  const herbalPrescriptionsDbId = await createHerbalPrescriptionsDatabase(medicalRecordsDbId, herbsDbId);
  if (!herbalPrescriptionsDbId) return;

  const westernPrescriptionsDbId = await createWesternPrescriptionsDatabase(medicalRecordsDbId, medicinesDbId);
  if (!westernPrescriptionsDbId) return;

  console.log('所有数据库创建完成！');
}

// 运行主函数
main().catch(console.error);