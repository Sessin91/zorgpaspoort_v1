import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { Organization } from "./organization.entity";
import { Team } from "./team.entity";
import { Identity } from "./identity.entity";

export enum OrgRole {
  EMPLOYEE = "EMPLOYEE",
  ADMIN = "ADMIN",
  VIEWER = "VIEWER",
}

export enum ValidatorLevel {
  NONE = "NONE",
  MENTOR = "MENTOR",
  SENIOR = "SENIOR",
}

@Entity("org_memberships")
export class OrgMembership {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ name: "identity_id" })
  identityId: string;

  @Column({ name: "organization_id" })
  organizationId: string;

  @Column({ name: "team_id", nullable: true })
  teamId: string;

  @Column({
    type: "enum",
    enum: OrgRole,
    default: OrgRole.EMPLOYEE,
  })
  role: OrgRole;

  @Column({
    name: "validator_level",
    type: "enum",
    enum: ValidatorLevel,
    default: ValidatorLevel.NONE,
  })
  validatorLevel: ValidatorLevel;

  @Column({ name: "start_date", type: "date" })
  startDate: Date;

  @Column({ name: "end_date", type: "date", nullable: true })
  endDate: Date;

  @ManyToOne(() => Identity)
  @JoinColumn({ name: "identity_id" })
  identity: Identity;

  @ManyToOne(() => Organization, (org) => org.memberships, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "organization_id" })
  organization: Organization;

  @ManyToOne(() => Team, (team) => team.memberships, { onDelete: "SET NULL" })
  @JoinColumn({ name: "team_id" })
  team: Team;
}
