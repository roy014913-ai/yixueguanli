const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
require('dotenv').config();

// 获取数据库路径
const DB_PATH = process.env.SQLITE_DB_PATH || './clinic.db';
const SCHEMA_PATH = path.join(__dirname, '..', 'sqlite_schema.sql');

// 日志函数
function log(message) {
  console.log(`[${new Date().toLocaleTimeString()}] ${message}`);
}

// 检查环境变量
if (!process.env.SQLITE_DB_PATH) {
  log('警告: 未设置SQLITE_DB_PATH环境变量，将使用默认路径 ./clinic.db');
}

// 检查schema文件是否存在
if (!fs.existsSync(SCHEMA_PATH)) {
  log(`错误: 找不到数据库 schema 文件: ${SCHEMA_PATH}`);
  process.exit(1);
}

// 读取schema文件
let schema;
try {
  schema = fs.readFileSync(SCHEMA_PATH, 'utf8');
} catch (err) {
  log(`读取schema文件失败: ${err.message}`);
  process.exit(1);
}

// 连接数据库并执行schema
log(`开始初始化数据库: ${DB_PATH}`);
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    log(`数据库连接失败: ${err.message}`);
    process.exit(1);
  }

  // 执行schema
  db.exec(schema, (err) => {
    if (err) {
      log(`执行schema失败: ${err.message}`);
    } else {
      log('SQLite数据库初始化成功！');
    }
    db.close();
  });
});