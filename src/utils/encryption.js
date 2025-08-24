// src/utils/encryption.js
import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;  // 128 bits
const SALT_LENGTH = 64;  // 512 bits
const TAG_LENGTH = 16;  // 128 bits
const KEY_LENGTH = 32;  // 256 bits

/**
 * 从密码和盐生成密钥
 * @param {string} password - 密码
 * @param {Buffer} salt - 盐
 * @returns {Buffer} 生成的密钥
 */
function generateKey(password, salt) {
  return crypto.pbkdf2Sync(password, salt, 100000, KEY_LENGTH, 'sha512');
}

/**
 * 加密工具
 */
export const encryptionUtil = {
  /**
   * 加密文本
   * @param {string} text - 要加密的文本
   * @param {string} password - 密码
   * @returns {string} 加密后的数据（base64编码）
   */
  encrypt(text, password) {
    if (typeof text !== 'string') {
      throw new Error('要加密的文本必须是字符串');
    }

    if (typeof password !== 'string' || password.length < 8) {
      throw new Error('密码必须是至少8个字符的字符串');
    }

    // 生成随机盐
    const salt = crypto.randomBytes(SALT_LENGTH);
    // 生成密钥
    const key = generateKey(password, salt);
    // 生成随机IV
    const iv = crypto.randomBytes(IV_LENGTH);
    // 创建加密器
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
    // 加密数据
    let encrypted = cipher.update(text, 'utf8', 'base64');
    encrypted += cipher.final('base64');
    // 获取认证标签
    const tag = cipher.getAuthTag();

    // 组合盐、IV、标签和加密数据
    return Buffer.concat([salt, iv, tag, Buffer.from(encrypted, 'base64')]).toString('base64');
  },

  /**
   * 解密数据
   * @param {string} encryptedData - 加密的数据（base64编码）
   * @param {string} password - 密码
   * @returns {string} 解密后的文本
   */
  decrypt(encryptedData, password) {
    if (typeof encryptedData !== 'string') {
      throw new Error('要解密的数据必须是字符串');
    }

    if (typeof password !== 'string') {
      throw new Error('密码必须是字符串');
    }

    try {
      // 解码base64数据
      const buffer = Buffer.from(encryptedData, 'base64');
      // 提取盐
      const salt = buffer.slice(0, SALT_LENGTH);
      // 提取IV
      const iv = buffer.slice(SALT_LENGTH, SALT_LENGTH + IV_LENGTH);
      // 提取标签
      const tag = buffer.slice(SALT_LENGTH + IV_LENGTH, SALT_LENGTH + IV_LENGTH + TAG_LENGTH);
      // 提取密文
      const encrypted = buffer.slice(SALT_LENGTH + IV_LENGTH + TAG_LENGTH);

      // 生成密钥
      const key = generateKey(password, salt);
      // 创建解密器
      const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
      // 设置认证标签
      decipher.setAuthTag(tag);
      // 解密数据
      let decrypted = decipher.update(encrypted, null, 'utf8');
      decrypted += decipher.final('utf8');

      return decrypted;
    } catch (error) {
      console.error('解密失败:', error);
      throw new Error('解密失败，请检查密码是否正确或数据是否完整');
    }
  }
};