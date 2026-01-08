import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { Organization } from "./organization.entity";

@Entity("function_profiles")
export class FunctionProfile {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ name: "organization_id" })
  organizationId: string;

  @Column()
  name: string;

  @Column({
    name: "required_competences",
    type: "uuid",
    array: true,
    default: [],
  })
  requiredCompetences: string[];

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  organization: Organization;
}
