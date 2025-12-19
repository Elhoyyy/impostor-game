# Juego del Impostor

Un juego web multijugador en tiempo real donde los jugadores deben descubrir quién es el impostor.

## Descripción

En este juego, todos los jugadores reciben la misma palabra de una categoría específica, excepto uno que recibe la palabra "IMPOSTOR". Los jugadores deben describir su palabra sin revelarla completamente para encontrar al impostor.

## Características

- **Sala de espera**: El admin crea una sala y los jugadores se unen con un código
- **8 categorías diferentes**:
  - Paquetes de Frutas
  - Reino Animal
  - Fútbol y Deportes
  - Películas y Entretenimiento
  - Tecnologías e Innovación
  - Música e Instrumentos
  - Aula Educativa
  - Videojuegos
- **Categoría aleatoria**: Opción para seleccionar una categoría al azar
- **Comunicación en tiempo real** con Socket.io
- **Roles**: Admin y Jugadores

## Instalación

1. Instala las dependencias:
```bash
npm install
```

2. Inicia el servidor:
```bash
npm start
```

3. Abre tu navegador en:
```
http://localhost:3000 o por ejemplo en http://192.168.1.XXX:3000
```

## Desarrollo

Para desarrollo con recarga automática:
```bash
npm run dev
```

## Guía: 

### Para el Admin:
1. Ingresa tu nombre
2. Haz clic en "Crear Sala (Admin)"
3. Comparte el código de sala con otros jugadores
4. Espera a que los jugadores se unan (mínimo 3)
5. Selecciona una categoría
6. Haz clic en "Iniciar Partida"

### Para los Jugadores:
1. Ingresa tu nombre
2. Haz clic en "Unirse a Sala"
3. Ingresa el código de sala proporcionado por el admin
4. Espera a que el admin inicie la partida
5. Cuando el juego comience, verás tu palabra
6. Si eres el impostor, verás "IMPOSTOR"

### Reglas del Juego:
- Los jugadores se turnan para describir su palabra sin revelarla directamente
- El impostor debe intentar mezclarse sin ser descubierto
- Después de las descripciones, los jugadores votan quién creen que es el impostor
- ¡Gana el impostor si no es descubierto, o ganan los jugadores si lo encuentran!

## Tecnologías Utilizadas

- **Backend**: Node.js, Express.js
- **Comunicación en tiempo real**: Socket.io
- **Frontend**: HTML5, CSS3, JavaScript vanilla
- **Arquitectura**: Cliente-Servidor con WebSockets

## Estructura del Proyecto

```
impostor-game/
├── server.js              # Servidor principal
├── package.json           # Dependencias del proyecto
├── README.md             # Este archivo
└── public/               # Archivos públicos
    ├── index.html        # Interfaz principal
    ├── styles.css        # Estilos
    └── app.js           # Lógica del cliente
```

## Licencia

ISC

---
