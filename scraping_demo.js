const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
require('dotenv').config();

// 配置参数
const CONFIG = {
  // 抓取常见疾病数据的URL
  DISEASES_URL: 'https://example.com/diseases', // 替换为实际URL
  // 抓取中药数据的URL
  HERBS_URL: 'https://example.com/herbs', // 替换为实际URL
  // 输出文件路径
  OUTPUT_DIR: './data',
  // 抓取延迟(毫秒)
  DELAY: 1000,
  // 数据库路径
  DB_PATH: process.env.SQLITE_DB_PATH || './clinic.db'
};

// 确保输出目录存在
if (!fs.existsSync(CONFIG.OUTPUT_DIR)) {
  fs.mkdirSync(CONFIG.OUTPUT_DIR, { recursive: true });
}

// 日志函数
function log(message) {
  console.log(`[${new Date().toLocaleTimeString()}] ${message}`);
}

// 延迟函数
async function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// 获取数据库连接 (Promise版本)
function getDbConnection() {
  return new Promise((resolve, reject) => {
    const db = new sqlite3.Database(CONFIG.DB_PATH, (err) => {
      if (err) {
        log(`数据库连接失败: ${err.message}`);
        reject(err);
      } else {
        log(`成功连接到数据库: ${CONFIG.DB_PATH}`);
        resolve(db);
      }
    });
  });
}

// 抓取常见疾病数据
async function scrapeDiseases() {
  log('开始抓取常见疾病数据...');
  const browser = await chromium.launch({ headless: false }); // 开发阶段使用非无头模式
  const page = await browser.newPage();
  let db;

  try {
    // 获取数据库连接
    db = await getDbConnection();

    // 导航到目标页面
    await page.goto(CONFIG.DISEASES_URL, { waitUntil: 'networkidle' });
    await delay(CONFIG.DELAY);

    // 这里是示例代码，实际抓取逻辑需要根据目标网站结构调整
    const diseases = await page.evaluate(() => {
      const items = [];
      // 假设疾病数据在class为'disease-item'的元素中
      document.querySelectorAll('.disease-item').forEach(item => {
        const name = item.querySelector('.disease-name')?.textContent.trim() || '';
        const type = item.querySelector('.disease-type')?.textContent.trim() || '';
        const description = item.querySelector('.disease-description')?.textContent.trim() || '';

        if (name && type) {
          items.push({
            name,
            type: type.includes('中医') ? '中医' : '西医',
            description
          });
        }
      });
      return items;
    });

    // 保存数据到JSON文件
    const outputPath = path.join(CONFIG.OUTPUT_DIR, 'diseases.json');
    fs.writeFileSync(outputPath, JSON.stringify(diseases, null, 2), 'utf-8');
    log(`成功抓取 ${diseases.length} 条疾病数据，保存至 ${outputPath}`);

    // 使用参数化查询插入数据库
    const insertPromise = new Promise((resolve, reject) => {
      db.serialize(() => {
        const stmt = db.prepare('INSERT OR IGNORE INTO diagnoses_catalog (name, type, description) VALUES (?, ?, ?)');
        let successCount = 0;

        diseases.forEach(disease => {
          stmt.run(
            disease.name,
            disease.type,
            disease.description,
            function(err) {
              if (err) {
                log(`插入疾病数据失败 (${disease.name}): ${err.message}`);
              } else {
                if (this.changes > 0) successCount++;
              }
            }
          );
        });

        stmt.finalize(err => {
          if (err) {
            reject(err);
          } else {
            resolve(successCount);
          }
        });
      });
    });

    const successCount = await insertPromise;
    log(`成功插入 ${successCount} 条疾病数据到数据库`);

    return diseases;
  } catch (error) {
    log(`抓取疾病数据失败: ${error.message}`);
    return [];
  } finally {
    if (db) db.close(); // 确保db存在再调用close
    await browser.close();
  }
}

// 抓取中药数据
async function scrapeHerbs() {
  log('开始抓取中药数据...');
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();
  let db;

  try {
    // 获取数据库连接
    db = await getDbConnection();

    // 导航到目标页面
    await page.goto(CONFIG.HERBS_URL, { waitUntil: 'networkidle' });
    await delay(CONFIG.DELAY);

    // 这里是示例代码，实际抓取逻辑需要根据目标网站结构调整
    const herbs = await page.evaluate(() => {
      const items = [];
      // 假设中药数据在class为'herb-item'的元素中
      document.querySelectorAll('.herb-item').forEach(item => {
        const name = item.querySelector('.herb-name')?.textContent.trim() || '';
        const properties = item.querySelector('.herb-properties')?.textContent.trim() || '';
        const meridians = item.querySelector('.herb-meridians')?.textContent.trim() || '';
        const functions = item.querySelector('.herb-functions')?.textContent.trim() || '';
        const indications = item.querySelector('.herb-indications')?.textContent.trim() || '';
        const contraindications = item.querySelector('.herb-contraindications')?.textContent.trim() || '';

        if (name) {
          items.push({
            name,
            properties,
            meridians,
            functions,
            indications,
            contraindications
          });
        }
      });
      return items;
    });

    // 保存数据到JSON文件
    const outputPath = path.join(CONFIG.OUTPUT_DIR, 'herbs.json');
    fs.writeFileSync(outputPath, JSON.stringify(herbs, null, 2), 'utf-8');
    log(`成功抓取 ${herbs.length} 条中药数据，保存至 ${outputPath}`);

    // 使用参数化查询插入数据库
    const insertPromise = new Promise((resolve, reject) => {
      db.serialize(() => {
        const stmt = db.prepare('INSERT OR IGNORE INTO herbs (name, properties, meridians, functions, indications, contraindications) VALUES (?, ?, ?, ?, ?, ?)');
        let successCount = 0;

        herbs.forEach(herb => {
          stmt.run(
            herb.name,
            herb.properties,
            herb.meridians,
            herb.functions,
            herb.indications,
            herb.contraindications,
            function(err) {
              if (err) {
                log(`插入中药数据失败 (${herb.name}): ${err.message}`);
              } else {
                if (this.changes > 0) successCount++;
              }
            }
          );
        });

        stmt.finalize(err => {
          if (err) {
            reject(err);
          } else {
            resolve(successCount);
          }
        });
      });
    });

    const successCount = await insertPromise;
    log(`成功插入 ${successCount} 条中药数据到数据库`);

    return herbs;
  } catch (error) {
    log(`抓取中药数据失败: ${error.message}`);
    return [];
  } finally {
    db.close();
    await browser.close();
  }
}

// 主函数
async function main() {
  log('开始数据抓取任务');

  // 检查数据库路径
  if (!CONFIG.DB_PATH || CONFIG.DB_PATH === './clinic.db') {
    log('错误: 请设置SQLITE_DB_PATH环境变量以指定数据库路径。');
    process.exit(1);
  }

  // Playwright已在devDependencies中，无需动态安装
  log('Playwright已安装');

  // 抓取数据
  await scrapeDiseases();
  await scrapeHerbs();

  log('数据抓取任务完成');
}

// 运行主函数
main().catch(error => {
  log(`程序执行错误: ${error.message}`);
  process.exit(1);
});