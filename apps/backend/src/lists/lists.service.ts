import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Like, Repository } from 'typeorm';
import { ListItemEntity } from '../items/list-item.entity';
import { ListEntity } from './list.entity';

@Injectable()
export class ListsService {
  constructor(
    @InjectRepository(ListEntity) private readonly listsRepository: Repository<ListEntity>,
    @InjectRepository(ListItemEntity) private readonly listItemsRepository: Repository<ListItemEntity>,
    private readonly dataSource: DataSource,
  ) {}

  async create(userId: string, title: string): Promise<ListEntity> {
    const list = this.listsRepository.create({
      userId,
      title: title.trim(),
      isTemplate: false,
    });
    return this.listsRepository.save(list);
  }

  findAll(userId: string, isTemplate: boolean | undefined): Promise<ListEntity[]> {
    if (typeof isTemplate === 'boolean') {
      return this.listsRepository.find({
        where: { userId, isTemplate },
        order: { updatedAt: 'DESC' },
      });
    }
    return this.listsRepository.find({
      where: { userId },
      order: { updatedAt: 'DESC' },
    });
  }

  async findOne(userId: string, id: string): Promise<ListEntity> {
    const list = await this.listsRepository.findOne({ where: { id, userId } });
    if (!list) {
      throw new NotFoundException('List not found');
    }
    return list;
  }

  async updateTitle(userId: string, id: string, title: string): Promise<ListEntity> {
    const list = await this.findOne(userId, id);
    list.title = title.trim();
    return this.listsRepository.save(list);
  }

  async remove(userId: string, id: string): Promise<void> {
    const list = await this.findOne(userId, id);
    await this.listsRepository.remove(list);
  }

  async search(userId: string, q: string, isTemplate: boolean | undefined): Promise<ListEntity[]> {
    const query = q.trim();
    if (!query) {
      throw new BadRequestException('q is required');
    }
    if (typeof isTemplate === 'boolean') {
      return this.listsRepository.find({
        where: { userId, isTemplate, title: Like(`%${query}%`) },
        order: { updatedAt: 'DESC' },
      });
    }
    return this.listsRepository.find({
      where: { userId, title: Like(`%${query}%`) },
      order: { updatedAt: 'DESC' },
    });
  }

  async copyToTemplate(userId: string, listId: string): Promise<ListEntity> {
    return this.dataSource.transaction(async (manager) => {
      const listsRepo = manager.getRepository(ListEntity);
      const itemsRepo = manager.getRepository(ListItemEntity);

      const source = await listsRepo.findOne({ where: { id: listId, userId } });
      if (!source) {
        throw new NotFoundException('List not found');
      }

      const sourceItems = await itemsRepo.find({ where: { listId: source.id } });
      const template = listsRepo.create({
        userId,
        title: source.title,
        isTemplate: true,
      });
      const savedTemplate = await listsRepo.save(template);

      const clonedItems = sourceItems.map((item) =>
        itemsRepo.create({
          listId: savedTemplate.id,
          text: item.text,
          count: item.count,
          isChecked: false,
        }),
      );

      if (clonedItems.length > 0) {
        await itemsRepo.save(clonedItems);
      }

      return savedTemplate;
    });
  }

  async moveToTemplate(userId: string, listId: string): Promise<ListEntity> {
    return this.dataSource.transaction(async (manager) => {
      const listsRepo = manager.getRepository(ListEntity);
      const itemsRepo = manager.getRepository(ListItemEntity);

      const list = await listsRepo.findOne({ where: { id: listId, userId } });
      if (!list) {
        throw new NotFoundException('List not found');
      }

      list.isTemplate = true;
      const saved = await listsRepo.save(list);

      await itemsRepo.update({ listId: saved.id }, { isChecked: false });

      return saved;
    });
  }

  async createFromTemplate(userId: string, templateId: string, title: string): Promise<ListEntity> {
    return this.dataSource.transaction(async (manager) => {
      const listsRepo = manager.getRepository(ListEntity);
      const itemsRepo = manager.getRepository(ListItemEntity);

      const template = await listsRepo.findOne({ where: { id: templateId, userId } });
      if (!template) {
        throw new NotFoundException('List not found');
      }
      if (!template.isTemplate) {
        throw new BadRequestException('List is not a template');
      }

      const templateItems = await itemsRepo.find({ where: { listId: template.id } });

      const list = listsRepo.create({
        userId,
        title: title.trim(),
        isTemplate: false,
      });
      const savedList = await listsRepo.save(list);

      const clonedItems = templateItems.map((item) =>
        itemsRepo.create({
          listId: savedList.id,
          text: item.text,
          count: item.count,
          isChecked: false,
        }),
      );

      if (clonedItems.length > 0) {
        await itemsRepo.save(clonedItems);
      }

      return savedList;
    });
  }
}
