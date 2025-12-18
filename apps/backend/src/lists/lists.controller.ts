import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Put, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ParseOptionalBool01Pipe } from '../common/pipes/parse-optional-bool01.pipe';
import { RequiredStringPipe } from '../common/pipes/required-string.pipe';
import type { AuthenticatedUser } from '../common/types/authenticated-user';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateFromTemplateDto } from './dto/create-from-template.dto';
import { CreateListDto } from './dto/create-list.dto';
import { UpdateListDto } from './dto/update-list.dto';
import { ListsService } from './lists.service';
import type { ListEntity } from './list.entity';

@Controller('lists')
@UseGuards(JwtAuthGuard)
export class ListsController {
  constructor(private readonly listsService: ListsService) {}

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() body: CreateListDto): Promise<ListEntity> {
    return this.listsService.create(user.id, body.title);
  }

  @Get()
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query('isTemplate') isTemplate: string | undefined,
  ): Promise<ListEntity[]> {
    const parsedIsTemplate = new ParseOptionalBool01Pipe().transform(isTemplate);
    return this.listsService.findAll(user.id, parsedIsTemplate);
  }

  @Get('search')
  search(
    @CurrentUser() user: AuthenticatedUser,
    @Query('q', new RequiredStringPipe('q')) q: string,
    @Query('isTemplate') isTemplate: string | undefined,
  ): Promise<ListEntity[]> {
    const parsedIsTemplate = new ParseOptionalBool01Pipe().transform(isTemplate);
    return this.listsService.search(user.id, q, parsedIsTemplate);
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthenticatedUser, @Param('id', new ParseUUIDPipe()) id: string): Promise<ListEntity> {
    return this.listsService.findOne(user.id, id);
  }

  @Put(':id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateListDto,
  ): Promise<ListEntity> {
    return this.listsService.updateTitle(user.id, id, body.title);
  }

  @Delete(':id')
  async remove(@CurrentUser() user: AuthenticatedUser, @Param('id', new ParseUUIDPipe()) id: string): Promise<void> {
    await this.listsService.remove(user.id, id);
  }

  @Post(':id/copy-to-template')
  copyToTemplate(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<ListEntity> {
    return this.listsService.copyToTemplate(user.id, id);
  }

  @Post(':id/move-to-template')
  moveToTemplate(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<ListEntity> {
    return this.listsService.moveToTemplate(user.id, id);
  }

  @Post(':id/create-from-template')
  createFromTemplate(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: CreateFromTemplateDto,
  ): Promise<ListEntity> {
    return this.listsService.createFromTemplate(user.id, id, body.title);
  }
}
