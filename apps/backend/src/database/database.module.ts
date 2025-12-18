import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule, type TypeOrmModuleOptions } from '@nestjs/typeorm';
import { mkdir } from 'fs/promises';
import { dirname } from 'path';
import type { Env } from '../config/env';
import { ListItemEntity } from '../items/list-item.entity';
import { ListEntity } from '../lists/list.entity';
import { UserEntity } from '../users/user.entity';
import { buildTypeOrmOptions } from './typeorm-options';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: async (configService: ConfigService<Env, true>): Promise<TypeOrmModuleOptions> => {
        const dbPath = configService.get('DB_PATH');

        if (dbPath !== ':memory:') {
          await mkdir(dirname(dbPath), { recursive: true });
        }

        return buildTypeOrmOptions({
          database: dbPath,
          entities: [UserEntity, ListEntity, ListItemEntity],
        });
      },
    }),
  ],
})
export class DatabaseModule {}

