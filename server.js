// server.js - Deploy to Render.com
const { WebSocketServer } = require('ws');
const PORT = process.env.PORT || 8080;
const wss = new WebSocketServer({ port: PORT });

console.log(`Global Multi-Directional E2EE Router active on port ${PORT}`);
const rooms = new Map();

wss.on('connection', (ws) => {
    let currentRoom = null;

    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message);
            
            if (data.action === "JOIN_ROOM") {
                currentRoom = data.roomId;
                if (!rooms.has(currentRoom)) rooms.set(currentRoom, new Set());
                rooms.get(currentRoom).add(ws);
                console.log(`[NODE CONNECTED] Joined Room: ${currentRoom}`);
            }
            
            if (data.action === "THROW_DATA" && currentRoom) {
                const clientSet = rooms.get(currentRoom);
                for (let client of clientSet) {
                    if (client !== ws && client.readyState === ws.OPEN) {
                        client.send(JSON.stringify(data));
                    }
                }
            }
        } catch (e) { console.error("Malformed transmission frame received."); }
    });

    ws.on('close', () => {
        if (currentRoom && rooms.has(currentRoom)) {
            rooms.get(currentRoom).delete(ws);
            if (rooms.get(currentRoom).size === 0) rooms.delete(currentRoom);
        }
    });
});
