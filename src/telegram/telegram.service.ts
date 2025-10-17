import { Injectable, Logger } from '@nestjs/common';
import { Telegraf, Context } from 'telegraf';
import { BotsService } from '../bots/bots.service';

interface BotInstance {
  bot: Telegraf;
  botData: any;
}

@Injectable()
export class TelegramService {
  private readonly logger = new Logger(TelegramService.name);
  private activeBots: Map<string, BotInstance> = new Map();

  constructor(private botsService: BotsService) {}

  async startBot(botId: string, userId: string) {
    // Check if bot is already running
    if (this.activeBots.has(botId)) {
      this.logger.warn(`Bot ${botId} is already running`);
      return { success: false, message: 'Bot is already running' };
    }

    try {
      // Get bot data from database
      const botData = await this.botsService.findOne(botId, userId);
      
      if (!botData.telegramBotToken) {
        return { success: false, message: 'Telegram bot token not configured' };
      }

      // Create Telegraf instance
      const bot = new Telegraf(botData.telegramBotToken);

      // flowData is already parsed by findOne
      const flowData = botData.flowData;
      
      // Setup bot handlers based on flow
      this.setupBotHandlers(bot, flowData);

      // Launch bot
      await bot.launch();
      this.activeBots.set(botId, { bot, botData });
      
      this.logger.log(`Bot ${botId} started successfully`);
      return { success: true, message: 'Bot started successfully' };
    } catch (error) {
      this.logger.error(`Failed to start bot ${botId}:`, error);
      return { success: false, message: error.message };
    }
  }

  async stopBot(botId: string) {
    const botInstance = this.activeBots.get(botId);
    if (!botInstance) {
      return { success: false, message: 'Bot is not running' };
    }

    try {
      await botInstance.bot.stop();
      this.activeBots.delete(botId);
      this.logger.log(`Bot ${botId} stopped successfully`);
      return { success: true, message: 'Bot stopped successfully' };
    } catch (error) {
      this.logger.error(`Failed to stop bot ${botId}:`, error);
      return { success: false, message: error.message };
    }
  }

  private setupBotHandlers(bot: Telegraf, flowData: any) {
    // Find entry node
    const entryNode = flowData.nodes.find((node: any) => node.type === 'entry');
    
    if (!entryNode) {
      this.logger.warn('No entry node found in flow');
      return;
    }

    // Handle /start command
    bot.start(async (ctx: Context) => {
      const message = entryNode.data.message || 'Привет!';
      await ctx.reply(message);
    });

    // Handle text messages based on intents
    bot.on('text', async (ctx: Context) => {
      const userText = (ctx.message as any).text.toLowerCase();
      
      // Check intents in all nodes
      for (const node of flowData.nodes) {
        if (node.data.intents) {
          for (const intent of node.data.intents) {
            if (userText.includes(intent.keyword.toLowerCase())) {
              // Find target node for this intent
              const edge = flowData.edges.find((e: any) => 
                e.source === node.id && e.sourceHandle === `intent-${node.data.intents.indexOf(intent)}`
              );
              
              if (edge) {
                const targetNode = flowData.nodes.find((n: any) => n.id === edge.target);
                if (targetNode && targetNode.data.message) {
                  await ctx.reply(targetNode.data.message);
                  return;
                }
              }
            }
          }
        }
      }
      
      // Default response
      await ctx.reply('Извините, я не понял. Попробуйте еще раз.');
    });

    // Error handling
    bot.catch((err: any) => {
      this.logger.error('Bot error:', err);
    });
  }

  async testBot(botId: string, userId: string, message: string, currentNodeId?: string) {
    try {
      const botData = await this.botsService.findOne(botId, userId);
      // flowData is already parsed by findOne
      const flowData = botData.flowData;
      
      // Simulate bot response with state
      const result = this.simulateBotResponse(flowData, message, currentNodeId);
      return { success: true, ...result };
    } catch (error) {
      return { success: false, message: error.message };
    }
  }

  private simulateBotResponse(flowData: any, userMessage: string, currentNodeId?: string): any {
    const entryNode = flowData.nodes.find((node: any) => node.type === 'entry');
    
    if (!entryNode) {
      return { message: 'Bot configuration error: No entry node found', ended: true };
    }

    // Check if it's a start command - always return to entry
    if (userMessage.toLowerCase().includes('/start') || userMessage.toLowerCase().includes('start') || !currentNodeId) {
      return {
        message: entryNode.data.message || 'Привет!',
        ended: false,
        nextNodeId: entryNode.id
      };
    }

    // Find current node
    const currentNode = flowData.nodes.find((n: any) => n.id === currentNodeId) || entryNode;

    // Skip if node is disabled
    if (currentNode.data.isActive === false) {
      return {
        message: 'Этот блок отключен',
        ended: true
      };
    }

    // Check intents in current node
    if (currentNode.data.intents && currentNode.data.intents.length > 0) {
      for (let i = 0; i < currentNode.data.intents.length; i++) {
        const intent = currentNode.data.intents[i];
        // Check all keywords in the intent
        const keywords = intent.keywords || [intent.keyword]; // Support old and new format
        const matchesIntent = keywords.some((keyword: string) => 
          keyword && userMessage.toLowerCase().includes(keyword.toLowerCase())
        );
        
        if (matchesIntent) {
          // Find edge from this specific intent handle
          const edge = flowData.edges.find((e: any) => 
            e.source === currentNode.id && e.sourceHandle === `intent-${i}`
          );
          
          if (edge) {
            return this.processTargetNode(flowData, edge.target);
          }
        }
      }
    } else {
      // No intents - check for default connection
      const defaultEdge = flowData.edges.find((e: any) => 
        e.source === currentNode.id && (e.sourceHandle === 'default' || !e.sourceHandle)
      );
      
      if (defaultEdge) {
        return this.processTargetNode(flowData, defaultEdge.target);
      }
    }

    return {
      message: 'Извините, я не понял. Попробуйте еще раз.',
      ended: false,
      nextNodeId: currentNodeId
    };
  }

  private processTargetNode(flowData: any, targetNodeId: string): any {
    const targetNode = flowData.nodes.find((n: any) => n.id === targetNodeId);
    
    if (!targetNode) {
      return {
        message: 'Ошибка конфигурации: узел не найден',
        ended: true
      };
    }

    // Skip if node is disabled
    if (targetNode.data.isActive === false) {
      return {
        message: 'Этот блок отключен',
        ended: true
      };
    }

    // Handle different node types
    if (targetNode.type === 'action') {
      const actionMessage = this.getActionMessage(targetNode.data.actionType);
      return {
        message: actionMessage,
        ended: true,
        action: targetNode.data.actionType
      };
    } else if (targetNode.data.message) {
      let messageText = targetNode.data.message;
      let finalNodeId = targetNode.id;
      let isEnded = false;
      let action = undefined;
      
      // Check if this node has no intents (should auto-continue)
      if (!targetNode.data.intents || targetNode.data.intents.length === 0) {
        // Find default edge for auto-continuation
        const defaultEdge = flowData.edges.find((e: any) => 
          e.source === targetNode.id && (e.sourceHandle === 'default' || !e.sourceHandle)
        );
        
        if (defaultEdge) {
          // Follow the chain of nodes without intents
          const chainResult = this.followNodeChain(flowData, defaultEdge.target, [messageText]);
          return chainResult;
        }
      }
      
      return {
        message: messageText,
        ended: isEnded,
        nextNodeId: finalNodeId,
        action
      };
    }

    return {
      message: 'Ошибка конфигурации узла',
      ended: true
    };
  }

  private followNodeChain(flowData: any, nodeId: string, messages: string[]): any {
    const node = flowData.nodes.find((n: any) => n.id === nodeId);
    
    if (!node) {
      return {
        message: messages.join('\n\n'),
        ended: true
      };
    }

    // Skip disabled nodes
    if (node.data.isActive === false) {
      return {
        message: messages.join('\n\n') + '\n\n(Блок отключен)',
        ended: true
      };
    }

    // If action node - end the chain
    if (node.type === 'action') {
      const actionMessage = this.getActionMessage(node.data.actionType);
      messages.push(actionMessage);
      return {
        message: messages.join('\n\n'),
        ended: true,
        action: node.data.actionType
      };
    }

    // Add message to chain
    if (node.data.message) {
      messages.push(node.data.message);
    }

    // If node has intents - stop chain here (user needs to respond)
    if (node.data.intents && node.data.intents.length > 0) {
      return {
        message: messages.join('\n\n'),
        ended: false,
        nextNodeId: node.id
      };
    }

    // If no intents - check for default edge to continue chain
    const defaultEdge = flowData.edges.find((e: any) => 
      e.source === node.id && (e.sourceHandle === 'default' || !e.sourceHandle)
    );

    if (defaultEdge) {
      // Continue following the chain
      return this.followNodeChain(flowData, defaultEdge.target, messages);
    }

    // No more edges - end here
    return {
      message: messages.join('\n\n'),
      ended: false,
      nextNodeId: node.id
    };
  }

  private getActionMessage(actionType: string): string {
    const actionMessages: Record<string, string> = {
      hangup: '📞 Завершение звонка...',
      transfer: '👤 Перевод на оператора...',
      voicemail: '📧 Переход к голосовой почте...',
      callback: '📞 Запланирован обратный звонок...',
      sms: '📱 SMS отправлено...'
    };
    return actionMessages[actionType] || `Действие: ${actionType}`;
  }
}

