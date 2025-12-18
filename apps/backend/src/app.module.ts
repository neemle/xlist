import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { CommonModule } from './common/common.module';
import { validateEnv } from './config/env';
import { DatabaseModule } from './database/database.module';
import { ItemsModule } from './items/items.module';
import { ListsModule } from './lists/lists.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
    }),
    CommonModule,
    DatabaseModule,
    UsersModule,
    AuthModule,
    ListsModule,
    ItemsModule,
  ],
})
export class AppModule {}

