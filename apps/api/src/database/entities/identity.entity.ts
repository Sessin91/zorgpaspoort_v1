import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';

export enum IdentityType {
  PROFESSIONAL = 'PROFESSIONAL',
  VALIDATOR = 'VALIDATOR',
  ORG_ADMIN = 'ORG_ADMIN',
  SYSTEM_AGENT = 'SYSTEM_AGENT',
}

@Entity('identities')
export class Identity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'external_id', nullable: true })
  externalId: string;

  @Column({
    type: 'enum',
    enum: IdentityType,
    default: IdentityType.PROFESSIONAL,
  })
  type: IdentityType;

  @Column({ name: 'display_name' })
  displayName: string;

  @Column({ unique: true })
  email: string;

  @Column({ name: 'password_hash' })
  passwordHash: string;

  @Column({ name: 'context_json', type: 'jsonb', default: {} })
  contextJson: Record<string, any>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
