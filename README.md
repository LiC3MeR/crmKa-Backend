# Bot Constructor Backend (NestJS)

Modern backend for Bot Constructor with real-time collaboration, SQLite database, JWT authentication, and Telegram Bot API integration.

## 🚀 Features

- **RESTful API** - Complete CRUD operations for bots
- **JWT Authentication** - Secure user registration and login
- **SQLite Database** - Lightweight and fast with TypeORM
- **WebSocket Gateway** - Real-time collaboration
- **Telegram Integration** - Test and deploy bots to Telegram
- **TypeScript** - Full type safety

## 📦 Installation

```bash
cd backend
npm install
```

## ⚙️ Configuration

Create `.env` file from `.env.example`:

```bash
cp .env.example .env
```

Edit `.env`:

```env
PORT=8001
DATABASE_PATH=./database.sqlite
JWT_SECRET=your-secret-key
JWT_EXPIRATION=7d
TELEGRAM_BOT_TOKEN=your-telegram-bot-token
CORS_ORIGIN=http://localhost:8000
```

## 🏃 Running

```bash
# Development
npm run start:dev

# Production build
npm run build
npm run start:prod
```

Server runs on `http://localhost:8001`

## 📚 API Endpoints

### Authentication

- `POST /auth/register` - Register new user
- `POST /auth/login` - Login user
- `GET /auth/me` - Get current user profile

### Bots

- `GET /bots` - Get all user's bots
- `POST /bots` - Create new bot
- `GET /bots/:id` - Get bot by ID
- `PATCH /bots/:id` - Update bot
- `DELETE /bots/:id` - Delete bot
- `PATCH /bots/:id/activate` - Activate/deactivate bot

### Telegram

- `POST /telegram/:botId/start` - Start Telegram bot
- `POST /telegram/:botId/stop` - Stop Telegram bot
- `POST /telegram/:botId/test` - Test bot with message

### WebSocket Events

- `init` - Initial connection with users and flow state
- `cursor-move` - Cursor position update
- `nodes-change` - Flow nodes update
- `edges-change` - Flow edges update
- `user-joined` - New user joined
- `user-left` - User disconnected

## 🗄️ Database Schema

### Users
- id (UUID)
- email (unique)
- password (hashed)
- name
- createdAt
- updatedAt

### Bots
- id (UUID)
- name
- description
- flowData (JSON)
- telegramBotToken
- isActive
- userId (foreign key)
- createdAt
- updatedAt

## 🔒 Security

- Passwords hashed with bcrypt
- JWT tokens for authentication
- Protected routes with guards
- CORS enabled

## 📝 License

MIT

