// ---- 状態 ----
let alarms = JSON.parse(localStorage.getItem('alarms') || '[]');
let ringingId = null;
let audioCtx = null;
let gainNode = null;

// ---- 現在時刻の更新 ----
const DAYS = ['日', '月', '火', '水', '木', '金', '土'];

function updateClock() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  document.getElementById('clock').textContent = `${hh}:${mm}:${ss}`;

  // 日付ラベル
  const y = now.getFullYear();
  const mo = now.getMonth() + 1;
  const d = now.getDate();
  const dow = DAYS[now.getDay()];
  document.getElementById('dateLabel').textContent = `${y}年${mo}月${d}日（${dow}）`;

  checkAlarms(hh, mm, ss);
}

setInterval(updateClock, 1000);
updateClock();

// ---- アラームチェック ----
function checkAlarms(hh, mm, ss) {
  if (ss !== '00') return; // 毎分0秒に1回チェック
  const current = `${hh}:${mm}`;
  alarms.forEach(alarm => {
    if (alarm.enabled && alarm.time === current && ringingId !== alarm.id) {
      triggerAlarm(alarm);
    }
  });
}

// ---- アラーム発火 ----
function triggerAlarm(alarm) {
  ringingId = alarm.id;
  const overlay = document.getElementById('overlay');
  document.getElementById('alertTime').textContent = alarm.time;
  document.getElementById('alertLabel').textContent = alarm.label || 'アラーム';
  overlay.classList.add('active');
  startBeep();
}

// ---- ビープ音（Web Audio API） ----
function startBeep() {
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  gainNode = audioCtx.createGain();
  gainNode.connect(audioCtx.destination);

  function beep() {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, audioCtx.currentTime);
    osc.frequency.setValueAtTime(660, audioCtx.currentTime + 0.2);
    osc.connect(gainNode);
    gainNode.gain.setValueAtTime(0.4, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.4);
    osc.start(audioCtx.currentTime);
    osc.stop(audioCtx.currentTime + 0.4);
  }

  beep();
  window._beepInterval = setInterval(beep, 800);
}

function stopBeep() {
  clearInterval(window._beepInterval);
  if (audioCtx) {
    audioCtx.close();
    audioCtx = null;
  }
}

// ---- 止めるボタン ----
document.getElementById('stopBtn').addEventListener('click', () => {
  stopBeep();
  ringingId = null;
  document.getElementById('overlay').classList.remove('active');
});

// ---- アラーム追加 ----
document.getElementById('addBtn').addEventListener('click', addAlarm);
document.getElementById('alarmTime').addEventListener('keydown', e => {
  if (e.key === 'Enter') addAlarm();
});

function addAlarm() {
  const time = document.getElementById('alarmTime').value;
  const label = document.getElementById('alarmLabel').value.trim();
  if (!time) { alert('時刻を入力してください'); return; }

  const alarm = {
    id: Date.now(),
    time,
    label,
    enabled: true,
  };
  alarms.push(alarm);
  saveAndRender();

  document.getElementById('alarmTime').value = '';
  document.getElementById('alarmLabel').value = '';
}

// ---- 保存＆描画 ----
function saveAndRender() {
  localStorage.setItem('alarms', JSON.stringify(alarms));
  renderAlarms();
}

function renderAlarms() {
  const list = document.getElementById('alarmList');
  const emptyMsg = document.getElementById('emptyMsg');

  // 既存アイテムを削除
  list.querySelectorAll('.alarm-item').forEach(el => el.remove());

  if (alarms.length === 0) {
    emptyMsg.style.display = 'block';
    return;
  }
  emptyMsg.style.display = 'none';

  // 時刻順にソート
  const sorted = [...alarms].sort((a, b) => a.time.localeCompare(b.time));

  sorted.forEach(alarm => {
    const item = document.createElement('div');
    item.className = 'alarm-item' + (alarm.enabled ? '' : ' off');
    item.innerHTML = `
      <span class="alarm-time">${alarm.time}</span>
      <span class="alarm-label">${alarm.label || ''}</span>
      <button class="toggle-btn" data-id="${alarm.id}" title="オン/オフ">
        ${alarm.enabled ? '🔔' : '🔕'}
      </button>
      <button class="delete-btn" data-id="${alarm.id}" title="削除">🗑</button>
    `;
    list.appendChild(item);
  });

  // トグル
  list.querySelectorAll('.toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.id);
      const alarm = alarms.find(a => a.id === id);
      if (alarm) alarm.enabled = !alarm.enabled;
      saveAndRender();
    });
  });

  // 削除
  list.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.id);
      alarms = alarms.filter(a => a.id !== id);
      saveAndRender();
    });
  });
}

// 初期描画
renderAlarms();
