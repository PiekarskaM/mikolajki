class Utils {
  static STORAGE_PREFIX = 'advent_calendar_';
  static serverNow = null;

  static async getCurrentTime() {
    try {
      const response = await fetch(CONFIG.TIME_API_URL, { cache: 'no-store' });
      if (!response.ok) throw new Error('API error');
      const data = await response.json();
      return new Date(data.year, data.month - 1, data.day, data.hour, data.minute, data.seconds);
    } catch (err) {
      console.warn('⚠️ Nie mogę połączyć się z Time API, używam systemowego czasu');
      return new Date();
    }
  }

  static async refreshNow() {
    this.serverNow = await this.getCurrentTime();
    return this.serverNow;
  }

  static isDayUnlocked(dayDate) {
    if (CONFIG.COOKIES) return true;

    const [year, month, day] = dayDate.split('-').map(Number);
    const targetDate = new Date(year, month - 1, day);

    const now = new Date(this.serverNow ?? Date.now());
    now.setHours(0, 0, 0, 0);

    return now >= targetDate;
  }

  static getDayState(day) {
    const key = `${this.STORAGE_PREFIX}day${day}`;
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : {
      day,
      unlocked: this.isDayUnlocked(CONFIG.DAYS[day - 1].date),
      solved: false,
      answer: null,
      imageUrl: null,
      attempts: 0,
      hintShown: false
    };
  }

  static saveDayState(day, state) {
    const key = `${this.STORAGE_PREFIX}day${day}`;
    localStorage.setItem(key, JSON.stringify(state));
  }

  static getAllDaysState() {
    const states = [];
    for (let day = 1; day <= CONFIG.DAYS.length; day++) {
      states.push(this.getDayState(day));
    }
    return states;
  }

  static clearAllData() {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(this.STORAGE_PREFIX)) {
        localStorage.removeItem(key);
        i--;
      }
    }
  }

  static formatDate(date) {
    const options = { weekday: 'long', day: 'numeric', month: 'long' };
    return new Date(date).toLocaleDateString('pl-PL', options);
  }

  static printEasterEgg() {
    const egg = `
%c
  🎄 Witaj, Kochany Programisto! 🎄

  Każde zdjęcie jest zaszyfrowane AES-256-GCM,
  klucz wyprowadzony z Waszych odpowiedzi
  za pomocą PBKDF2 + SHA-256.
  Powodzenia w rozwiązywaniu! 💚💛

%c`;
    console.log(
      egg,
      'font-size: 14px; font-weight: bold; color: #d4af37;',
      'font-size: 14px; color: #d4af37;'
    );
  }

  static decodeBase64(str) {
    try {
      return atob(str);
    } catch (e) {
      console.error('Błąd dekodowania Base64:', e);
      return '';
    }
  }

  static recordAttempt(day) {
    const dayState = this.getDayState(day);
    dayState.attempts = (dayState.attempts || 0) + 1;
    this.saveDayState(day, dayState);
    return dayState.attempts;
  }

  static markHintAsShown(day) {
    const dayState = this.getDayState(day);
    dayState.hintShown = true;
    this.saveDayState(day, dayState);
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = Utils;
} else {
  window.Utils = Utils;
}
