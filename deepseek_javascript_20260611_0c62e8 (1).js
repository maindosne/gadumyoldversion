/**
 * app.js - Główna logika aplikacji Gadu-Gadu PWA
 */

// ========== STAN APLIKACJI ==========
const appState = {
    currentUser: {
        uin: null,
        status: 0x0002,
        description: '',
        icon: '🟡'
    },
    connectionStatus: 'disconnected',
    isMockMode: false,
    contacts: [],
    activeChats: {},
    currentChatUin: null,
    settings: {
        sounds: true,
        emoticons: true
    }
};

// ========== INICJALIZACJA ==========
document.addEventListener('DOMContentLoaded', () => {
    loadState();
    loadSettings();
    renderContacts();
    updateConnectionUI();
    updateStatusUI();
    
    // Kliknięcie poza dropdown zamyka go
    document.addEventListener('click', (e) => {
        const dropdown = document.getElementById('statusDropdown');
        const btn = document.getElementById('statusSelector');
        if (dropdown && btn && !btn.contains(e.target)) {
            dropdown.style.display = 'none';
        }
    });
});

// ========== ZAPIS/ODCZYT STANU ==========
function saveState() {
    const data = {
        contacts: appState.contacts,
        activeChats: appState.activeChats,
        currentUser: appState.currentUser
    };
    localStorage.setItem('gg-state', JSON.stringify(data));
}

function loadState() {
    const saved = localStorage.getItem('gg-state');
    if (saved) {
        try {
            const data = JSON.parse(saved);
            appState.contacts = data.contacts || [];
            appState.activeChats = data.activeChats || {};
            appState.currentUser = data.currentUser || appState.currentUser;
        } catch(e) {
            console.error('Błąd wczytywania stanu:', e);
        }
    }
}

function saveSettings() {
    localStorage.setItem('gg-settings', JSON.stringify(appState.settings));
}

function loadSettings() {
    const saved = localStorage.getItem('gg-settings');
    if (saved) {
        try {
            appState.settings = JSON.parse(saved);
            document.getElementById('soundToggle').checked = appState.settings.sounds;
            document.getElementById('emoticonToggle').checked = appState.settings.emoticons;
        } catch(e) {}
    }
}

// ========== INTERFEJS UŻYTKOWNIKA ==========
function updateConnectionUI() {
    const bulb = document.getElementById('connectionBulb');
    const label = document.getElementById('connectionLabel');
    
    bulb.className = 'bulb';
    switch(appState.connectionStatus) {
        case 'connected':
            bulb.classList.add('bulb-green');
            label.textContent = 'Połączony';
            break;
        case 'connecting':
            bulb.classList.add('bulb-yellow');
            label.textContent = 'Łączenie...';
            break;
        default:
            bulb.classList.add('bulb-red');
            label.textContent = 'Rozłączony';
    }
}

function updateStatusUI() {
    document.getElementById('statusIcon').textContent = appState.currentUser.icon;
    document.getElementById('statusLabel').textContent = getStatusLabel(appState.currentUser.status);
    document.getElementById('statusDescription').value = appState.currentUser.description || '';
    document.getElementById('userUin').textContent = appState.currentUser.uin || '--------';
    
    const sslIndicator = document.getElementById('sslIndicator');
    sslIndicator.textContent = appState.isMockMode ? '🔒 Tryb testowy' : '🔒 Połączono';
}

function getStatusLabel(status) {
    const labels = {
        0x0001: 'Niedostępny',
        0x0002: 'Dostępny',
        0x0003: 'Zajęty',
        0x0014: 'Niewidoczny',
        0x0017: 'PoGGadaj ze mną',
        0x0021: 'Nie przeszkadzać'
    };
    return labels[status] || 'Dostępny';
}

function getStatusIcon(status) {
    const icons = {
        0x0001: '⚪',
        0x0002: '🟡',
        0x0003: '🟡😎',
        0x0014: '☁️',
        0x0017: '💬',
        0x0021: '🔴'
    };
    return icons[status] || '🟡';
}

// ========== SELEKTOR STATUSU ==========
function toggleStatusDropdown() {
    const dropdown = document.getElementById('statusDropdown');
    dropdown.style.display = dropdown.style.display === 'none' ? 'block' : 'none';
}

function selectStatus(statusHex, label, icon) {
    const status = parseInt(statusHex, 16);
    appState.currentUser.status = status;
    appState.currentUser.icon = icon;
    document.getElementById('statusDropdown').style.display = 'none';
    updateStatusUI();
    saveState();
}

function updateStatusDescription() {
    appState.currentUser.description = document.getElementById('statusDescription').value;
    saveState();
}

// ========== ŁĄCZENIE / LOGOWANIE ==========
async function connectAndLogin() {
    const uin = parseInt(document.getElementById('loginUin').value);
    const password = document.getElementById('loginPassword').value;
    
    if (!uin || !password) {
        alert('Podaj UIN i hasło!');
        return;
    }
    
    appState.connectionStatus = 'connecting';
    updateConnectionUI();
    
    if (appState.isMockMode) {
        await connectMock(uin, password);
    } else {
        // Próba połączenia WebSocket (do zaimplementowania z proxy)
        alert('Połączenie sieciowe wymaga serwera proxy WebSocket.\nUżyj "Tryb testowy" do demo.');
        appState.connectionStatus = 'disconnected';
        updateConnectionUI();
        return;
    }
}

async function startMockMode() {
    appState.isMockMode = true;
    document.getElementById('loginPanel').style.display = 'none';
    document.getElementById('sslIndicator').textContent = '🔒 Tryb testowy';
    
    // Automatyczne logowanie testowe
    const testUin = 4829102;
    appState.currentUser.uin = testUin;
    appState.connectionStatus = 'connected';
    updateConnectionUI();
    updateStatusUI();
    
    // Dodaj przykładowe kontakty
    if (appState.contacts.length === 0) {
        appState.contacts = [
            { uin: 1001, nickname: 'JanKowalski', status: 0x0002, description: 'Dostępny', category: 'Znajomi' },
            { uin: 1002, nickname: 'AnnaNowak', status: 0x0003, description: 'Zajęta', category: 'Znajomi' },
            { uin: 1003, nickname: 'KasiaP', status: 0x0014, description: 'Niewidoczna', category: 'Praca' },
            { uin: 1004, nickname: 'MarekX', status: 0x0017, description: 'PoGGadaj ze mną!', category: 'Praca' },
            { uin: 1005, nickname: 'Tomek', status: 0x0002, description: 'Siemka!', category: 'Znajomi' }
        ];
    }
    
    saveState();
    renderContacts();
    
    // Uruchom symulację wiadomości
    startMockMessages();
    
    document.getElementById('contactsPanel').style.display = 'flex';
}

// ========== SYMULACJA WIADOMOŚCI (MOCK) ==========
function startMockMessages() {
    const phrases = [
        'Cześć! Jak się masz? 😊',
        'Spotkamy się później?',
        'Super, dzięki za wiadomość! :)',
        'Czy widziałeś ostatni mecz?',
        'Pamiętaj o jutrzejszym spotkaniu.',
        'Wysyłam Ci plik za chwilę.',
        'Hej! Co słychać? ;)',
        'Dzień dobry! :-P'
    ];
    
    // Losowa wiadomość co 15-30 sekund
    function injectMessage() {
        if (appState.connectionStatus !== 'connected' || appState.contacts.length === 0) return;
        
        const randomContact = appState.contacts[Math.floor(Math.random() * appState.contacts.length)];
        const content = phrases[Math.floor(Math.random() * phrases.length)];
        
        addIncomingMessage(randomContact.uin, content);
        
        const delay = 15000 + Math.random() * 15000;
        setTimeout(injectMessage, delay);
    }
    
    setTimeout(injectMessage, 5000);
}

// ========== LISTA KONTAKTÓW ==========
function renderContacts() {
    const list = document.getElementById('contactsList');
    
    if (appState.contacts.length === 0) {
        list.innerHTML = '<div class="empty-contacts">Lista kontaktów jest pusta</div>';
        return;
    }
    
    // Grupuj według kategorii
    const categories = {};
    appState.contacts.forEach(c => {
        const cat = c.category || 'Ogólne';
        if (!categories[cat]) categories[cat] = [];
        categories[cat].push(c);
    });
    
    // Sortuj: online na górze
    const onlineStatuses = [0x0002, 0x0003, 0x0017];
    Object.keys(categories).forEach(cat => {
        categories[cat].sort((a, b) => {
            const aOnline = onlineStatuses.includes(a.status) ? 0 : 1;
            const bOnline = onlineStatuses.includes(b.status) ? 0 : 1;
            return aOnline - bOnline || a.nickname.localeCompare(b.nickname);
        });
    });
    
    let html = '';
    Object.entries(categories).forEach(([cat, contacts]) => {
        html += `<div class="contact-category">${cat}</div>`;
        contacts.forEach(c => {
            const online = onlineStatuses.includes(c.status);
            html += `
                <div class="contact-item ${online ? 'online' : ''}" 
                     onclick="openChat(${c.uin}, '${c.nickname}')" 
                     ondblclick="openChat(${c.uin}, '${c.nickname}')">
                    <span class="contact-status-icon">${getStatusIcon(c.status)}</span>
                    <span class="contact-nickname">${c.nickname}</span>
                    <span class="contact-description">${c.description || ''}</span>
                </div>`;
        });
    });
    
    list.innerHTML = html;
}

// ========== CZAT ==========
function openChat(uin, nickname) {
    appState.currentChatUin = uin;
    
    document.getElementById('contactsPanel').style.display = 'none';
    document.getElementById('chatPanel').style.display = 'flex';
    document.getElementById('chatTitle').textContent = `Czat - ${nickname}`;
    
    renderChatMessages();
    
    // Oznacz jako przeczytane
    if (appState.activeChats[uin]) {
        appState.activeChats[uin].forEach(msg => {
            msg.read = true;
        });
    }
}

function closeChat() {
    document.getElementById('chatPanel').style.display = 'none';
    document.getElementById('contactsPanel').style.display = 'flex';
    appState.currentChatUin = null;
}

function renderChatMessages() {
    const container = document.getElementById('chatMessages');
    const uin = appState.currentChatUin;
    const messages = appState.activeChats[uin] || [];
    
    if (messages.length === 0) {
        container.innerHTML = '<div class="empty-contacts">Brak wiadomości. Rozpocznij rozmowę!</div>';
        return;
    }
    
    let html = '';
    messages.forEach(msg => {
        const time = new Date(msg.timestamp).toLocaleTimeString('pl-PL', {hour:'2-digit', minute:'2-digit'});
        const sender = msg.isOutgoing ? 'Ty' : msg.sender;
        const cssClass = msg.isOutgoing ? 'outgoing' : 'incoming';
        
        let content = escapeHtml(msg.content);
        if (appState.settings.emoticons) {
            content = parseEmoticons(content);
        }
        
        html += `
            <div class="chat-message ${cssClass}">
                <div class="chat-message-header">${sender} - ${time}</div>
                <div class="chat-message-body">${content}</div>
            </div>`;
    });
    
    container.innerHTML = html;
    container.scrollTop = container.scrollHeight;
}

function parseEmoticons(text) {
    const emoticons = {
        ':)': '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="#FFD700"/><circle cx="6" cy="7" r="1" fill="#000"/><circle cx="10" cy="7" r="1" fill="#000"/><path d="M5 10 Q8 12 11 10" stroke="#000" stroke-width="1" fill="none"/></svg>',
        ':(': '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="#FFD700"/><circle cx="6" cy="7" r="1" fill="#000"/><circle cx="10" cy="7" r="1" fill="#000"/><path d="M5 11 Q8 9 11 11" stroke="#000" stroke-width="1" fill="none"/></svg>',
        ';)': '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="#FFD700"/><line x1="5" y1="6.5" x2="7" y2="7" stroke="#000" stroke-width="1"/><circle cx="10" cy="7" r="1" fill="#000"/><path d="M5 10 Q8 12 11 10" stroke="#000" stroke-width="1" fill="none"/></svg>',
        ':D': '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="#FFD700"/><circle cx="5.5" cy="7" r="1" fill="#000"/><circle cx="10.5" cy="7" r="1" fill="#000"/><path d="M4 10 Q8 14 12 10" stroke="#000" stroke-width="1" fill="none"/></svg>',
        ':-P': '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="#FFD700"/><circle cx="6" cy="7" r="1" fill="#000"/><circle cx="10" cy="7" r="1" fill="#000"/><path d="M8 11 L8 13" stroke="#FF6347" stroke-width="2"/></svg>',
    };
    
    let result = text;
    Object.entries(emoticons).forEach(([code, svg]) => {
        result = result.replace(new RegExp(escapeRegex(code), 'g'), svg);
    });
    return result;
}

function handleChatKey(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendChatMessage();
    }
}

function sendChatMessage() {
    const input = document.getElementById('chatInput');
    const content = input.value.trim();
    
    if (!content || !appState.currentChatUin) return;
    
    const message = {
        id: Date.now().toString(),
        sender: appState.currentUser.uin,
        content: content,
        timestamp: Date.now(),
        isOutgoing: true,
        read: true
    };
    
    if (!appState.activeChats[appState.currentChatUin]) {
        appState.activeChats[appState.currentChatUin] = [];
    }
    appState.activeChats[appState.currentChatUin].push(message);
    
    input.value = '';
    renderChatMessages();
    saveState();
    
    // Symuluj odpowiedź po chwili (tylko w trybie mock)
    if (appState.isMockMode) {
        setTimeout(() => {
            simulateResponse(appState.currentChatUin);
        }, 2000 + Math.random() * 3000);
    }
}

function simulateResponse(uin) {
    const responses = [
        'OK! :)', 'Rozumiem', 'Haha 😄', 'Super!', 
        'Dzięki za info', '👍', 'No pewnie!', 'Dobra, to na razie!'
    ];
    const content = responses[Math.floor(Math.random() * responses.length)];
    addIncomingMessage(uin, content);
}

function addIncomingMessage(uin, content) {
    const message = {
        id: Date.now().toString(),
        sender: uin,
        content: content,
        timestamp: Date.now(),
        isOutgoing: false,
        read: false
    };
    
    if (!appState.activeChats[uin]) {
        appState.activeChats[uin] = [];
    }
    appState.activeChats[uin].push(message);
    
    saveState();
    
    // Odtwórz dźwięk
    if (appState.settings.sounds) {
        playNotificationSound();
    }
    
    // Aktualizuj UI jeśli czat jest otwarty
    if (appState.currentChatUin === uin) {
        renderChatMessages();
    }
    
    // Powiadomienie systemowe
    showNotification(uin, content);
}

// ========== POWIADOMIENIA ==========
function showNotification(uin, content) {
    if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(`GG: ${uin}`, {
            body: content.substring(0, 100),
            icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="%23FFD700"/></svg>'
        });
    }
}

function playNotificationSound() {
    // Prosty dźwięk przez Web Audio API
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = 800;
        oscillator.type = 'sine';
        gainNode.gain.value = 0.3;
        
        oscillator.start();
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.2);
        oscillator.stop(audioContext.currentTime + 0.2);
    } catch(e) {
        // Web Audio API niedostępne
    }
}

// Prośba o pozwolenie na powiadomienia
if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
}

// ========== KATALOG PUBLICZNY ==========
function openPublicDirectory() {
    document.getElementById('directoryModal').style.display = 'flex';
}

function closePublicDirectory() {
    document.getElementById('directoryModal').style.display = 'none';
}

function searchDirectory() {
    const uinFilter = document.getElementById('searchUin').value.toLowerCase();
    const nickFilter = document.getElementById('searchNick').value.toLowerCase();
    const cityFilter = document.getElementById('searchCity').value.toLowerCase();
    
    // Mock bazy danych
    const mockDirectory = [
        { uin: 2001, nickname: 'PiotrNowak', status: 0x0002, description: 'Dostępny', city: 'Warszawa' },
        { uin: 2002, nickname: 'MagdaK', status: 0x0002, description: 'Hej!', city: 'Kraków' },
        { uin: 2003, nickname: 'Krzysztof', status: 0x0014, description: '', city: 'Gdańsk' },
        { uin: 2004, nickname: 'AniaB', status: 0x0003, description: 'Zajęta', city: 'Wrocław' },
        { uin: 2005, nickname: 'MarcinX', status: 0x0017, description: 'PoGGadaj!', city: 'Poznań' },
        { uin: 2006, nickname: 'KasiaNowak', status: 0x0002, description: 'Siemka :)', city: 'Warszawa' },
    ];
    
    const results = mockDirectory.filter(p => {
        const matchUin = uinFilter ? p.uin.toString().includes(uinFilter) : true;
        const matchNick = nickFilter ? p.nickname.toLowerCase().includes(nickFilter) : true;
        const matchCity = cityFilter ? p.city.toLowerCase().includes(cityFilter) : true;
        return matchUin && matchNick && matchCity;
    });
    
    const container = document.getElementById('searchResults');
    
    if (results.length === 0) {
        container.innerHTML = '<div class="empty-results">Brak wyników wyszukiwania</div>';
        return;
    }
    
    let html = `
        <table>
            <thead>
                <tr>
                    <th>UIN</th>
                    <th>Nick</th>
                    <th>Status</th>
                    <th>Opis</th>
                    <th>Miasto</th>
                    <th></th>
                </tr>
            </thead>
            <tbody>`;
    
    results.forEach(p => {
        const alreadyAdded = appState.contacts.some(c => c.uin === p.uin);
        html += `
            <tr>
                <td>${p.uin}</td>
                <td>${p.nickname}</td>
                <td>${getStatusLabel(p.status)}</td>
                <td>${p.description || ''}</td>
                <td>${p.city}</td>
                <td>
                    ${alreadyAdded ? 
                        '<span style="color:#888;font-size:10px;">Dodany</span>' : 
                        `<button class="btn-retro btn-small" onclick="addContactFromDirectory(${p.uin},'${p.nickname}','${p.city}')">Dodaj</button>`
                    }
                </td>
            </tr>`;
    });
    
    html += '</tbody></table>';
    container.innerHTML = html;
}

function addContactFromDirectory(uin, nickname, city) {
    if (appState.contacts.some(c => c.uin === uin)) {
        alert('Ten kontakt już jest na liście!');
        return;
    }
    
    appState.contacts.push({
        uin: uin,
        nickname: nickname,
        status: 0x0001,
        description: city,
        category: 'Nowi'
    });
    
    saveState();
    renderContacts();
    searchDirectory(); // Odśwież tabelę
}

// ========== USTAWIENIA ==========
function toggleSettings() {
    const modal = document.getElementById('settingsModal');
    modal.style.display = modal.style.display === 'flex' ? 'none' : 'flex';
}

function toggleSounds() {
    appState.settings.sounds = document.getElementById('soundToggle').checked;
    saveSettings();
}

function toggleEmoticons() {
    appState.settings.emoticons = document.getElementById('emoticonToggle').checked;
    saveSettings();
}

function clearAllData() {
    if (confirm('Czy na pewno chcesz usunąć wszystkie dane? Tej operacji nie można cofnąć!')) {
        localStorage.clear();
        appState.contacts = [];
        appState.activeChats = {};
        appState.currentChatUin = null;
        renderContacts();
        document.getElementById('chatPanel').style.display = 'none';
        document.getElementById('contactsPanel').style.display = 'flex';
        alert('Dane zostały wyczyszczone.');
    }
}

// ========== FUNKCJE POMOCNICZE ==========
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function escapeRegex(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ========== PRZYCISKI OKNA ==========
function minimizeWindow() {
    document.body.style.opacity = '0.5';
    setTimeout(() => { document.body.style.opacity = '1'; }, 100);
}

function maximizeWindow() {
    const app = document.getElementById('app');
    if (app.style.width === '100vw') {
        app.style.width = '380px';
        app.style.height = '600px';
    } else {
        app.style.width = '100vw';
        app.style.height = '100vh';
    }
}

function closeWindow() {
    if (confirm('Zamknąć aplikację?')) {
        document.body.innerHTML = '<div style="text-align:center;margin-top:50vh;color:white;font-family:Tahoma;transform:translateY(-50%)">Do zobaczenia! 👋</div>';
    }
}

// ========== MOCK SERWER (symulacja) ==========
async function connectMock(uin, password) {
    // Symulacja połączenia
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Symulacja otrzymania seed
    const seed = Math.floor(Math.random() * 0xFFFFFFFF);
    
    // Oblicz hash (SHA-1 z password + seed)
    const hashInput = password + seed.toString();
    const hash = await calculateSHA1(hashInput);
    
    // Symulacja logowania
    console.log('Mock login:', { uin, seed, hash: Array.from(hash.slice(0,5)) + '...' });
    
    appState.currentUser.uin = uin;
    appState.connectionStatus = 'connected';
    updateConnectionUI();
    updateStatusUI();
    
    document.getElementById('loginPanel').style.display = 'none';
    document.getElementById('contactsPanel').style.display = 'flex';
    
    saveState();
    startMockMessages();
}