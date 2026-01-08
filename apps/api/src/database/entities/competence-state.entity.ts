import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Unique,
  UpdateDateColumn,
} from "typeorm";
import { Identity } from "./identity.entity";
import { CompetenceDefinition } from "./competence-definition.entity";
import { EvidenceLedger } from "./evidence-ledger.entity";

export enum CompetenceStatus {
  VALID = "VALID",
  EXPIRED = "EXPIRED",
  PENDING = "PENDING",
  REVOKED = "REVOKED",
}

/**
 * Performance cache - Materialized current status
 *
 * This table is updated by triggers on evidence_ledger inserts.
 */
@Entity("competence_states")
@Unique(["identityId", "definitionId"])
export class CompetenceState {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ name: "identity_id" })
  identityId: string;

  @Column({ name: "definition_id" })
  definitionId: string;

  @Column({
    type: "enum",
    enum: CompetenceStatus,
    default: CompetenceStatus.PENDING,
  })
  status: CompetenceStatus;

  @Column({ name: "valid_until", type: "date", nullable: true })
  validUntil: Date;

  @Column({ name: "last_evidence_id", nullable: true })
  lastEvidenceId: string;

  @UpdateDateColumn({ name: "last_updated" })
  lastUpdated: Date;

  @ManyToOne(() => Identity)
  @JoinColumn({ name: "identity_id" })
  identity: Identity;

  @ManyToOne(() => CompetenceDefinition)
  @JoinColumn({ name: "definition_id" })
  definition: CompetenceDefinition;

  @ManyToOne(() => EvidenceLedger)
  @JoinColumn({ name: "last_evidence_id" })
  lastEvidence: EvidenceLedger;
}
