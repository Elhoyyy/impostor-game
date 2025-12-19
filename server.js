const express = require('express');
const http = require('http');
const socketIO = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIO(server);

app.use(express.static('public'));

// Categorías y palabras del juego
const gameData = {
  "Frutas": ["Manzana", "Plátano", "Naranja", "Fresa", "Uva", "Sandía", "Piña", "Mango", "Durazno", "Cereza", "Limón", "Kiwi", "Papaya", "Coco", "Aguacate", "Arándano", "Frambuesa", "Mora", "Ciruela", "Pera"],
  "Animales": ["León", "Tigre", "Elefante", "Jirafa", "Cebra", "Mono", "Panda", "Koala", "Canguro", "Pingüino", "Delfín", "Ballena", "Águila", "Búho", "Loro", "Mariposa", "Cocodrilo", "Hipopótamo", "Rinoceronte", "Guepardo", "Gorila", "Oso", "Lobo", "Zorro", "Ciervo"],
  "Futbol y Deportes": ["Fútbol", "Baloncesto", "Tenis", "Béisbol", "Soccer", "Hockey", "Golf", "Natación", "Correr", "Ciclismo", "Boxeo", "Lucha", "Surf", "Esquí", "Voleibol", "Cricket", "Rugby", "Bádminton", "Tiro con arco", "Esgrima", "Maratón", "Portero", "Estadio", "Campeonato", "Torneo"],
  "Películas y Entretenimiento": ["Avatar", "Titanic", "Inception", "Vengadores", "Matrix", "Gladiador", "Tiburón", "Rocky", "Frozen", "Shrek", "Joker", "Batman", "Superman", "Spiderman", "La Guerra de las Galaxias", "Harry Potter", "Parque Jurásico", "Terminator", "Depredador", "Alien", "Indiana Jones", "Godzilla", "Transformers", "Piratas del Caribe", "Mujer Maravilla"],
  "Tecnologías e Innovación": ["Computadora", "Teléfono inteligente", "Tableta", "Portátil", "Internet", "WiFi", "Bluetooth", "Cámara", "Televisión", "Radio", "GPS", "Dron", "Robot", "Inteligencia Artificial", "Realidad Virtual", "Computación en la nube", "Base de datos", "Algoritmo", "Red", "Servidor", "Software", "Hardware", "Procesador", "Memoria", "Teclado"],
  "Música e Instrumentos": ["Guitarra", "Piano", "Batería", "Violín", "Saxofón", "Trompeta", "Flauta", "Arpa", "Acordeón", "Armónica", "Jazz", "Rock", "Pop", "Clásica", "Blues", "Ópera", "Sinfonía", "Concierto", "Orquesta", "Banda", "Melodía", "Ritmo", "Armonía", "Compositor", "Director"],
  "Universidad": ["Matemáticas", "Ciencia", "Historia", "Geografía", "Literatura", "Biología", "Química", "Física", "Arte", "Música", "Filosofía", "Psicología", "Economía", "Sociología", "Astronomía", "Geología", "Botánica", "Zoología", "Álgebra", "Geometría", "Gramática", "Vocabulario", "Enciclopedia", "Laboratorio", "Libro de texto"],
  "Videojuegos": ["Minecraft", "Fortnite", "Roblox", "Among Us", "League of Legends", "Call of Duty", "FIFA", "Pokémon", "Mario", "Zelda", "Sonic", "Pac-Man", "Tetris", "Street Fighter", "Mortal Kombat", "Xbox", "PlayStation", "Nintendo", "Control", "Joystick", "Subir nivel", "Batalla final", "Potenciador", "Puntuación alta", "Multijugador"]
};

// Estructura de sala de juego
const rooms = new Map();

// Clase Room para gestionar cada sala
class Room {
  constructor(roomCode, adminId) {
    this.roomCode = roomCode;
    this.adminId = adminId;
    this.players = new Map();
    this.gameStarted = false;
    this.category = null;
    this.selectedWord = null;
    this.impostorIds = [];
    this.customCategories = {}; // {categoryName: [words]}
    this.settings = {
      minPlayers: 3,
      maxPlayers: 20,
      numImpostors: 1,
      showCategoryToImpostor: false
    };
  }

  addPlayer(id, name) {
    this.players.set(id, {
      id,
      name,
      word: null,
      isImpostor: false
    });
  }

  removePlayer(id) {
    this.players.delete(id);
  }

  updateSettings(settings) {
    this.settings = { ...this.settings, ...settings };
  }

  addCustomCategory(categoryName, words) {
    this.customCategories[categoryName] = words;
  }

  getAllCategories() {
    return { ...gameData, ...this.customCategories };
  }

  startGame(category) {
    this.gameStarted = true;
    this.category = category;

    if (category === 'random') {
      const allCategories = this.getAllCategories();
      const categories = Object.keys(allCategories);
      this.category = categories[Math.floor(Math.random() * categories.length)];
    }

    const allCategories = this.getAllCategories();
    const words = allCategories[this.category];
    this.selectedWord = words[Math.floor(Math.random() * words.length)];

    const playerIds = Array.from(this.players.keys());
    
    // Seleccionar múltiples impostores
    this.impostorIds = [];
    const numImpostors = Math.min(this.settings.numImpostors, playerIds.length - 1);
    const shuffledIds = [...playerIds].sort(() => Math.random() - 0.5);
    this.impostorIds = shuffledIds.slice(0, numImpostors);

    this.players.forEach((player, id) => {
      if (this.impostorIds.includes(id)) {
        player.word = "IMPOSTOR";
        player.isImpostor = true;
      } else {
        player.word = this.selectedWord;
        player.isImpostor = false;
      }
    });
  }

  resetGame() {
    this.gameStarted = false;
    this.category = null;
    this.selectedWord = null;
    this.impostorIds = [];
    this.players.forEach(player => {
      player.word = null;
      player.isImpostor = false;
    });
  }

  getPlayersList() {
    return Array.from(this.players.values()).map(p => ({
      id: p.id,
      name: p.name
    }));
  }
}

function generateRoomCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

io.on('connection', (socket) => {
  console.log('Usuario conectado:', socket.id);

  socket.on('createRoom', (playerName) => {
    const roomCode = generateRoomCode();
    const room = new Room(roomCode, socket.id);
    room.addPlayer(socket.id, playerName);
    rooms.set(roomCode, room);
    
    socket.join(roomCode);
    socket.emit('roomCreated', {
      roomCode,
      isAdmin: true,
      playerName
    });
    
    console.log(`Sala ${roomCode} creada por ${playerName}`);
  });

  socket.on('joinRoom', ({ roomCode, playerName }) => {
    const room = rooms.get(roomCode);
    
    if (!room) {
      socket.emit('error', { message: 'Sala no encontrada' });
      return;
    }

    if (room.gameStarted) {
      socket.emit('error', { message: 'La partida ya ha comenzado' });
      return;
    }

    if (room.players.size >= room.settings.maxPlayers) {
      socket.emit('error', { message: 'La sala está llena' });
      return;
    }

    room.addPlayer(socket.id, playerName);
    socket.join(roomCode);
    
    const isAdmin = socket.id === room.adminId;
    socket.emit('joinedRoom', {
      roomCode,
      isAdmin,
      playerName,
      settings: room.settings
    });

    io.to(roomCode).emit('playersUpdate', room.getPlayersList());
    
    console.log(`${playerName} se unió a la sala ${roomCode}`);
  });

  socket.on('startGame', ({ roomCode, category }) => {
    const room = rooms.get(roomCode);
    
    if (!room) {
      socket.emit('error', { message: 'Sala no encontrada' });
      return;
    }

    if (socket.id !== room.adminId) {
      socket.emit('error', { message: 'Solo el admin puede iniciar el juego' });
      return;
    }

    if (room.players.size < room.settings.minPlayers) {
      socket.emit('error', { message: `Se necesitan al menos ${room.settings.minPlayers} jugadores` });
      return;
    }

    room.startGame(category);

    room.players.forEach((player, id) => {
      io.to(id).emit('gameStarted', {
        word: player.word,
        category: room.settings.showCategoryToImpostor || !player.isImpostor ? room.category : "???",
        isImpostor: player.isImpostor,
        totalPlayers: room.players.size,
        numImpostors: room.settings.numImpostors
      });
    });

    console.log(`Juego iniciado en sala ${roomCode} - Categoría: ${room.category}`);
  });

  socket.on('getPlayers', (roomCode) => {
    const room = rooms.get(roomCode);
    if (room) {
      socket.emit('playersUpdate', room.getPlayersList());
    }
  });

  socket.on('resetGame', (roomCode) => {
    const room = rooms.get(roomCode);
    
    if (!room) return;
    
    if (socket.id !== room.adminId) {
      socket.emit('error', { message: 'Solo el admin puede reiniciar el juego' });
      return;
    }

    room.resetGame();
    io.to(roomCode).emit('gameReset');
    io.to(roomCode).emit('playersUpdate', room.getPlayersList());
  });

  socket.on('updateSettings', ({ roomCode, settings }) => {
    const room = rooms.get(roomCode);
    
    if (!room) return;
    
    if (socket.id !== room.adminId) {
      socket.emit('error', { message: 'Solo el admin puede cambiar la configuración' });
      return;
    }

    room.updateSettings(settings);
    io.to(roomCode).emit('settingsUpdated', room.settings);
  });

  socket.on('addCustomCategory', ({ roomCode, categoryName, words }) => {
    const room = rooms.get(roomCode);
    
    if (!room) return;
    
    if (socket.id !== room.adminId) {
      socket.emit('error', { message: 'Solo el admin puede agregar categorías' });
      return;
    }

    room.addCustomCategory(categoryName, words);
    io.to(roomCode).emit('customCategoryAdded', { categoryName, words });
  });

  socket.on('kickPlayer', ({ roomCode, playerId }) => {
    const room = rooms.get(roomCode);
    
    if (!room) return;
    
    if (socket.id !== room.adminId) {
      socket.emit('error', { message: 'Solo el admin puede expulsar jugadores' });
      return;
    }

    if (playerId === room.adminId) {
      socket.emit('error', { message: 'No puedes expulsarte a ti mismo' });
      return;
    }

    room.removePlayer(playerId);
    io.to(playerId).emit('kicked', { message: 'Has sido expulsado de la sala' });
    io.to(roomCode).emit('playersUpdate', room.getPlayersList());
  });

  socket.on('disconnect', () => {
    console.log('Usuario desconectado:', socket.id);
    
    rooms.forEach((room, roomCode) => {
      if (room.players.has(socket.id)) {
        room.removePlayer(socket.id);
        
        if (socket.id === room.adminId) {
          io.to(roomCode).emit('roomClosed', { message: 'El admin ha cerrado la sala' });
          rooms.delete(roomCode);
          console.log(`Sala ${roomCode} eliminada`);
        } else {
          io.to(roomCode).emit('playersUpdate', room.getPlayersList());
        }
      }
    });
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`🎮 Servidor del Impostor corriendo en http://0.0.0.0:${PORT}`);
});
