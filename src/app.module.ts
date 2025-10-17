import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { BotsModule } from './bots/bots.module';
import { CollaborationModule } from './collaboration/collaboration.module';
import { TelegramModule } from './telegram/telegram.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRoot({
      type: 'sqlite',
      database: process.env.DATABASE_PATH || './database.sqlite',
      entities: [__dirname + '/**/*.entity{.ts,.js}'],
      synchronize: true, // Only for development!
      logging: process.env.NODE_ENV === 'development',
    }),
    AuthModule,
    BotsModule,
    CollaborationModule,
    TelegramModule,
  ],
})
export class AppModule {}

