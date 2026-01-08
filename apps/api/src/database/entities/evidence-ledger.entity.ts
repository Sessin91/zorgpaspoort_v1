import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { Identity } from "./identity.entity";
import { CompetenceDefinition } from "./competence-definition.entity";

export enum EvidenceType {
  DOCUMENT_BLOB = "DOCUMENT_BLOB",
  PEER_VERIFICATION = "PEER_VERIFICATION",
  SYSTEM_SIGNAL = "SYSTEM_SIGNAL",
  GEO_CHECKIN = "GEO_CHECKIN",
  AI_VERDICT = "AI_VERDICT",
  REVOCATION = "REVOCATION",
}

export enum EvidenceStatus {
  PENDING_AI = "PENDING_AI",
  PENDING_PEER = "PENDING_PEER",
  APPROVED = "APPROVED",
  REJECTED = "REJECTED",
  REVOKED = "REVOKED",
}

/**
 * APPEND-ONLY LEDGER - The juridical truth
 *
 * This table has database-level constraints preventing UPDATE and DELETE.
 * All corrections must be made by appending REVOCATION records.
 */
@Entity("evidence_ledger")
export class EvidenceLedger {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ name: "identity_id" })
  identityId: string;

  @Column({ name: "definition_id" })
  definitionId: string;

  @Column({ name: "validator_id", nullable: true })
  validatorId: string;

  @Column({
    type: "enum",
    enum: EvidenceType,
  })
  type: EvidenceType;

  @Column({ type: "jsonb", default: {} })
  payload: Record<string, any>;

  @Column({ name: "context_json", type: "jsonb", default: {} })
  contextJson: Record<string, any>;

  @Column({ name: "checksum_hash", nullable: true })
  checksumHash: string;

  @Column({
    type: "enum",
    enum: EvidenceStatus,
    default: EvidenceStatus.PENDING_AI,
  })
  status: EvidenceStatus;

  @CreateDateColumn({ name: "recorded_at" })
  recordedAt: Date;

  @ManyToOne(() => Identity)
  @JoinColumn({ name: "identity_id" })
  identity: Identity;

  @ManyToOne(() => CompetenceDefinition)
  @JoinColumn({ name: "definition_id" })
  definition: CompetenceDefinition;

  @ManyToOne(() => Identity)
  @JoinColumn({ name: "validator_id" })
  validator: Identity;
}
