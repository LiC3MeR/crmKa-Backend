import { Controller, Post, Param, Body, UseGuards, Request } from '@nestjs/common';
import { TelegramService } from './telegram.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('telegram')
@UseGuards(JwtAuthGuard)
export class TelegramController {
  constructor(private readonly telegramService: TelegramService) {}

  @Post(':botId/start')
  async startBot(@Param('botId') botId: string, @Request() req) {
    return this.telegramService.startBot(botId, req.user.userId);
  }

  @Post(':botId/stop')
  async stopBot(@Param('botId') botId: string) {
    return this.telegramService.stopBot(botId);
  }

  @Post(':botId/test')
  async testBot(
    @Param('botId') botId: string,
    @Body('message') message: string,
    @Body('currentNodeId') currentNodeId: string,
    @Request() req
  ) {
    return this.telegramService.testBot(botId, req.user.userId, message, currentNodeId);
  }
}

