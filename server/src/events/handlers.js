import Room from '../game/Room.js';

const rooms = new Map(); // roomCode -> Room
const playerRooms = new Map(); // socketId -> roomCode
const tokenRooms = new Map(); // playerToken -> roomCode

function findRoomByCode(code) {
  return rooms.get(code.toUpperCase()) || null;
}

function cleanupRoom(code) {
  const room = rooms.get(code);
  if (room && room.isEmpty()) {
    // Clean token mappings
    for (const [token, rc] of tokenRooms.entries()) {
      if (rc === code) tokenRooms.delete(token);
    }
    rooms.delete(code);
  }
}

export default function registerHandlers(io) {
  io.on('connection', (socket) => {
    console.log(`Connected: ${socket.id}`);

    socket.on('create-room', ({ playerName }) => {
      if (!playerName || typeof playerName !== 'string' || playerName.trim().length === 0) {
        socket.emit('error', { message: 'Nome inválido' });
        return;
      }
      const safeName = playerName.trim().slice(0, 20);

      const room = new Room(socket.id, safeName);

      // Ensure unique code
      let attempts = 0;
      while (rooms.has(room.code) && attempts < 10) {
        room.code = Room.prototype.constructor === Room ? room.code : '';
        // regenerate
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        let code = '';
        for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
        room.code = code;
        attempts++;
      }

      rooms.set(room.code, room);
      playerRooms.set(socket.id, room.code);
      socket.join(room.code);

      const player = room.playerMap.get(socket.id);
      tokenRooms.set(player.token, room.code);

      socket.emit('room-created', { roomCode: room.code, token: player.token });
      io.to(room.code).emit('room-updated', { players: room.getPlayerList() });
    });

    socket.on('join-room', ({ roomCode, playerName }) => {
      if (!playerName || typeof playerName !== 'string' || playerName.trim().length === 0) {
        socket.emit('error', { message: 'Nome inválido' });
        return;
      }
      if (!roomCode || typeof roomCode !== 'string') {
        socket.emit('error', { message: 'Código de sala inválido' });
        return;
      }

      const safeName = playerName.trim().slice(0, 20);
      const code = roomCode.toUpperCase().trim();
      const room = findRoomByCode(code);

      if (!room) {
        socket.emit('error', { message: 'Sala não encontrada' });
        return;
      }

      const result = room.addPlayer(socket.id, safeName);
      if (result.error) {
        socket.emit('error', { message: result.error });
        return;
      }

      playerRooms.set(socket.id, code);
      tokenRooms.set(result.player.token, code);
      socket.join(code);

      socket.emit('room-joined', { roomCode: code, token: result.player.token, players: room.getPlayerList() });
      io.to(code).emit('room-updated', { players: room.getPlayerList() });
    });

    socket.on('rejoin', ({ token }) => {
      if (!token || typeof token !== 'string') {
        socket.emit('rejoin-failed', { message: 'Token inválido' });
        return;
      }

      const code = tokenRooms.get(token);
      if (!code) {
        socket.emit('rejoin-failed', { message: 'Sessão expirada' });
        return;
      }

      const room = findRoomByCode(code);
      if (!room) {
        tokenRooms.delete(token);
        socket.emit('rejoin-failed', { message: 'Sala não existe mais' });
        return;
      }

      const player = room.findPlayerByToken(token);
      if (!player) {
        tokenRooms.delete(token);
        socket.emit('rejoin-failed', { message: 'Jogador não encontrado' });
        return;
      }

      const oldId = player.id;
      room.reconnectPlayer(oldId, socket.id);
      playerRooms.delete(oldId);
      playerRooms.set(socket.id, code);
      socket.join(code);

      const gs = room.gameState;
      const isPlaying = gs.state === 'PLAYING';

      socket.emit('rejoin-success', {
        roomCode: code,
        isHost: socket.id === room.hostId,
        isPlaying,
        gameState: isPlaying ? gs.toJSON() : null,
        players: room.getPlayerList(),
      });

      io.to(code).emit('room-updated', { players: room.getPlayerList() });
    });

    socket.on('start-game', () => {
      const code = playerRooms.get(socket.id);
      if (!code) return;

      const room = findRoomByCode(code);
      if (!room) return;

      if (socket.id !== room.hostId) {
        socket.emit('error', { message: 'Apenas o host pode iniciar o jogo' });
        return;
      }

      const result = room.startGame();
      if (result.error) {
        socket.emit('error', { message: result.error });
        return;
      }

      io.to(code).emit('game-started', { gameState: result.gameState });
    });

    socket.on('roll-dice', () => {
      const code = playerRooms.get(socket.id);
      if (!code) return;

      const room = findRoomByCode(code);
      if (!room) return;

      const result = room.gameState.rollDice(socket.id);
      if (result.error) {
        socket.emit('error', { message: result.error });
        return;
      }

      const possibleScores = room.gameState.getPossibleScoresFor(socket.id);

      io.to(code).emit('dice-rolled', {
        dice: result.dice,
        rollsLeft: result.rollsLeft,
        locked: [...room.gameState.locked],
        possibleScores,
        currentPlayerId: room.gameState.currentPlayerId,
      });
    });

    socket.on('toggle-lock', ({ index }) => {
      const code = playerRooms.get(socket.id);
      if (!code) return;

      const room = findRoomByCode(code);
      if (!room) return;

      const result = room.gameState.toggleLock(socket.id, index);
      if (result.error) {
        socket.emit('error', { message: result.error });
        return;
      }

      io.to(code).emit('dice-locked', {
        index: result.index,
        locked: result.locked,
        allLocked: [...room.gameState.locked],
      });
    });

    socket.on('choose-score', ({ category }) => {
      const code = playerRooms.get(socket.id);
      if (!code) return;

      const room = findRoomByCode(code);
      if (!room) return;

      const result = room.gameState.chooseScore(socket.id, category);
      if (result.error) {
        socket.emit('error', { message: result.error });
        return;
      }

      io.to(code).emit('score-updated', {
        playerId: result.playerId,
        category: result.category,
        score: result.score,
        totalScore: result.totalScore,
      });

      if (result.gameOver) {
        io.to(code).emit('game-over', {
          rankings: room.gameState.getRankings(),
        });
      } else {
        io.to(code).emit('turn-changed', {
          currentPlayerId: result.nextPlayerId,
          round: result.round,
          gameState: room.gameState.toJSON(),
        });
      }
    });

    socket.on('disconnect', () => {
      console.log(`Disconnected: ${socket.id}`);
      const code = playerRooms.get(socket.id);
      if (!code) return;

      const room = findRoomByCode(code);
      if (!room) return;

      const player = room.removePlayer(socket.id);
      playerRooms.delete(socket.id);

      // During a game, player is kept (marked disconnected) for possible rejoin
      // If everyone is disconnected, clean up after a timeout
      if (room.gameState.state === 'PLAYING') {
        io.to(code).emit('player-disconnected', {
          playerId: socket.id,
          playerName: player?.name,
          newHostId: room.hostId,
        });

        if (room.isFullyDisconnected()) {
          // Give 2 minutes for reconnect before cleanup
          setTimeout(() => {
            if (room.isFullyDisconnected()) {
              rooms.delete(code);
              for (const [token, rc] of tokenRooms.entries()) {
                if (rc === code) tokenRooms.delete(token);
              }
            }
          }, 120000);
        }
      } else if (room.isEmpty()) {
        cleanupRoom(code);
      } else {
        io.to(code).emit('room-updated', { players: room.getPlayerList() });
        io.to(code).emit('player-disconnected', {
          playerId: socket.id,
          playerName: player?.name,
          newHostId: room.hostId,
        });
      }
    });
  });
}
