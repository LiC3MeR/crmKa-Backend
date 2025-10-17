import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

interface User {
  id: string;
  color: string;
  cursor: { x: number; y: number };
  name: string;
}

interface FlowState {
  nodes: any[];
  edges: any[];
}

@WebSocketGateway({
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://192.168.1.41:8000',
    credentials: true,
  },
})
export class CollaborationGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private users: Map<string, User> = new Map();
  private flowState: FlowState = {
    nodes: [],
    edges: [],
  };

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);

    // Generate random color for user cursor
    const userColor = `hsl(${Math.random() * 360}, 70%, 60%)`;
    const userNumber = this.users.size + 1;

    this.users.set(client.id, {
      id: client.id,
      color: userColor,
      cursor: { x: 0, y: 0 },
      name: `User ${userNumber}`,
    });

    console.log(`Total users online: ${this.users.size}`);

    // Send current state to new user
    client.emit('init', {
      userId: client.id,
      users: Array.from(this.users.values()),
      flowState: this.flowState,
    });

    // Broadcast new user to others
    const newUser = this.users.get(client.id);
    client.broadcast.emit('user-joined', newUser);
  }

  handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`);
    this.users.delete(client.id);
    this.server.emit('user-left', client.id);
  }

  @SubscribeMessage('cursor-move')
  handleCursorMove(client: Socket, position: { x: number; y: number }) {
    const user = this.users.get(client.id);
    if (user) {
      user.cursor = position;
      client.broadcast.emit('cursor-update', {
        userId: client.id,
        cursor: position,
      });
    }
  }

  @SubscribeMessage('nodes-change')
  handleNodesChange(client: Socket, data: any) {
    const nodes = data.nodes || data;
    const timestamp = Date.now();

    this.flowState.nodes = nodes;

    client.broadcast.emit('nodes-update', {
      nodes,
      timestamp,
      userId: client.id,
    });
  }

  @SubscribeMessage('edges-change')
  handleEdgesChange(client: Socket, edges: any[]) {
    const timestamp = Date.now();
    this.flowState.edges = edges;

    client.broadcast.emit('edges-update', {
      edges,
      timestamp,
      userId: client.id,
    });
  }
}

