import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { ListEntity } from '../lists/list.entity';
import { ListItemEntity } from './list-item.entity';

@Injectable()
export class ItemsService {
  constructor(
    @InjectRepository(ListEntity) private readonly listsRepository: Repository<ListEntity>,
    @InjectRepository(ListItemEntity) private readonly itemsRepository: Repository<ListItemEntity>,
    private readonly dataSource: DataSource,
  ) {}

  async create(userId: string, listId: string, text: string, count: number | undefined): Promise<ListItemEntity> {
    const list = await this.listsRepository.findOne({ where: { id: listId, userId } });
    if (!list) {
      throw new NotFoundException('List not found');
    }
    const item = this.itemsRepository.create({
      listId: list.id,
      text: text.trim(),
      count: typeof count === 'number' ? count : 1,
      isChecked: false,
    });
    return this.itemsRepository.save(item);
  }

  async findByList(userId: string, listId: string): Promise<ListItemEntity[]> {
    const list = await this.listsRepository.findOne({ where: { id: listId, userId } });
    if (!list) {
      throw new NotFoundException('List not found');
    }
    return this.itemsRepository.find({ where: { listId: list.id }, order: { updatedAt: 'DESC' } });
  }

  async update(
    userId: string,
    itemId: string,
    input: { text?: string; isChecked?: boolean; count?: number },
  ): Promise<ListItemEntity> {
    const item = await this.itemsRepository
      .createQueryBuilder('item')
      .innerJoin('item.list', 'list')
      .where('item.id = :itemId', { itemId })
      .andWhere('list.user_id = :userId', { userId })
      .getOne();

    if (!item) {
      throw new NotFoundException('Item not found');
    }

    if (typeof input.text === 'string') {
      item.text = input.text.trim();
    }
    if (typeof input.count === 'number') {
      item.count = input.count;
    }
    if (typeof input.isChecked === 'boolean') {
      item.isChecked = input.isChecked;
    }

    return this.itemsRepository.save(item);
  }

  async remove(userId: string, itemId: string): Promise<void> {
    const item = await this.itemsRepository
      .createQueryBuilder('item')
      .innerJoin('item.list', 'list')
      .where('item.id = :itemId', { itemId })
      .andWhere('list.user_id = :userId', { userId })
      .getOne();

    if (!item) {
      throw new NotFoundException('Item not found');
    }
    await this.itemsRepository.remove(item);
  }

  async search(userId: string, q: string): Promise<ListItemEntity[]> {
    const query = q.trim();
    if (!query) {
      throw new BadRequestException('q is required');
    }
    return this.itemsRepository
      .createQueryBuilder('item')
      .innerJoin('item.list', 'list')
      .where('list.user_id = :userId', { userId })
      .andWhere('item.text LIKE :q', { q: `%${query}%` })
      .orderBy('item.updated_at', 'DESC')
      .getMany();
  }

  async extractToTemplate(userId: string, itemIds: string[], titleInput: string | undefined): Promise<ListEntity> {
    const uniqueIds = this.uniqueIds(itemIds);

    const title = titleInput?.trim() ?? '';
    const resolvedTitle = title ? title : 'Extracted template';

    return this.dataSource.transaction(async (manager) => {
      const listsRepo = manager.getRepository(ListEntity);
      const itemsRepo = manager.getRepository(ListItemEntity);

      const items = await itemsRepo
        .createQueryBuilder('item')
        .innerJoin('item.list', 'list')
        .where('item.id IN (:...ids)', { ids: uniqueIds })
        .andWhere('list.user_id = :userId', { userId })
        .getMany();

      if (items.length !== uniqueIds.length) {
        throw new NotFoundException('One or more items not found');
      }

      const template = listsRepo.create({
        userId,
        title: resolvedTitle,
        isTemplate: true,
      });
      const savedTemplate = await listsRepo.save(template);

      const clonedItems = items.map((item) =>
        itemsRepo.create({ listId: savedTemplate.id, text: item.text, count: item.count, isChecked: false }),
      );
      await itemsRepo.save(clonedItems);

      return savedTemplate;
    });
  }

  async extractToList(userId: string, itemIds: string[], titleInput: string): Promise<ListEntity> {
    const uniqueIds = this.uniqueIds(itemIds);
    const title = titleInput.trim();

    return this.dataSource.transaction(async (manager) => {
      const listsRepo = manager.getRepository(ListEntity);
      const itemsRepo = manager.getRepository(ListItemEntity);

      const items = await itemsRepo
        .createQueryBuilder('item')
        .innerJoin('item.list', 'list')
        .where('item.id IN (:...ids)', { ids: uniqueIds })
        .andWhere('list.user_id = :userId', { userId })
        .getMany();

      if (items.length !== uniqueIds.length) {
        throw new NotFoundException('One or more items not found');
      }

      const list = listsRepo.create({
        userId,
        title,
        isTemplate: false,
      });
      const savedList = await listsRepo.save(list);

      await itemsRepo
        .createQueryBuilder()
        .update(ListItemEntity)
        .set({ listId: savedList.id })
        .where('id IN (:...ids)', { ids: uniqueIds })
        .execute();

      return savedList;
    });
  }

  private uniqueIds(itemIds: string[]): string[] {
    const trimmed = itemIds.map((id) => id.trim()).filter((id) => id.length > 0);
    const set = new Set(trimmed);
    const unique = [...set];
    if (unique.length === 0) {
      throw new BadRequestException('itemIds must not be empty');
    }
    return unique;
  }
}
