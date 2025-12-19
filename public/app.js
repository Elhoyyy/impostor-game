const socket = io();

// Estado del juego
const state = {
    playerName: '',
    roomCode: '',
    isAdmin: false,
    currentScreen: 'start'
};

// Elementos del DOM
const screens = {
    start: document.getElementById('startScreen'),
    join: document.getElementById('joinScreen'),
    lobby: document.getElementById('lobbyScreen'),
    game: document.getElementById('gameScreen')
};

const elements = {
    playerNameInput: document.getElementById('playerName'),
    roomCodeInput: document.getElementById('roomCodeInput'),
    createRoomBtn: document.getElementById('createRoomBtn'),
    joinRoomBtn: document.getElementById('joinRoomBtn'),
    confirmJoinBtn: document.getElementById('confirmJoinBtn'),
    backToStartBtn: document.getElementById('backToStartBtn'),
    startGameBtn: document.getElementById('startGameBtn'),
    resetGameBtn: document.getElementById('resetGameBtn'),
    leaveLobbyBtn: document.getElementById('leaveLobbyBtn'),
    categorySelect: document.getElementById('categorySelect'),
    roomCodeDisplay: document.getElementById('roomCodeDisplay'),
    playerRoleDisplay: document.getElementById('playerRoleDisplay'),
    playersList: document.getElementById('playersList'),
    playerCount: document.getElementById('playerCount'),
    adminPanel: document.getElementById('adminPanel'),
    adminGameControls: document.getElementById('adminGameControls'),
    categoryDisplay: document.getElementById('categoryDisplay'),
    totalPlayersDisplay: document.getElementById('totalPlayersDisplay'),
    wordDisplay: document.getElementById('wordDisplay'),
    roleHint: document.getElementById('roleHint'),
    errorMessage: document.getElementById('errorMessage')
};

// Funciones de navegación
function showScreen(screenName) {
    Object.values(screens).forEach(screen => screen.classList.remove('active'));
    screens[screenName].classList.add('active');
    state.currentScreen = screenName;
}

function showError(message) {
    elements.errorMessage.textContent = message;
    elements.errorMessage.classList.add('show');
    setTimeout(() => {
        elements.errorMessage.classList.remove('show');
    }, 4000);
}

// Event Listeners - Inicio
elements.createRoomBtn.addEventListener('click', () => {
    const playerName = elements.playerNameInput.value.trim();
    if (!playerName) {
        showError('Por favor ingresa tu nombre');
        return;
    }
    state.playerName = playerName;
    socket.emit('createRoom', playerName);
});

elements.joinRoomBtn.addEventListener('click', () => {
    const playerName = elements.playerNameInput.value.trim();
    if (!playerName) {
        showError('Por favor ingresa tu nombre');
        return;
    }
    state.playerName = playerName;
    showScreen('join');
});

elements.confirmJoinBtn.addEventListener('click', () => {
    const roomCode = elements.roomCodeInput.value.trim().toUpperCase();
    if (!roomCode) {
        showError('Por favor ingresa el código de sala');
        return;
    }
    socket.emit('joinRoom', { roomCode, playerName: state.playerName });
});

elements.backToStartBtn.addEventListener('click', () => {
    showScreen('start');
});

elements.leaveLobbyBtn.addEventListener('click', () => {
    location.reload();
});

// Event Listeners - Juego
elements.startGameBtn.addEventListener('click', () => {
    const category = elements.categorySelect.value;
    socket.emit('startGame', { roomCode: state.roomCode, category });
});

elements.resetGameBtn.addEventListener('click', () => {
    socket.emit('resetGame', state.roomCode);
});

// Socket eventos
socket.on('roomCreated', (data) => {
    state.roomCode = data.roomCode;
    state.isAdmin = data.isAdmin;
    
    elements.roomCodeDisplay.textContent = data.roomCode;
    elements.playerRoleDisplay.textContent = 'Eres el Admin de la sala';
    elements.playerRoleDisplay.style.color = '#eeb333ff';
    elements.playerRoleDisplay.style.fontWeight = 'bold';
    elements.adminPanel.style.display = 'block';
    
    showScreen('lobby');
    socket.emit('getPlayers', state.roomCode);
});

socket.on('joinedRoom', (data) => {
    state.roomCode = data.roomCode;
    state.isAdmin = data.isAdmin;
    
    elements.roomCodeDisplay.textContent = data.roomCode;
    
    if (data.isAdmin) {
        elements.playerRoleDisplay.textContent = '👑 Eres el Admin de la sala';
        elements.playerRoleDisplay.style.color = '#6c5ce7';
        elements.adminPanel.style.display = 'block';
    } else {
        elements.playerRoleDisplay.textContent = '👤 Esperando que el admin inicie la partida...';
        elements.playerRoleDisplay.style.color = '#636e72';
        elements.adminPanel.style.display = 'none';
    }
    
    showScreen('lobby');
});

socket.on('playersUpdate', (players) => {
    elements.playersList.innerHTML = '';
    elements.playerCount.textContent = players.length;
    
    players.forEach((player, index) => {
        const playerItem = document.createElement('div');
        playerItem.className = 'player-item';
        
        const playerIcon = document.createElement('div');
        playerIcon.className = 'player-icon';
        playerIcon.textContent = player.name.charAt(0).toUpperCase();
        
        const playerName = document.createElement('div');
        playerName.className = 'player-name';
        playerName.textContent = player.name;
        
        playerItem.appendChild(playerIcon);
        playerItem.appendChild(playerName);
        elements.playersList.appendChild(playerItem);
    });
});

socket.on('gameStarted', (data) => {
    elements.categoryDisplay.textContent = data.category;
    elements.totalPlayersDisplay.textContent = data.totalPlayers;
    elements.wordDisplay.textContent = data.word;
    
    if (data.isImpostor) {
        elements.wordDisplay.classList.add('impostor');
        elements.roleHint.textContent = '🎭 ¡Eres el IMPOSTOR! Intenta que no te descubran.';
        elements.roleHint.style.color = '#e74c3c';
    } else {
        elements.wordDisplay.classList.remove('impostor');
        elements.roleHint.textContent = '🕵️ Encuentra al impostor sin revelar la palabra.';
        elements.roleHint.style.color = '#00b894';
    }
    
    if (state.isAdmin) {
        elements.adminGameControls.style.display = 'block';
    }
    
    showScreen('game');
});

socket.on('gameReset', () => {
    showScreen('lobby');
    socket.emit('getPlayers', state.roomCode);
});

socket.on('roomClosed', (data) => {
    showError(data.message);
    setTimeout(() => {
        location.reload();
    }, 2000);
});

socket.on('error', (data) => {
    showError(data.message);
});

// Permitir enter para enviar
elements.playerNameInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        elements.createRoomBtn.click();
    }
});

elements.roomCodeInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        elements.confirmJoinBtn.click();
    }
});
