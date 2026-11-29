class CryptoUtils {
  static ITERATIONS = 100000;
  static SALT_SIZE = 16;
  static IV_SIZE = 12;
  static TAG_SIZE = 16;

  static normalizeAnswer(answer) {
    if (typeof answer !== 'string') return '';
    return answer
      .toLowerCase()
      .replace(/ł/g, 'l')
      .trim()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^\w\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  static async deriveKey(password, salt) {
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      enc.encode(password),
      'PBKDF2',
      false,
      ['deriveBits']
    );

    const bits = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: salt,
        iterations: this.ITERATIONS,
        hash: 'SHA-256'
      },
      keyMaterial,
      256
    );

    return crypto.subtle.importKey(
      'raw',
      bits,
      'AES-GCM',
      false,
      ['decrypt']
    );
  }

  static async decrypt(encryptedData, password) {
    const normalizedPassword = this.normalizeAnswer(password);

    const dataView = new Uint8Array(encryptedData);
    const salt = dataView.slice(0, this.SALT_SIZE);
    const iv = dataView.slice(this.SALT_SIZE, this.SALT_SIZE + this.IV_SIZE);
    const ciphertextWithTag = dataView.slice(this.SALT_SIZE + this.IV_SIZE);

    try {
      const key = await this.deriveKey(normalizedPassword, salt);

      const decrypted = await crypto.subtle.decrypt(
        {
          name: 'AES-GCM',
          iv: iv
        },
        key,
        ciphertextWithTag
      );

      return decrypted;
    } catch (err) {
      throw new Error('Deszyfrowanie nie powiodło się - zła odpowiedź lub uszkodzony plik');
    }
  }

  static async hashString(str) {
    const enc = new TextEncoder();
    const hashBuffer = await crypto.subtle.digest('SHA-256', enc.encode(str));
    return this.bufferToHex(hashBuffer);
  }

  static bufferToHex(buffer) {
    return Array.from(new Uint8Array(buffer))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }

  static async fetchEncryptedFile(filename) {
    const response = await fetch(`encrypted/${filename}`);
    if (!response.ok) {
      throw new Error(`Błąd pobierania pliku: ${filename}`);
    }
    return response.arrayBuffer();
  }

  static async decryptImage(filename, password) {
    try {
      const encryptedData = await this.fetchEncryptedFile(filename);
      const decryptedData = await this.decrypt(encryptedData, password);
      const blob = new Blob([decryptedData], { type: 'image/jpeg' });
      return URL.createObjectURL(blob);
    } catch (err) {
      console.error('Błąd deszyfrowania zdjęcia:', err);
      throw err;
    }
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = CryptoUtils;
} else {
  window.CryptoUtils = CryptoUtils;
}
