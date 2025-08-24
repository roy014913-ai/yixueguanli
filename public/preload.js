// public/preload.js
const { contextBridge, ipcRenderer } = require('electron');

// 数据库操作API
const dbAPI = {
  /**
   * 执行数据库修改操作
   * @param {string} sql - SQL语句
   * @param {Array} params - 参数数组
   * @returns {Promise<Object>} 结果
   */
  execute: (sql, params = []) => {
    return new Promise((resolve, reject) => {
      const channel = 'db:execute';
      const replyChannel = 'db:execute:reply';

      // 发送请求
      ipcRenderer.send(channel, { sql, params });

      // 监听回复
      const listener = (event, result) => {
        ipcRenderer.removeListener(replyChannel, listener);
        if (result.success) {
          resolve(result.data);
        } else {
          reject(new Error(result.error));
        }
      };

      ipcRenderer.on(replyChannel, listener);
    });
  },

  /**
   * 执行数据库查询操作
   * @param {string} sql - SQL语句
   * @param {Array} params - 参数数组
   * @returns {Promise<Array>} 查询结果
   */
  query: (sql, params = []) => {
    return new Promise((resolve, reject) => {
      const channel = 'db:query';
      const replyChannel = 'db:query:reply';

      // 发送请求
      ipcRenderer.send(channel, { sql, params });

      // 监听回复
      const listener = (event, result) => {
        ipcRenderer.removeListener(replyChannel, listener);
        if (result.success) {
          resolve(result.data);
        } else {
          reject(new Error(result.error));
        }
      };

      ipcRenderer.on(replyChannel, listener);
    });
  },

  /**
   * 执行数据库事务
   * @param {Array} queries - 查询数组
   * @returns {Promise<Array>} 结果数组
   */
  transaction: (queries) => {
    return new Promise((resolve, reject) => {
      const channel = 'db:transaction';
      const replyChannel = 'db:transaction:reply';

      // 发送请求
      ipcRenderer.send(channel, { queries });

      // 监听回复
      const listener = (event, result) => {
        ipcRenderer.removeListener(replyChannel, listener);
        if (result.success) {
          resolve(result.data);
        } else {
          reject(new Error(`${result.error} (索引: ${result.index})`));
        }
      };

      ipcRenderer.on(replyChannel, listener);
    });
  }
};

// 系统对话框API
const dialogAPI = {
  /**
   * 显示错误对话框
   * @param {string} title - 标题
   * @param {string} message - 消息
   * @returns {Promise<void>} 
   */
  showErrorBox: (title, message) => {
    return new Promise((resolve) => {
      ipcRenderer.send('dialog:error', { title, message });
      ipcRenderer.once('dialog:error:reply', resolve);
    });
  },

  /**
   * 显示消息对话框
   * @param {string} title - 标题
   * @param {string} message - 消息
   * @returns {Promise<void>} 
   */
  showMessageBox: (title, message) => {
    return new Promise((resolve) => {
      ipcRenderer.send('dialog:message', { title, message });
      ipcRenderer.once('dialog:message:reply', resolve);
    });
  }
};

// 暴露API到渲染进程
contextBridge.exposeInMainWorld('electronAPI', {
  db: dbAPI,
  dialog: dialogAPI,

  /**
   * 应用退出
   * @returns {void}
   */
  quit: () => {
    ipcRenderer.send('app:quit');
  },

  /**
   * 打开开发者工具
   * @returns {void}
   */
  openDevTools: () => {
    ipcRenderer.send('app:devtools');
  }
});

// 监听应用退出请求
ipcRenderer.on('app:quit', () => {
  // 可以在这里添加清理逻辑
  window.close();
});

// 监听开发者工具请求
ipcRenderer.on('app:devtools', () => {
  window.openDevTools();
});

// 对话框监听
ipcRenderer.on('dialog:error', (event, { title, message }) => {
  alert(`${title}: ${message}`);
  ipcRenderer.send('dialog:error:reply');
});

ipcRenderer.on('dialog:message', (event, { title, message }) => {
  alert(`${title}: ${message}`);
  ipcRenderer.send('dialog:message:reply');
});