/* assets/app.js */

const App = {
  voiceEnabled: false,
  baseSpeed: 1000,
  voices: [],
  
  // --- 1. LAYOUT & INITIALIZATION ---
  initLayout: function(title, rootPath = "../../") {
    console.log("App Initialized:", title); 

    if (typeof window.speechSynthesis === 'undefined') {
      window.speechSynthesis = {
        cancel: function() {},
        getVoices: function() { return []; },
        speak: function() {}
      };
    }

    const path = window.location.pathname.toLowerCase();
    let moduleBtn = '';
    let isMenuPage = path.endsWith('index.html') || path.endsWith('/'); 

    // A. Module Detection logic
    if (path.includes('/dax/') && !isMenuPage) {
       moduleBtn = `<a href="../index.html" class="nav-link nav-dax"><span>📊</span> DAX Menu</a>`;
    } else if (path.includes('/excel/') && !isMenuPage) {
       moduleBtn = `<a href="../index.html" class="nav-link nav-excel"><span>📗</span> Excel Menu</a>`;
    } else if (path.includes('/sql/') && !isMenuPage) {
       moduleBtn = `<a href="../index.html" class="nav-link nav-sql"><span>🗄️</span> SQL Menu</a>`;
    } else if (path.includes('/m_language/') && !isMenuPage) {
       moduleBtn = `<a href="../index.html" class="nav-link nav-m"><span>⚙️</span> M Menu</a>`;
    }

    // B. Inject Header
    const headerHTML = `
      <div class="brand-area"><span class="brand-icon">∑</span><span class="brand-text">${title}</span></div>
      <nav class="nav-group">${moduleBtn}<button class="nav-link theme-toggle" id="theme-toggle" type="button">☀️ Light mode</button><a href="${rootPath}index.html" class="nav-link nav-main"><span>🏠</span> Main Home</a></nav>
    `;
    const headerEl = document.querySelector('header');
    if(headerEl) headerEl.innerHTML = headerHTML;
    this.initTheme();

    // C. Inject Footer
    const footerHTML = `<div class="footer-links"><strong>Visual Data Guide</strong> by <a href="#" target="_blank">Creator 12 Academy</a> <span class="divider">|</span> Created by <a href="https://www.linkedin.com/in/iamnkannan/" target="_blank">Kannan N</a></div>`;
    const footerEl = document.querySelector('footer');
    if(footerEl) footerEl.innerHTML = footerHTML;

    // D. Inject Controls (Voice/Speed)
    const controlsContainer = document.getElementById('controls-mount');
    if(controlsContainer) {
      controlsContainer.innerHTML = `
        <div class="setting-group"><span class="setting-label">Voice</span><div class="toggle-group" id="voiceToggle"><div class="toggle-opt selected" onclick="App.toggleVoice(false)" id="voiceOff">🔇 Off</div><div class="toggle-opt" onclick="App.toggleVoice(true)" id="voiceOn">🔊 On</div></div></div>
        <div class="setting-group"><span class="setting-label">Speed</span><div class="toggle-group" id="speedGroup"><div class="speed-opt toggle-opt" onclick="App.setSpeed('slow')" id="btnSlow">Slow</div><div class="speed-opt toggle-opt" onclick="App.setSpeed('medium')" id="btnMed">Med</div><div class="speed-opt toggle-opt selected" onclick="App.setSpeed('fast')" id="btnFast">Fast</div></div></div>
      `;
    }

    // E. Init Voice & Progress
    this.loadVoices();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = this.loadVoices.bind(this);
    }

    // Track Progress (Only if it's a lesson page, not a menu)
    if (!isMenuPage && !path.endsWith('about.html')) {
      this.markPageAsVisited();
    }
    if (!isMenuPage && (path.includes('/dax/') || path.includes('/excel/'))) {
      this.initLessonNavigation();
    }
  },

  initTheme: function() {
    let theme = 'dark';
    try {
      const savedTheme = localStorage.getItem('c12_theme');
      if (savedTheme === 'light' || savedTheme === 'dark') theme = savedTheme;
    } catch (error) {
      // Theme selection still works when browser storage is unavailable.
    }

    this.applyTheme(theme);
    const toggle = document.getElementById('theme-toggle');
    if (toggle) toggle.addEventListener('click', () => this.toggleTheme());
  },

  applyTheme: function(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const toggle = document.getElementById('theme-toggle');
    if (toggle) {
      const nextTheme = theme === 'dark' ? 'light' : 'dark';
      toggle.textContent = theme === 'dark' ? '☀️ Light mode' : '🌙 Dark mode';
      toggle.setAttribute('aria-label', `Switch to ${nextTheme} mode`);
    }
  },

  toggleTheme: function() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
    this.applyTheme(nextTheme);
    try {
      localStorage.setItem('c12_theme', nextTheme);
    } catch (error) {
      // The current page can still switch themes when storage is unavailable.
    }
  },

  // --- 2. PROGRESS TRACKING SYSTEM ---
  
  getUniqueId: function(url) {
    // Generates "excel_01_vlookup.html" to avoid conflicts with "dax_01_vlookup.html"
    const lowerUrl = url.toLowerCase().split('?')[0];
    const filename = lowerUrl.split('/').pop();
    
    if(lowerUrl.includes('/dax/')) return 'dax_' + filename;
    if(lowerUrl.includes('/excel/')) return 'excel_' + filename;
    if(lowerUrl.includes('/sql/')) return 'sql_' + filename;
    if(lowerUrl.includes('/m_language/')) return 'm_' + filename;
    
    return filename;
  },

  getVisitedPages: function() {
    try {
      const visited = JSON.parse(localStorage.getItem('c12_visited_v2') || '[]');
      return Array.isArray(visited) ? visited : [];
    } catch (error) {
      return [];
    }
  },

  markPageAsVisited: function() {
    const uniqueId = this.getUniqueId(window.location.pathname);
    if (!uniqueId) return;

    // Save to LocalStorage
    let visited = this.getVisitedPages();
    if (!visited.includes(uniqueId)) {
      visited.push(uniqueId);
      try {
        localStorage.setItem('c12_visited_v2', JSON.stringify(visited));
      } catch (error) {
        // Progress tracking is optional when browser storage is unavailable.
      }
    }
  },

  loadProgress: function() {
    const visited = this.getVisitedPages();
    const links = document.querySelectorAll('.lesson-btn'); 
    
    // Context detection for Index pages
    const currentPath = window.location.pathname.toLowerCase();
    let prefix = "";
    if(currentPath.includes('/dax/')) prefix = "dax_";
    if(currentPath.includes('/excel/')) prefix = "excel_";
    if(currentPath.includes('/sql/')) prefix = "sql_";
    if(currentPath.includes('/m_language/')) prefix = "m_";

    links.forEach(link => {
      const href = link.getAttribute('href');
      if(!href) return;

      const targetFilename = href.split('/').pop().toLowerCase();
      const expectedId = prefix + targetFilename;

      // Check if ID matches visited list
      if (visited.includes(expectedId)) {
        link.classList.add('active'); // CSS turns it Green
        
        const dot = link.querySelector('.status-dot');
        if(dot) dot.textContent = '✅';
      }
    });
  },

  getLessonNavigationState: function(lessons, currentPath, visited) {
    const currentUrl = new URL(currentPath, window.location.href);
    const index = lessons.findIndex(lesson =>
      new URL(lesson.url, currentUrl).pathname.toLowerCase() === currentUrl.pathname.toLowerCase()
    );

    if (index === -1) return null;

    const visitedCount = lessons.reduce((count, lesson) => {
      const lessonUrl = new URL(lesson.url, currentUrl);
      return count + (visited.includes(this.getUniqueId(lessonUrl.pathname)) ? 1 : 0);
    }, 0);

    return { index, total: lessons.length, visitedCount };
  },

  initLessonNavigation: function() {
    const indexUrl = new URL('../index.html', window.location.href);

    fetch(indexUrl)
      .then(response => {
        if (!response.ok) throw new Error(`Lesson list request failed: ${response.status}`);
        return response.text();
      })
      .then(html => {
        const indexDocument = new DOMParser().parseFromString(html, 'text/html');
        const lessons = Array.from(indexDocument.querySelectorAll('a.lesson-btn:not(.disabled)'))
          .map(link => {
            const title = link.cloneNode(true);
            title.querySelectorAll('.status-dot').forEach(dot => dot.remove());
            return {
              title: title.textContent.trim().replace(/\s+/g, ' '),
              url: new URL(link.getAttribute('href'), indexUrl)
            };
          });
        const state = this.getLessonNavigationState(lessons, window.location.href, this.getVisitedPages());

        if (!state) throw new Error(`Current lesson is missing from ${indexUrl.pathname}`);

        const navigation = document.createElement('nav');
        navigation.className = 'lesson-navigation';
        navigation.setAttribute('aria-label', 'Lesson progress and navigation');

        const createLessonLink = (lesson, label, disabled) => {
          const link = document.createElement('a');
          link.className = `lesson-navigation-link${disabled ? ' is-disabled' : ''}`;
          link.textContent = label;
          if (disabled) {
            link.setAttribute('aria-disabled', 'true');
            link.tabIndex = -1;
          } else {
            link.href = lesson.url.href;
            link.setAttribute('aria-label', `${label}: ${lesson.title}`);
          }
          return link;
        };

        navigation.appendChild(createLessonLink(
          lessons[state.index - 1],
          '← Previous lesson',
          state.index === 0
        ));

        const progress = document.createElement('div');
        progress.className = 'lesson-progress';
        const position = document.createElement('div');
        position.className = 'lesson-progress-position';
        position.textContent = `Lesson ${state.index + 1} of ${state.total}`;
        const status = document.createElement('div');
        status.className = 'lesson-progress-status';
        status.textContent = `${state.visitedCount} of ${state.total} lessons visited`;
        const progressBar = document.createElement('div');
        progressBar.className = 'lesson-progress-track';
        progressBar.setAttribute('role', 'progressbar');
        progressBar.setAttribute('aria-label', 'Lessons visited');
        progressBar.setAttribute('aria-valuemin', '0');
        progressBar.setAttribute('aria-valuemax', String(state.total));
        progressBar.setAttribute('aria-valuenow', String(state.visitedCount));
        const progressFill = document.createElement('div');
        progressFill.className = 'lesson-progress-fill';
        progressFill.style.width = `${state.visitedCount / state.total * 100}%`;
        progressBar.appendChild(progressFill);
        progress.append(position, progressBar, status);
        navigation.appendChild(progress);

        navigation.appendChild(createLessonLink(
          lessons[state.index + 1],
          'Next lesson →',
          state.index === state.total - 1
        ));

        const footer = document.querySelector('footer');
        if (footer) footer.before(navigation);
        else document.body.appendChild(navigation);
      })
      .catch(error => console.error('Unable to initialize lesson navigation.', error));
  },

  // --- 3. ROBUST VOICE ENGINE ---

  loadVoices: function() {
    if (typeof window.speechSynthesis === 'undefined') {
      App.voices = [];
      return;
    }
    App.voices = window.speechSynthesis.getVoices();
  },

  toggleVoice: function(status) {
    if(status && App.voices.length === 0) { 
      App.loadVoices(); // Try force load
      if(App.voices.length === 0) {
        App.showToast("Error: No voices found in this browser.");
        return;
      }
    }

    App.voiceEnabled = status;
    
    const onBtn = document.getElementById('voiceOn');
    const offBtn = document.getElementById('voiceOff');
    if(onBtn) onBtn.classList.toggle('selected', status);
    if(offBtn) offBtn.classList.toggle('selected', !status);
    
    const sg = document.getElementById('speedGroup');
    if(sg) status ? sg.classList.add('disabled-area') : sg.classList.remove('disabled-area');

    if (!status && typeof window.speechSynthesis !== 'undefined') window.speechSynthesis.cancel();
  },

  setSpeed: function(level) {
    document.querySelectorAll('.speed-opt').forEach(b => b.classList.remove('selected'));
    
    if(level === 'slow') { 
      App.baseSpeed = 2500; 
      const btn = document.getElementById('btnSlow'); if(btn) btn.classList.add('selected');
    } else if (level === 'medium') { 
      App.baseSpeed = 1500; 
      const btn = document.getElementById('btnMed'); if(btn) btn.classList.add('selected');
    } else { 
      App.baseSpeed = 800; 
      const btn = document.getElementById('btnFast'); if(btn) btn.classList.add('selected');
    }
  },

  // Main Speak Function (Safe Promise)
  speak: function(text, calcBoxId = 'calcBox', isError = false) {
    
    // UX Feature: Only show conversational text if Voice is ON.
    // If Voice is OFF, we prefer the clean technical status (set via updateText).
    if(App.voiceEnabled) {
        const calcBox = document.getElementById(calcBoxId);
        if(calcBox) {
          calcBox.textContent = text;
          calcBox.style.color = isError ? "#ef4444" : "var(--text-dim)";
          calcBox.style.borderColor = isError ? "#ef4444" : "var(--border)";
        }
    }

    return new Promise(resolve => {
      const bar = document.getElementById('progressFill');
      
      // Scenario A: Voice OFF (Use Timer)
      if (!App.voiceEnabled) {
        if(bar) { 
          bar.style.transition = 'none'; bar.style.width = '0%'; 
          void bar.offsetWidth; 
          bar.style.transition = `width ${App.baseSpeed}ms linear`; bar.style.width = '100%'; 
        }
        setTimeout(() => { 
          if(bar) { bar.style.transition = 'none'; bar.style.width = '0%'; } 
          resolve(); 
        }, App.baseSpeed);
        return;
      }

      // Scenario B: Voice ON (Wait for Audio)
      if (typeof window.speechSynthesis === 'undefined') {
        App.showToast("Error: Speech synthesis is unavailable in this browser.");
        resolve();
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      
      // Select Best Voice (Female Preferred)
      const preferred = App.voices.find(v => 
        v.name.includes("Zira") || 
        v.name.includes("Google US English") || 
        v.name.toLowerCase().includes("female")
      );
      
      // Fallback
      const fallback = App.voices.find(v => v.lang.startsWith('en'));
      
      if (preferred) utterance.voice = preferred; 
      else if (fallback) utterance.voice = fallback;
      
      // SAFETY TIMER: Force resolve after 4s if browser audio hangs
      const safeTimer = setTimeout(() => { resolve(); }, 4000);

      utterance.onend = () => { clearTimeout(safeTimer); resolve(); };
      utterance.onerror = () => { clearTimeout(safeTimer); resolve(); };
      
      window.speechSynthesis.speak(utterance);
    });
  },

  showToast: function(msg) {
    let t = document.getElementById('toast');
    if(!t) { 
      t = document.createElement('div'); 
      t.id = 'toast'; 
      document.body.appendChild(t); 
    }
    t.textContent = msg; 
    t.className = 'show'; 
    setTimeout(() => t.className = t.className.replace("show", ""), 4000);
  },

  // Helper to update text box (used for technical status updates)
  updateText: function(html, id='calcBox') { 
    const box = document.getElementById(id); 
    if(box) box.innerHTML = html; 
  }
};