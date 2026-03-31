const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const { Chess } = require('chess.js');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

// Servir archivos estáticos
app.use(express.static(path.join(__dirname, '/')));

const rooms = new Map();

io.on('connection', (socket) => {
    console.log('Usuario conectado:', socket.id);

    socket.on('createRoom', (data) => {
        const roomId = Math.random().toString(36).substring(2, 8).toUpperCase();
        rooms.set(roomId, {
            players: { [socket.id]: 'w' },
            game: new Chess()
        });
        socket.join(roomId);
        socket.emit('roomCreated', { roomId, color: 'w' });
        console.log(`Sala ${roomId} creada por ${socket.id}`);
    });

    socket.on('joinRoom', (roomId) => {
        const room = rooms.get(roomId);
        if (room && Object.keys(room.players).length < 2) {
            room.players[socket.id] = 'b';
            socket.join(roomId);
            socket.emit('roomJoined', { roomId, color: 'b' });
            io.to(roomId).emit('gameStart');
            console.log(`Usuario ${socket.id} unido a sala ${roomId}`);
        } else {
            socket.emit('errorMsg', 'La sala no existe o está llena.');
        }
    });

    socket.on('move', ({ roomId, move }) => {
        const room = rooms.get(roomId);
        if (room) {
            try {
                const result = room.game.move(move);
                if (result) {
                    socket.to(roomId).emit('opponentMove', move);
                }
            } catch (e) {
                console.error('Error en movimiento:', e);
            }
        }
    });

    socket.on('disconnect', () => {
        console.log('Usuario desconectado:', socket.id);
        // Lógica para cerrar la sala si alguien se va (simplificada)
    });
});

server.listen(PORT, () => {
    console.log(`Servidor Multijugador activo en puerto ${PORT}`);
});
