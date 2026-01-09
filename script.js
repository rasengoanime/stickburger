// --- GAME STATE ---
let player = { 
    hp: 1000, maxHp: 1000, coins: 0, dmg: 50, 
    level: 1, unlockedLevel: 1, currentSwordIndex: 0 
};
let enemy = { hp: 1000, maxHp: 1000, dmg: 40, color: 'white' };
let isPaused = false;
let aiInterval;

// --- CHEAT CODES ---
const CHEAT_CODES = {
    "BURGER5000": 5000,
    "FLUXXY2026": 10000,
    "OCEANWARRIOR": 2500,
    "SHARKATTACK": 7500,
    "GODSWORD": 50000
};
let usedCodes = JSON.parse(localStorage.getItem('usedCodes')) || [];

// --- SWORD DATA ---
const swords = [
    { name: "Starter Stick", dmg: 50, price: 0, owned: true },
    { name: "Ocean Saber", dmg: 120, price: 1000, owned: false },
    { name: "Blue Flame", dmg: 300, price: 5000, owned: false },
    { name: "Hokage Blade", dmg: 700, price: 12000, owned: false },
    { name: "God Burger Sword", dmg: 2000, price: 30000, owned: false }
];

// --- INITIALIZATION ---
function loadGame() {
    const saved = JSON.parse(localStorage.getItem('stickWarriorSave'));
    if (saved) {
        player.coins = saved.coins || 0;
        player.unlockedLevel = saved.unlockedLevel || 1;
        player.currentSwordIndex = saved.currentSwordIndex || 0;
        if(saved.ownedSwords) {
            saved.ownedSwords.forEach((owned, i) => { if(swords[i]) swords[i].owned = owned; });
        }
        player.dmg = swords[player.currentSwordIndex].dmg;
    }
    updateUI();
}

function saveProgress() {
    const data = {
        coins: player.coins,
        unlockedLevel: player.unlockedLevel,
        currentSwordIndex: player.currentSwordIndex,
        ownedSwords: swords.map(s => s.owned)
    };
    localStorage.setItem('stickWarriorSave', JSON.stringify(data));
}

// --- NAVIGATION ---
function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
    if(id === 'levelScreen') renderLevelMap();
    if(id === 'startScreen') {
        isPaused = true;
        clearInterval(aiInterval);
    }
}

// --- LEVEL MAP ---
function renderLevelMap() {
    const grid = document.getElementById('levelGrid');
    if (!grid) return;
    grid.innerHTML = '';
    for (let i = 1; i <= 15; i++) {
        const isLocked = i > player.unlockedLevel;
        const isBoss = i % 5 === 0;
        const bubble = document.createElement('div');
        bubble.className = `level-bubble ${isLocked ? 'locked' : ''} ${isBoss ? 'boss-level' : ''}`;
        bubble.innerHTML = isLocked ? '' : i;
        if (!isLocked) bubble.onclick = () => { player.level = i; startCombat(); };
        grid.appendChild(bubble);
    }
}

// --- COMBAT LOGIC ---
function startCombat() {
    isPaused = false;
    showScreen('gameScreen');
    resetRound();
    
    const icon = document.getElementById('pauseIcon');
    if(icon) icon.textContent = "⏸";

    clearInterval(aiInterval);
    aiInterval = setInterval(() => {
        if(!isPaused) enemyAttack();
    }, Math.random() * 1000 + 800);
}

function playerAttack() {
    if(isPaused) return;
    
    let damage = player.dmg;
    let isCrit = (player.level % 5 === 0 && Math.random() < 0.25);
    if(isCrit) {
        damage *= 2.5;
        document.getElementById('critSfx').play();
        document.body.classList.add('shake-body');
        setTimeout(() => document.body.classList.remove('shake-body'), 200);
    }

    enemy.hp -= damage;
    createDamagePopup(damage, isCrit);

    if (enemy.hp <= 0) {
        enemy.hp = 0;
        checkWin();
    }
    updateUI();
}

function enemyAttack() {
    if(isPaused) return;
    player.hp -= enemy.dmg;
    if(player.hp <= 0) {
        player.hp = 0;
        showStatus("FAILED", "Defeated! Buy a better sword.", false);
    }
    updateUI();
}

function createDamagePopup(amount, isCrit) {
    const popup = document.createElement('div');
    popup.className = 'dmg-popup';
    popup.textContent = isCrit ? `💥 ${Math.floor(amount)}` : `-${Math.floor(amount)}`;
    if(isCrit) { popup.style.color = "#f1c40f"; popup.style.fontSize = "2rem"; }

    const enemyEl = document.getElementById('enemyStickman');
    const rect = enemyEl.getBoundingClientRect();
    popup.style.left = (rect.left + window.scrollX) + 'px';
    popup.style.top = (rect.top + window.scrollY) + 'px';

    document.body.appendChild(popup);
    setTimeout(() => popup.remove(), 800);
}

// --- GAME FLOW ---
function checkWin() {
    player.coins += 100;
    if (player.level === player.unlockedLevel) player.unlockedLevel++;
    saveProgress();
    showStatus("PASSED", `Level ${player.level} Clear! +100 Coins`, true);
}

function resetRound() {
    enemy.maxHp = 1000 + (player.level * 250);
    enemy.hp = enemy.maxHp;
    enemy.dmg = 40 + (player.level * 10);
    player.hp = player.maxHp;
    
    const label = document.getElementById('enemyLabel');
    label.textContent = (player.level % 5 === 0) ? "⚠️ BOSS ⚠️" : "Computer AI";
    document.getElementById('enemyStickman').style.backgroundColor = `hsl(${Math.random() * 360}, 70%, 60%)`;
}

// --- PAUSE & MODALS ---
function togglePause() {
    isPaused = !isPaused;
    const icon = document.getElementById('pauseIcon');
    const btn = document.getElementById('attackBtn');

    if (isPaused) {
        clearInterval(aiInterval);
        if(icon) icon.textContent = "▶";
        if(btn) { btn.disabled = true; btn.style.opacity = "0.5"; }
    } else {
        if(icon) icon.textContent = "⏸";
        if(btn) { btn.disabled = false; btn.style.opacity = "1"; }
        aiInterval = setInterval(() => {
            if(!isPaused) enemyAttack();
        }, 1200);
    }
}

function showStatus(title, desc, isWin) {
    isPaused = true;
    clearInterval(aiInterval);
    const modal = document.getElementById('statusModal');
    const titleEl = document.getElementById('statusTitle');
    titleEl.textContent = title;
    titleEl.style.color = isWin ? "#2ecc71" : "#e74c3c";
    document.getElementById('statusDesc').textContent = desc;
    modal.classList.remove('hidden');
}

function closeStatus() {
    document.getElementById('statusModal').classList.add('hidden');
    isPaused = false;
    showScreen('levelScreen');
}

// --- SHOP & CHEATS ---
function applyCheat() {
    const input = document.getElementById('cheatInput');
    const val = input.value.toUpperCase();

    if (usedCodes.includes(val)) {
        alert("Code already used!");
    } else if (CHEAT_CODES[val]) {
        player.coins += CHEAT_CODES[val];
        usedCodes.push(val);
        localStorage.setItem('usedCodes', JSON.stringify(usedCodes));
        saveProgress();
        updateUI();
        alert(`Success! +${CHEAT_CODES[val]} coins.`);
        input.value = "";
    } else {
        alert("Invalid Code!");
    }
}

function openShop() {
    document.getElementById('shopModal').classList.remove('hidden');
    const list = document.getElementById('swordList');
    list.innerHTML = '';
    swords.forEach((s, i) => {
        const selected = player.currentSwordIndex === i;
        list.innerHTML += `
            <div class="sword-card">
                <h3>${s.name}</h3>
                <p>DMG: ${s.dmg}</p>
                ${s.owned ? 
                    `<button class="btn-water" onclick="equip(${i})">${selected ? 'EQUIPPED' : 'SELECT'}</button>` : 
                    `<button class="btn-water" onclick="buy(${i})">💰 ${s.price}</button>`}
            </div>`;
    });
}

function buy(i) {
    if(player.coins >= swords[i].price) {
        player.coins -= swords[i].price;
        swords[i].owned = true;
        equip(i);
    } else { alert("Not enough coins!"); }
}

function equip(i) { 
    player.currentSwordIndex = i; 
    player.dmg = swords[i].dmg; 
    saveProgress(); 
    openShop(); 
    updateUI(); 
}

// --- SETTINGS & UI ---
function applySetting(type, val) {
    if(type === 'brightness') document.body.style.filter = `brightness(${val}%)`;
    if(type === 'bgColor') document.body.style.backgroundColor = val;
}

function closeModal(id) { document.getElementById(id).classList.add('hidden'); }
function openSettings() { document.getElementById('settingsModal').classList.remove('hidden'); }

function updateUI() {
    const ids = ['lobbyCoinText', 'mapCoinText', 'gameCoinText'];
    ids.forEach(id => { if(document.getElementById(id)) document.getElementById(id).textContent = player.coins; });
    
    if(document.getElementById('levelText')) document.getElementById('levelText').textContent = player.level;
    if(document.getElementById('playerHp')) document.getElementById('playerHp').style.width = (player.hp / player.maxHp * 100) + "%";
    if(document.getElementById('enemyHp')) document.getElementById('enemyHp').style.width = (enemy.hp / enemy.maxHp * 100) + "%";
}