import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToMany,
} from 'typeorm';
import { Team } from './team.entity';
import { OrgMembership } from './org-membership.entity';

@Entity('organizations')
export class Organization {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ name: 'sector_code' })
  sectorCode: string;

  @Column({ type: 'jsonb', default: {} })
  config: Record<string, any>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @OneToMany(() => Team, (team) => team.organization)
  teams: Team[];

  @OneToMany(() => OrgMembership, (membership) => membership.organization)
  memberships: OrgMembership[];
}
