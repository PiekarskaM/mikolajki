class AdventCalendar {
  constructor() {
    this.currentDay = null;
    this.selectedDay = null;
    this.initialized = false;
  }

  async init() {
    console.log('🎄 Inicjalizacja Kalendarza Mikołajkowego...');

    Utils.printEasterEgg();

    await this.updateCurrentDay();

    this.render();

    this.attachEventListeners();

    this.initialized = true;
    console.log('✅ Aplikacja gotowa!');
  }

  async updateCurrentDay() {
    const now = await Utils.refreshNow();
    const days = CONFIG.DAYS;

    for (const dayData of days) {
      const dayDate = new Date(dayData.date);
      dayDate.setHours(23, 59, 59, 999);

      if (now <= dayDate) {
        this.currentDay = dayData.day;
        return;
      }
    }

    this.currentDay = days.length;
  }

  pickDefaultDay() {
    const unlocked = CONFIG.DAYS.filter(d => Utils.isDayUnlocked(d.date));
    if (unlocked.length === 0) return null;
    const open = unlocked.find(d => !Utils.getDayState(d.day).solved);
    return (open || unlocked[unlocked.length - 1]).day;
  }

  render() {
    const selected = CONFIG.DAYS.find(d => d.day === this.selectedDay && Utils.isDayUnlocked(d.date));
    if (!selected) this.selectedDay = this.pickDefaultDay();

    this.renderTiles();
    this.renderPanel();
    this.restoreSolvedImage();
  }

  renderTiles() {
    const container = document.getElementById('days-container');
    container.innerHTML = CONFIG.DAYS.map(dayData => {
      const isUnlocked = Utils.isDayUnlocked(dayData.date);
      const isSolved = isUnlocked && Utils.getDayState(dayData.day).solved;
      const state = !isUnlocked ? 'locked' : isSolved ? 'solved' : 'available';
      const icon = !isUnlocked ? '🔒' : isSolved ? '✓' : '🎁';
      const classes = ['day-tile', state];
      if (dayData.isFinal) classes.push('final-day');
      if (dayData.day === this.selectedDay) classes.push('selected');

      return `
        <button type="button" class="${classes.join(' ')}" data-day="${dayData.day}" ${isUnlocked ? '' : 'disabled'}>
          <span class="tile-icon">${icon}</span>
          <span class="day-number">${dayData.word}</span>
          <span class="day-date">${this.formatDayDate(dayData.date)}</span>
          ${dayData.isFinal ? '<span class="day-tag">🎅 Mikołajki</span>' : ''}
        </button>
      `;
    }).join('');
  }

  renderPanel() {
    const panel = document.getElementById('day-panel');
    const dayData = CONFIG.DAYS.find(d => d.day === this.selectedDay);

    if (!dayData) {
      const first = CONFIG.DAYS[0];
      panel.innerHTML = `
        <div class="day-content panel-empty">
          <p>Pierwsze okienko otworzy się ${this.formatDayDate(first.date)} ✨</p>
        </div>
      `;
      return;
    }

    const dayState = Utils.getDayState(dayData.day);

    if (dayState.solved) {
      panel.innerHTML = `
        <div class="day-content solved">
          <div class="day-header">
            <h3>${dayData.title}</h3>
          </div>
          <div class="image-container">
            <img data-solved-image="${dayData.day}" alt="Zdjęcie dnia ${dayData.day}" />
            <button type="button" class="btn-enlarge" title="Powiększ zdjęcie" data-day="${dayData.day}">🔍</button>
          </div>
          <div class="memory-container">
            ${dayData.memory}
          </div>
          ${dayData.hint && !dayState.hintShown ? `<button type="button" class="btn btn-hint" data-day="${dayData.day}">💡 Zobacz podpowiedź</button>` : ''}
          ${dayData.hint && dayState.hintShown ? `<div class="hint-box">${dayData.hint}</div>` : ''}
        </div>
      `;
      return;
    }

    const canShowHint = dayState.attempts >= 3;
    const hintText = dayState.hintShown ? dayData.hint : null;

    panel.innerHTML = `
      <div class="day-content unlocked-content">
        <div class="day-header">
          <h3>${dayData.title}</h3>
        </div>
        <div class="question-container">
          <p class="question">${dayData.question}</p>
          <form data-day="${dayData.day}">
            <input
              type="text"
              class="answer-input"
              placeholder="Wpisz odpowiedź..."
              autocomplete="off"
            />
            <button type="submit" class="btn btn-primary">
              Sprawdź
            </button>
          </form>
          <div class="error-message" style="display: none;"></div>
          ${canShowHint ? `<button type="button" class="btn btn-hint" data-day="${dayData.day}">💡 Pokaż podpowiedź</button>` : ''}
          ${hintText ? `<div class="hint-box">${hintText}</div>` : ''}
        </div>
      </div>
    `;
  }

  async restoreSolvedImage() {
    const day = this.selectedDay;
    const dayState = day && Utils.getDayState(day);
    if (!dayState || !dayState.solved || !dayState.answer) return;

    try {
      const imageUrl = await CryptoUtils.decryptImage(`day${day}.enc`, dayState.answer);
      const img = document.querySelector(`img[data-solved-image="${day}"]`);
      if (img) img.src = imageUrl;
    } catch (err) {
      console.error(`Nie udało się przywrócić zdjęcia dnia ${day}:`, err);
    }
  }

  formatDayDate(dateStr) {
    const [year, month, day] = dateStr.split('-').map(Number);
    return new Date(year, month - 1, day).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long' });
  }

  async handleAnswerSubmit(e) {
    e.preventDefault();

    const form = e.target;
    const day = parseInt(form.dataset.day);
    const input = form.querySelector('.answer-input');
    const answer = input.value;
    const errorDiv = form.parentElement.querySelector('.error-message');

    if (!answer.trim()) {
      this.showError(errorDiv, 'Wpisz odpowiedź!');
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Sprawdzam...';

    try {
      await CryptoUtils.decryptImage(`day${day}.enc`, answer);

      const dayState = Utils.getDayState(day);
      dayState.solved = true;
      dayState.answer = answer;
      dayState.attempts = 0;
      dayState.hintShown = false;
      Utils.saveDayState(day, dayState);

      this.render();

      if (CONFIG.DAYS[day - 1].isFinal) {
        this.showConfetti();
      }

    } catch (err) {
      console.error('Błąd deszyfrowania:', err);

      const attempts = Utils.recordAttempt(day);

      this.showError(errorDiv, '❌ Zła odpowiedź! Spróbuj jeszcze raz.');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Sprawdź';
      input.focus();

      if (attempts >= 3) {
        this.render();
      }
    }
  }

  showError(element, message) {
    element.textContent = message;
    element.style.display = 'block';
    setTimeout(() => {
      element.style.display = 'none';
    }, 4000);
  }

  showLightbox(day) {
    const dayState = Utils.getDayState(day);
    if (!dayState.solved) return;

    const img = document.querySelector(`img[data-solved-image="${day}"]`);
    if (!img || !img.src) return;

    const modal = document.getElementById('lightbox-modal');
    if (!modal) {
      this.createLightboxModal();
    }

    const lightboxImg = document.getElementById('lightbox-image');
    if (lightboxImg) {
      lightboxImg.src = img.src;
      lightboxImg.alt = `Zdjęcie powiększone dnia ${day}`;
    }

    const modalEl = document.getElementById('lightbox-modal');
    if (modalEl) {
      modalEl.style.display = 'flex';
      document.body.style.overflow = 'hidden';
    }
  }

  closeLightbox() {
    const modal = document.getElementById('lightbox-modal');
    if (modal) {
      modal.style.display = 'none';
      document.body.style.overflow = 'auto';
    }
  }

  createLightboxModal() {
    if (document.getElementById('lightbox-modal')) return;

    const modal = document.createElement('div');
    modal.id = 'lightbox-modal';
    modal.className = 'lightbox-modal';
    modal.innerHTML = `
      <div class="lightbox-container">
        <button class="lightbox-close" title="Zamknij" aria-label="Zamknij">✕</button>
        <img id="lightbox-image" class="lightbox-image" src="" alt="Powiększone zdjęcie" />
      </div>
    `;
    document.body.appendChild(modal);
  }

  attachEventListeners() {
    document.addEventListener('submit', (e) => {
      if (e.target.dataset.day) {
        this.handleAnswerSubmit(e);
      }
    });

    document.addEventListener('click', (e) => {
      const tile = e.target.closest('.day-tile');
      if (tile && !tile.disabled) {
        this.selectedDay = parseInt(tile.dataset.day);
        this.render();
      }
    });

    document.addEventListener('click', (e) => {
      if (e.target.classList.contains('btn-hint')) {
        e.preventDefault();
        const day = parseInt(e.target.dataset.day);
        Utils.markHintAsShown(day);
        this.render();
      }
    });

    document.addEventListener('click', (e) => {
      if (e.target.classList.contains('btn-enlarge')) {
        const day = parseInt(e.target.dataset.day);
        this.showLightbox(day);
      }
    });

    document.addEventListener('click', (e) => {
      if (e.target.id === 'lightbox-modal' || e.target.classList.contains('lightbox-close')) {
        this.closeLightbox();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.closeLightbox();
      }
    });

    const resetBtn = document.getElementById('reset-btn');
    if (resetBtn && CONFIG.COOKIES) {
      resetBtn.hidden = false;
      resetBtn.addEventListener('click', () => {
        if (confirm('Wyczyścić wszystkie dane? (do testowania)')) {
          Utils.clearAllData();
          location.reload();
        }
      });
    }
  }

  showConfetti() {
    const canvas = document.getElementById('confetti-canvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const confetti = [];
    const colors = ['#d4af37', '#ff6b9d', '#4ecdc4', '#44af69', '#f7b731'];

    for (let i = 0; i < 100; i++) {
      confetti.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height - canvas.height,
        size: Math.random() * 4 + 2,
        speedY: Math.random() * 3 + 2,
        speedX: (Math.random() - 0.5) * 4,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.1,
        color: colors[Math.floor(Math.random() * colors.length)]
      });
    }

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      confetti.forEach((c, i) => {
        c.y += c.speedY;
        c.x += c.speedX;
        c.rotation += c.rotationSpeed;

        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rotation);
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.size / 2, -c.size / 2, c.size, c.size);
        ctx.restore();

        if (c.y > canvas.height) {
          confetti.splice(i, 1);
        }
      });

      if (confetti.length > 0) {
        requestAnimationFrame(animate);
      }
    };

    animate();
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  const calendar = new AdventCalendar();
  await calendar.init();

  setInterval(async () => {
    await calendar.updateCurrentDay();
    calendar.render();
  }, 3600000);
});
