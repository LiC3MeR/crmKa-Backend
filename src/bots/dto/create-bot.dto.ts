import { IsString, IsOptional, IsObject } from 'class-validator';

export class CreateBotDto {
  @IsString()
  name: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsObject()
  @IsOptional()
  flowData?: {
    nodes: any[];
    edges: any[];
  };

  @IsString()
  @IsOptional()
  telegramBotToken?: string;
}

