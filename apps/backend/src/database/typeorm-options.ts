import { Init1700000000000 } from './migrations/1700000000000-Init';
import { AddCountToListItems1700000000001 } from './migrations/1700000000001-AddCountToListItems';

export interface BuildTypeOrmOptionsInput {
  database: string;
  entities: Array<new () => object>;
}

export interface SqliteTypeOrmOptions {
  type: 'sqlite';
  database: string;
  entities: Array<new () => object>;
  migrations: Array<new () => object>;
  migrationsRun: boolean;
  synchronize: boolean;
  logging: boolean;
}

export function buildTypeOrmOptions(input: BuildTypeOrmOptionsInput): SqliteTypeOrmOptions {
  return {
    type: 'sqlite',
    database: input.database,
    entities: input.entities,
    migrations: [Init1700000000000, AddCountToListItems1700000000001],
    migrationsRun: true,
    synchronize: false,
    logging: false,
  };
}
