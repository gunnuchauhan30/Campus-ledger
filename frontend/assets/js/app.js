/* ============================================================
   Campus Ledger — shared app shell: navbar, auth, toasts, API
   ============================================================ */
(function(){
  const API = window.APP_CONFIG.getApiUrl();

  // ---------- auth helpers ----------
  const Auth = {
    getToken(){ return localStorage.getItem('TOKEN') || ''; },
    getUser(){ try{ return JSON.parse(localStorage.getItem('USER') || 'null'); }catch(e){ return null; } },
    isLoggedIn(){ return !!Auth.getToken(); },
    save(token, user){
      localStorage.setItem('TOKEN', token);
      localStorage.setItem('USER', JSON.stringify(user));
      localStorage.setItem('USER_ID', user.id);
      localStorage.setItem('USER_NAME', user.name);
    },
    logout(){
      localStorage.removeItem('TOKEN');
      localStorage.removeItem('USER');
      localStorage.removeItem('USER_ID');
      localStorage.removeItem('USER_NAME');
      window.location.href = 'index.html';
    },
    requireLogin(){
      if(!Auth.isLoggedIn()){
        window.location.href = 'login.html?next=' + encodeURIComponent(window.location.pathname.split('/').pop());
        return false;
      }
      return true;
    }
  };
  window.Auth = Auth;

  // ---------- toasts ----------
  function toast(message, type){
    let wrap = document.getElementById('toast-wrap');
    if(!wrap){
      wrap = document.createElement('div');
      wrap.id = 'toast-wrap';
      document.body.appendChild(wrap);
    }
    const el = document.createElement('div');
    el.className = 'toast ' + (type || '');
    el.textContent = message;
    wrap.appendChild(el);
    setTimeout(()=>{ el.style.opacity='0'; el.style.transition='opacity .3s ease'; setTimeout(()=> el.remove(), 300); }, 3200);
  }
  window.toast = toast;

  // ---------- authenticated axios wrapper ----------
  window.apiClient = axios.create({ baseURL: API });
  window.apiClient.interceptors.request.use((cfg)=>{
    const token = Auth.getToken();
    if(token) cfg.headers.Authorization = 'Bearer ' + token;
    return cfg;
  });
  window.apiClient.interceptors.response.use(
    (res)=> res,
    (err)=>{
      if(err.response && err.response.status === 401){
        toast('Session expired — please sign in again.', 'error');
        setTimeout(()=> Auth.logout(), 900);
      }
      return Promise.reject(err);
    }
  );

  // ---------- navbar ----------
  function initials(name){
    if(!name) return '?';
    return name.trim().split(/\s+/).slice(0,2).map(w=>w[0].toUpperCase()).join('');
  }

  function renderNav(activePage){
    const mount = document.getElementById('site-nav');
    if(!mount) return;
    const user = Auth.getUser();
    const links = [
      {href:'index.html', label:'Browse'},
      {href:'sell.html', label:'Sell an item'},
      {href:'wishlist.html', label:'Wishlist'},
      {href:'dashboard.html', label:'Dashboard'},
    ];
    const linksHtml = links.map(l =>
      `<a href="${l.href}" class="${activePage===l.href ? 'active' : ''}">${l.label}</a>`
    ).join('');

    const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
    const themeBtn = `<button class="theme-toggle" id="themeToggleBtn" title="Toggle theme">${currentTheme==='dark' ? '🌙' : '☀️'}</button>`;

    const notifBtn = user ? `
      <div class="notif-wrap">
        <button class="notif-bell" id="notifBell" title="Notifications">🔔<span class="notif-dot" id="notifDot" style="display:none;"></span></button>
        <div class="notif-panel" id="notifPanel"></div>
      </div>` : '';

    const actionsHtml = user
      ? `${themeBtn}${notifBtn}
         <a href="settings.html" title="Backend settings" style="color:var(--text-faint); font-size:16px; text-decoration:none;">⚙️</a>
         <div class="nav-user"><span class="nav-avatar">${initials(user.name)}</span><span>${user.name}</span></div>
         <button class="btn btn-secondary" id="navLogoutBtn" style="padding:9px 16px;font-size:13px;">Sign out</button>`
      : `${themeBtn}
         <a href="settings.html" title="Backend settings" style="color:var(--text-faint); font-size:16px; text-decoration:none;">⚙️</a>
         <a href="login.html" class="btn btn-primary" style="padding:9px 18px;font-size:13px;">Sign in</a>`;

    mount.innerHTML = `
      <div class="nav-inner">
        <a href="index.html" class="brand"><span class="brand-mark">🎓</span>Campus Ledger</a>
        <div class="nav-links">${linksHtml}</div>
        <div class="nav-actions">${actionsHtml}
          <div class="hamburger" id="navHamburger">☰</div>
        </div>
      </div>`;

    const logoutBtn = document.getElementById('navLogoutBtn');
    if(logoutBtn) logoutBtn.addEventListener('click', Auth.logout);
    const burger = document.getElementById('navHamburger');
    if(burger) burger.addEventListener('click', ()=> mount.classList.toggle('open'));

    const themeToggleBtn = document.getElementById('themeToggleBtn');
    if(themeToggleBtn) themeToggleBtn.addEventListener('click', toggleTheme);

    const bell = document.getElementById('notifBell');
    if(bell){
      bell.addEventListener('click', (e)=>{
        e.stopPropagation();
        const panel = document.getElementById('notifPanel');
        panel.classList.toggle('open');
        if(panel.classList.contains('open')){
          loadNotifications(true);
        }
      });
      document.addEventListener('click', (e)=>{
        const panel = document.getElementById('notifPanel');
        if(panel && !panel.contains(e.target) && e.target !== bell){ panel.classList.remove('open'); }
      });
      loadNotifications(false);
    }
  }
  window.renderNav = renderNav;

  // ---------- theme ----------
  function toggleTheme(){
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('THEME', next);
    const btn = document.getElementById('themeToggleBtn');
    if(btn) btn.textContent = next === 'dark' ? '🌙' : '☀️';
  }
  window.toggleTheme = toggleTheme;

  // ---------- notifications ----------
  function timeAgo(iso){
    const diff = (Date.now() - new Date(iso).getTime()) / 1000;
    if(diff < 60) return 'just now';
    if(diff < 3600) return Math.floor(diff/60) + 'm ago';
    if(diff < 86400) return Math.floor(diff/3600) + 'h ago';
    return Math.floor(diff/86400) + 'd ago';
  }

  async function loadNotifications(markRead){
    if(!Auth.isLoggedIn()) return;
    const dot = document.getElementById('notifDot');
    const panel = document.getElementById('notifPanel');
    try{
      const res = await apiClient.get('/api/notifications');
      const { notifications, unread } = res.data;
      if(dot){
        if(unread > 0 && !markRead){ dot.textContent = unread > 9 ? '9+' : unread; dot.style.display = 'flex'; }
        else { dot.style.display = 'none'; }
      }
      if(panel){
        panel.innerHTML = notifications.length
          ? '<h4>Notifications</h4>' + notifications.map(n => `
              <a class="notif-item ${n.read ? '' : 'unread'}" href="${n.link || '#'}">
                <div class="n-title">${n.title || 'Update'}</div>
                <div class="n-msg">${n.message || ''}</div>
                <span class="n-time">${timeAgo(n.createdAt)}</span>
              </a>`).join('')
          : '<h4>Notifications</h4><div class="notif-empty">Nothing yet — you\'ll see updates about your listings here.</div>';
      }
      if(markRead && unread > 0){
        apiClient.post('/api/notifications/read-all').catch(()=>{});
      }
    }catch(e){ /* silent — notifications are best-effort */ }
  }
  window.loadNotifications = loadNotifications;

  // ---------- live listing banner (socket.io) ----------
  function showLiveBanner(data){
    let wrap = document.getElementById('live-banner-wrap');
    if(!wrap){ wrap = document.createElement('div'); wrap.id = 'live-banner-wrap'; document.body.appendChild(wrap); }
    const el = document.createElement('a');
    el.className = 'live-banner';
    el.href = 'product.html?id=' + data.id;
    el.innerHTML = `🔔 New listing: <b>${data.title}</b> — ₹${data.price}${data.category ? ' · ' + data.category : ''}`;
    wrap.appendChild(el);
    setTimeout(()=>{ el.style.transition = 'opacity .3s ease'; el.style.opacity = '0'; setTimeout(()=> el.remove(), 300); }, 5500);
  }

  function initLiveUpdates(){
    if(window.io){ connectLiveSocket(); return; }
    const s = document.createElement('script');
    s.src = 'https://cdn.socket.io/4.7.2/socket.io.min.js';
    s.onload = connectLiveSocket;
    s.onerror = ()=> console.warn('Live updates unavailable — could not load socket.io.');
    document.head.appendChild(s);
  }
  function connectLiveSocket(){
    try{
      const socket = window.io(API, { transports: ['websocket', 'polling'] });
      socket.on('newListing', (data)=>{
        showLiveBanner(data);
        if(Auth.isLoggedIn()) loadNotifications(false);
      });
    }catch(e){ console.warn('Live updates failed to connect:', e.message); }
  }
  initLiveUpdates();

  // ---------- AI mentor widget ----------
  function initMentorWidget(){
    if(document.getElementById('mentor-launcher')) return;
    const launcher = document.createElement('button');
    launcher.id = 'mentor-launcher';
    launcher.innerHTML = '<span class="m-icon">🎓</span> Ask AI Mentor';
    document.body.appendChild(launcher);

    const panel = document.createElement('div');
    panel.id = 'mentor-panel';
    panel.innerHTML = `
      <div class="mentor-head">
        <div><b>Ledger Mentor</b><span>Career, study &amp; marketplace help</span></div>
        <button class="mentor-close" id="mentorClose">✕</button>
      </div>
      <div id="mentor-messages"></div>
      <div class="mentor-suggestions" id="mentorSuggestions">
        <div class="mentor-chip">Career guidance</div>
        <div class="mentor-chip">Study tips</div>
        <div class="mentor-chip">How to price my book?</div>
        <div class="mentor-chip">Safe meetup tips</div>
      </div>
      <div class="mentor-input-row">
        <input class="input" id="mentorInput" placeholder="Ask anything…" />
        <button class="btn btn-oxblood" id="mentorSend">Send</button>
      </div>`;
    document.body.appendChild(panel);

    const messagesEl = document.getElementById('mentor-messages');
    const history = [];

    function addBubble(role, text){
      const el = document.createElement('div');
      el.className = 'm-msg ' + (role === 'user' ? 'user' : 'bot');
      el.textContent = text;
      messagesEl.appendChild(el);
      messagesEl.scrollTop = messagesEl.scrollHeight;
      return el;
    }

    if(!history.length){
      addBubble('bot', "Hey! I'm your Ledger Mentor — ask me about careers, study habits, or how to buy/sell smart on campus.");
    }

    async function sendMessage(text){
      if(!text.trim()) return;
      addBubble('user', text);
      history.push({ role:'user', content:text });
      const typingEl = addBubble('bot', 'Thinking…');
      typingEl.classList.add('typing');
      try{
        const res = await apiClient.post('/api/mentor/chat', { messages: history });
        typingEl.remove();
        addBubble('bot', res.data.reply);
        history.push({ role:'assistant', content: res.data.reply });
      }catch(e){
        typingEl.remove();
        addBubble('bot', e.response?.data?.msg || "Couldn't reach the AI Mentor. Check that ANTHROPIC_API_KEY is set on the backend.");
      }
    }

    document.getElementById('mentorSend').addEventListener('click', ()=>{
      const input = document.getElementById('mentorInput');
      const val = input.value; input.value = '';
      sendMessage(val);
    });
    document.getElementById('mentorInput').addEventListener('keydown', (e)=>{
      if(e.key === 'Enter'){ e.preventDefault(); document.getElementById('mentorSend').click(); }
    });
    document.getElementById('mentorSuggestions').addEventListener('click', (e)=>{
      if(e.target.classList.contains('mentor-chip')) sendMessage(e.target.textContent);
    });
    launcher.addEventListener('click', ()=> panel.classList.add('open'));
    document.getElementById('mentorClose').addEventListener('click', ()=> panel.classList.remove('open'));
  }
  initMentorWidget();

  // ---------- image url helper ----------
  window.imgUrl = function(path){
    if(!path) return '';
    if(path.startsWith('http')) return path;
    return API + path;
  };

  window.API_BASE = API;
})();
