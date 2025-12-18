import { Init1700000000000 } from './migrations/1700000000000-Init';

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
    migrations: [Init1700000000000],
    migrationsRun: true,
    synchronize: false,
    logging: false,
  };
}

