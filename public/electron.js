// public/electron.js
const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');

// 确保数据目录存在
const dataDir = path.join(app.getPath('userData'), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// 数据库连接
const dbPath = path.join(dataDir, 'clinic_management.db');
let db;

// 初始化数据库
function initializeDatabase() {
  return new Promise((resolve, reject) => {
    db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error('数据库连接失败:', err);
        reject(err);
      } else {
        console.log(`数据库连接成功: ${dbPath}`);
        // 在这里可以添加数据库迁移或初始化逻辑
        resolve(db);
      }
    });
  });
}

// 创建窗口函数
function createWindow() {
  // 创建浏览器窗口
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false
    },
    icon: path.join(__dirname, 'favicon.ico'),
    title: '诊所管理系统'
  });

  // 加载应用的index.html
  mainWindow.loadFile(path.join(__dirname, '../src/index.html'));

  // 打开开发者工具
  // mainWindow.webContents.openDevTools();

  // 窗口关闭事件
  mainWindow.on('closed', () => {
    // 关闭数据库连接
    if (db) {
      db.close((err) => {
        if (err) {
          console.error('数据库关闭失败:', err);
        } else {
          console.log('数据库已关闭');
        }
      });
    }
  });

  return mainWindow;
}

// 应用就绪事件
app.whenReady().then(async () => {
  try {
    // 初始化数据库
    await initializeDatabase();
    // 创建窗口
    createWindow();

    // 当应用激活时（macOS）
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  } catch (error) {
    console.error('应用初始化失败:', error);
    dialog.showErrorBox('初始化失败', `无法初始化应用: ${error.message}`);
    app.quit();
  }
});

// 所有窗口关闭事件
app.on('window-all-closed', () => {
  // 在macOS上，除非用户用Cmd+Q退出，否则绝大部分应用及其菜单栏会保持激活
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// 通用数据库执行接口
ipcMain.on('db:execute', (event, { sql, params }) => {
  if (!db) {
    event.reply('db:execute:reply', {
      success: false,
      error: '数据库未连接'
    });
    return;
  }

  db.run(sql, params, function(err) {
    if (err) {
      console.error('数据库执行失败:', err);
      event.reply('db:execute:reply', {
        success: false,
        error: err.message
      });
    } else {
      event.reply('db:execute:reply', {
        success: true,
        data: {
          lastInsertRowid: this.lastID,
          changes: this.changes
        }
      });
    }
  });
});

// 通用数据库查询接口
ipcMain.on('db:query', (event, { sql, params }) => {
  if (!db) {
    event.reply('db:query:reply', {
      success: false,
      error: '数据库未连接'
    });
    return;
  }

  db.all(sql, params, (err, rows) => {
    if (err) {
      console.error('数据库查询失败:', err);
      event.reply('db:query:reply', {
        success: false,
        error: err.message
      });
    } else {
      event.reply('db:query:reply', {
        success: true,
        data: rows
      });
    }
  });
});

// 数据库事务接口
ipcMain.on('db:transaction', (event, { queries }) => {
  if (!db) {
    event.reply('db:transaction:reply', {
      success: false,
      error: '数据库未连接'
    });
    return;
  }

  db.serialize(() => {
    db.run('BEGIN TRANSACTION');

    let errorOccurred = false;
    let errorIndex = -1;
    const results = [];

    function executeNext(index) {
      if (index >= queries.length) {
        // 所有查询执行完毕
        if (errorOccurred) {
          db.run('ROLLBACK', (err) => {
            if (err) {
              console.error('事务回滚失败:', err);
              event.reply('db:transaction:reply', {
                success: false,
                error: `回滚失败: ${err.message}`,
                index: errorIndex
              });
            } else {
              event.reply('db:transaction:reply', {
                success: false,
                error: '事务执行失败，已回滚',
                index: errorIndex
              });
            }
          });
        } else {
          db.run('COMMIT', (err) => {
            if (err) {
              console.error('事务提交失败:', err);
              event.reply('db:transaction:reply', {
                success: false,
                error: err.message
              });
            } else {
              event.reply('db:transaction:reply', {
                success: true,
                data: results
              });
            }
          });
        }
        return;
      }

      const { sql, params, type = 'run' } = queries[index];

      if (errorOccurred) {
        executeNext(index + 1);
        return;
      }

      if (type === 'run') {
        db.run(sql, params, function(err) {
          if (err) {
            errorOccurred = true;
            errorIndex = index;
            console.error('事务执行失败:', err);
            db.run('ROLLBACK', () => {
              event.reply('db:transaction:reply', {
                success: false,
                error: err.message,
                index
              });
            });
          } else {
            results.push({
              lastInsertRowid: this.lastID,
              changes: this.changes
            });
            executeNext(index + 1);
          }
        });
      } else if (type === 'all') {
        db.all(sql, params, (err, rows) => {
          if (err) {
            errorOccurred = true;
            console.error('事务查询失败:', err);
            db.run('ROLLBACK', () => {
              event.reply('db:transaction:reply', {
                success: false,
                error: err.message,
                index
              });
            });
          } else {
            results.push(rows);
            executeNext(index + 1);
          }
        });
      } else {
        errorOccurred = true;
        console.error('不支持的查询类型:', type);
        db.run('ROLLBACK', () => {
          event.reply('db:transaction:reply', {
            success: false,
            error: `不支持的查询类型: ${type}`,
            index
          });
        });
      }
    }

    executeNext(0);
  });
});

// 应用退出前确保数据库关闭
app.on('will-quit', () => {
  if (db) {
    db.close((err) => {
      if (err) {
        console.error('数据库关闭失败:', err);
      } else {
        console.log('数据库已关闭');
      }
    });
  }
});