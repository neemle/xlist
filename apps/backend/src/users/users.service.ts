import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserEntity } from './user.entity';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(UserEntity) private readonly usersRepository: Repository<UserEntity>) {}

  findByEmail(email: string): Promise<UserEntity | null> {
    return this.usersRepository.findOne({ where: { email } });
  }

  findById(id: string): Promise<UserEntity | null> {
    return this.usersRepository.findOne({ where: { id } });
  }

  async createUser(input: { email: string; passwordHash: string; passwordSalt: string }): Promise<UserEntity> {
    const user = this.usersRepository.create({
      email: input.email,
      passwordHash: input.passwordHash,
      passwordSalt: input.passwordSalt,
    });
    return this.usersRepository.save(user);
  }
}

