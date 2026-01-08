import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { Identity } from "./identity.entity";

@Entity("share_links")
export class ShareLink {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ name: "identity_id" })
  identityId: string;

  @Column({ name: "token_hash" })
  tokenHash: string;

  @Column({ name: "scope_json", type: "jsonb", default: {} })
  scopeJson: Record<string, any>;

  @Column({ name: "expires_at", type: "timestamp" })
  expiresAt: Date;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @Column({ name: "revoked_at", type: "timestamp", nullable: true })
  revokedAt: Date;

  @ManyToOne(() => Identity)
  @JoinColumn({ name: "identity_id" })
  identity: Identity;
}
