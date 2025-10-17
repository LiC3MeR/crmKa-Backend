import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Bot } from './entities/bot.entity';
import { CreateBotDto } from './dto/create-bot.dto';
import { UpdateBotDto } from './dto/update-bot.dto';

@Injectable()
export class BotsService {
  constructor(
    @InjectRepository(Bot)
    private botRepository: Repository<Bot>,
  ) {}

  async create(createBotDto: CreateBotDto, userId: string) {
    const bot = this.botRepository.create({
      ...createBotDto,
      userId,
      flowData: JSON.stringify(createBotDto.flowData || { nodes: [], edges: [] }),
    });

    return this.botRepository.save(bot);
  }

  async findAll(userId: string) {
    return this.botRepository.find({
      where: { userId },
      order: { updatedAt: 'DESC' },
    });
  }

  async findOne(id: string, userId: string) {
    const bot = await this.botRepository.findOne({ where: { id } });
    
    if (!bot) {
      throw new NotFoundException('Bot not found');
    }

    if (bot.userId !== userId) {
      throw new ForbiddenException('Access denied');
    }

    return {
      ...bot,
      flowData: JSON.parse(bot.flowData),
    };
  }

  async update(id: string, updateBotDto: UpdateBotDto, userId: string) {
    // Get bot from DB directly (not parsed)
    const bot = await this.botRepository.findOne({ where: { id } });
    
    if (!bot) {
      throw new NotFoundException('Bot not found');
    }

    if (bot.userId !== userId) {
      throw new ForbiddenException('Access denied');
    }

    // Update fields using type assertion (PartialType should work but TS is strict)
    const dto = updateBotDto as any;
    
    if (dto.name !== undefined) bot.name = dto.name;
    if (dto.description !== undefined) bot.description = dto.description;
    if (dto.telegramBotToken !== undefined) bot.telegramBotToken = dto.telegramBotToken;
    
    // Convert flowData to JSON string if provided
    if (dto.flowData) {
      bot.flowData = JSON.stringify(dto.flowData);
    }

    const savedBot = await this.botRepository.save(bot);
    
    // Return with parsed flowData for frontend
    return {
      ...savedBot,
      flowData: JSON.parse(savedBot.flowData),
    };
  }

  async remove(id: string, userId: string) {
    const bot = await this.findOne(id, userId);
    await this.botRepository.remove(bot);
    return { message: 'Bot deleted successfully' };
  }

  async activate(id: string, userId: string, isActive: boolean) {
    const bot = await this.botRepository.findOne({ where: { id } });
    
    if (!bot) {
      throw new NotFoundException('Bot not found');
    }

    if (bot.userId !== userId) {
      throw new ForbiddenException('Access denied');
    }

    bot.isActive = isActive;
    const savedBot = await this.botRepository.save(bot);
    
    // Return with parsed flowData for frontend
    return {
      ...savedBot,
      flowData: JSON.parse(savedBot.flowData),
    };
  }
}

