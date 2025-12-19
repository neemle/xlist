import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Put, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequiredStringPipe } from '../common/pipes/required-string.pipe';
import type { AuthenticatedUser } from '../common/types/authenticated-user';
import { ListEntity } from '../lists/list.entity';
import { CreateListItemDto } from './dto/create-list-item.dto';
import { ExtractToListDto } from './dto/extract-to-list.dto';
import { ExtractToTemplateDto } from './dto/extract-to-template.dto';
import { UpdateListItemDto } from './dto/update-list-item.dto';
import type { ListItemEntity } from './list-item.entity';
import { ItemsService } from './items.service';

@Controller()
@UseGuards(JwtAuthGuard)
export class ItemsController {
  constructor(private readonly itemsService: ItemsService) {}

  @Post('lists/:listId/items')
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Param('listId', new ParseUUIDPipe()) listId: string,
    @Body() body: CreateListItemDto,
  ): Promise<ListItemEntity> {
    return this.itemsService.create(user.id, listId, body.text, body.count);
  }

  @Get('lists/:listId/items')
  findByList(
    @CurrentUser() user: AuthenticatedUser,
    @Param('listId', new ParseUUIDPipe()) listId: string,
  ): Promise<ListItemEntity[]> {
    return this.itemsService.findByList(user.id, listId);
  }

  @Put('items/:id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateListItemDto,
  ): Promise<ListItemEntity> {
    const input: { text?: string; isChecked?: boolean; count?: number } = {};
    if (body.text !== undefined) {
      input.text = body.text;
    }
    if (body.count !== undefined) {
      input.count = body.count;
    }
    if (body.isChecked !== undefined) {
      input.isChecked = body.isChecked;
    }
    return this.itemsService.update(user.id, id, input);
  }

  @Delete('items/:id')
  async remove(@CurrentUser() user: AuthenticatedUser, @Param('id', new ParseUUIDPipe()) id: string): Promise<void> {
    await this.itemsService.remove(user.id, id);
  }

  @Get('items/search')
  search(
    @CurrentUser() user: AuthenticatedUser,
    @Query('q', new RequiredStringPipe('q')) q: string,
  ): Promise<ListItemEntity[]> {
    return this.itemsService.search(user.id, q);
  }

  @Post('items/extract-to-template')
  extractToTemplate(@CurrentUser() user: AuthenticatedUser, @Body() body: ExtractToTemplateDto): Promise<ListEntity> {
    return this.itemsService.extractToTemplate(user.id, body.itemIds, body.title);
  }

  @Post('items/extract-to-list')
  extractToList(@CurrentUser() user: AuthenticatedUser, @Body() body: ExtractToListDto): Promise<ListEntity> {
    return this.itemsService.extractToList(user.id, body.itemIds, body.title);
  }
}
