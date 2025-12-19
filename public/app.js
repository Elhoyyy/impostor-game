const socket = io();

// Estado del juego
const state = {
    playerName: '',
    roomCode: '',
    isAdmin: false,
    currentScreen: 'start',
    settings: {
        minPlayers: 3,
        maxPlayers: 20,
        numImpostors: 1,
        showCategoryToImpostor: false
    }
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
    maxPlayers: document.getElementById('maxPlayers'),
    adminPanel: document.getElementById('adminPanel'),
    adminGameControls: document.getElementById('adminGameControls'),
    categoryDisplay: document.getElementById('categoryDisplay'),
    totalPlayersDisplay: document.getElementById('totalPlayersDisplay'),
    numImpostorsDisplay: document.getElementById('numImpostorsDisplay'),
    wordDisplay: document.getElementById('wordDisplay'),
    roleHint: document.getElementById('roleHint'),
    errorMessage: document.getElementById('errorMessage'),
    // Nuevos elementos
    numImpostors: document.getElementById('numImpostors'),
    showCategoryToImpostor: document.getElementById('showCategoryToImpostor'),
    minPlayers: document.getElementById('minPlayers'),
    maxPlayersInput: document.getElementById('maxPlayersInput'),
    saveSettingsBtn: document.getElementById('saveSettingsBtn')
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

// Event Listeners - Configuración
elements.saveSettingsBtn.addEventListener('click', () => {
    const settings = {
        numImpostors: parseInt(elements.numImpostors.value),
        showCategoryToImpostor: elements.showCategoryToImpostor.checked,
        minPlayers: parseInt(elements.minPlayers.value),
        maxPlayers: parseInt(elements.maxPlayersInput.value)
    };

    if (settings.minPlayers > settings.maxPlayers) {
        showError('El mínimo no puede ser mayor que el máximo');
        return;
    }

    state.settings = settings;
    socket.emit('updateSettings', { roomCode: state.roomCode, settings });
    showError('✅ Configuración guardada correctamente');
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
    
    if (data.settings) {
        state.settings = data.settings;
    }
    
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
    elements.maxPlayers.textContent = state.settings.maxPlayers;
    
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
        
        // Botón de expulsar para admin
        if (state.isAdmin && player.id !== socket.id) {
            const kickBtn = document.createElement('button');
            kickBtn.className = 'btn-kick';
            kickBtn.textContent = '❌';
            kickBtn.title = 'Expulsar jugador';
            kickBtn.onclick = () => {
                socket.emit('kickPlayer', { roomCode: state.roomCode, playerId: player.id });
            };
            playerItem.appendChild(kickBtn);
        }
        
        elements.playersList.appendChild(playerItem);
    });
});

socket.on('gameStarted', (data) => {
    elements.categoryDisplay.textContent = data.category;
    elements.totalPlayersDisplay.textContent = data.totalPlayers;
    elements.numImpostorsDisplay.textContent = data.numImpostors;
    elements.wordDisplay.textContent = data.word;
    
    if (data.isImpostor) {
        elements.wordDisplay.classList.add('impostor');
        elements.roleHint.textContent = `🎭 ¡Eres el IMPOSTOR! ${data.numImpostors > 1 ? 'Hay ' + data.numImpostors + ' impostores.' : ''} Intenta que no te descubran.`;
        elements.roleHint.style.color = '#e74c3c';
    } else {
        elements.wordDisplay.classList.remove('impostor');
        elements.roleHint.textContent = `🕵️ Encuentra ${data.numImpostors > 1 ? 'a los ' + data.numImpostors + ' impostores' : 'al impostor'} sin revelar la palabra.`;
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

socket.on('settingsUpdated', (settings) => {
    state.settings = settings;
    elements.maxPlayers.textContent = settings.maxPlayers;
});

socket.on('kicked', (data) => {
    showError(data.message);
    setTimeout(() => {
        location.reload();
    }, 2000);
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

// Auto-unirse si hay un código de sala en la URL
window.addEventListener('DOMContentLoaded', () => {
    const urlParams = new URLSearchParams(window.location.search);
    const roomCode = urlParams.get('room');
    
    if (roomCode) {
        elements.roomCodeInput.value = roomCode.toUpperCase();
        showScreen('start');
    }
});
