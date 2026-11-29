const CONFIG = {
  COOKIES: false,

  TIME_API_URL: 'https://www.timeapi.io/api/Time/current/zone?timeZone=Europe/Warsaw',

  DAYS: [
    {day: 1, word: 'Pierwszy', date: '2026-11-30', title: '🎄 Dzień 1', question: '', hint: '', memory: ''},
    {day: 2, word: 'Drugi', date: '2026-12-01', title: '🎅 Dzień 2', question: '', hint: '', memory: ''},
    {day: 3, word: 'Trzeci', date: '2026-12-02', title: '⛄ Dzień 3', question: '', hint: '', memory: ''},
    {day: 4, word: 'Czwarty', date: '2026-12-03', title: '🎁 Dzień 4', question: '', hint: '', memory: ''},
    {day: 5, word: 'Piąty', date: '2026-12-04', title: '🌟 Dzień 5', question: '', hint: '', memory: ''},
    {day: 6, word: 'Szósty', date: '2026-12-05', title: '❄️ Dzień 6', question: '', hint: '', memory: ''},
    {day: 7, word: 'Siódmy', date: '2026-12-06', title: '🎉 Dzień 7', question: '', hint: '', memory: '', isFinal: true}
  ]
};

CONFIG.DAYS.forEach(d => Object.assign(d, SECRETS[`day${d.day}`]));

if (typeof module !== 'undefined' && module.exports) {
  module.exports = CONFIG;
} else {
  window.CONFIG = CONFIG;
}
