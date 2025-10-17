import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Request } from '@nestjs/common';
import { BotsService } from './bots.service';
import { CreateBotDto } from './dto/create-bot.dto';
import { UpdateBotDto } from './dto/update-bot.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('bots')
@UseGuards(JwtAuthGuard)
export class BotsController {
  constructor(private readonly botsService: BotsService) {}

  @Post()
  create(@Body() createBotDto: CreateBotDto, @Request() req) {
    return this.botsService.create(createBotDto, req.user.userId);
  }

  @Get()
  findAll(@Request() req) {
    return this.botsService.findAll(req.user.userId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Request() req) {
    return this.botsService.findOne(id, req.user.userId);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateBotDto: UpdateBotDto, @Request() req) {
    return this.botsService.update(id, updateBotDto, req.user.userId);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Request() req) {
    return this.botsService.remove(id, req.user.userId);
  }

  @Patch(':id/activate')
  activate(@Param('id') id: string, @Body('isActive') isActive: boolean, @Request() req) {
    return this.botsService.activate(id, req.user.userId, isActive);
  }
}

