import { DataSource } from 'typeorm';
import { validateEnv } from '../config/env';
import { ListItemEntity } from '../items/list-item.entity';
import { ListEntity } from '../lists/list.entity';
import { UserEntity } from '../users/user.entity';
import { buildTypeOrmOptions } from './typeorm-options';

const env = validateEnv({ ...process.env });

export const appDataSource = new DataSource(
  buildTypeOrmOptions({
    database: env.DB_PATH,
    entities: [UserEntity, ListEntity, ListItemEntity],
  }),
);

export default appDataSource;

