import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { Identity } from "./identity.entity";

export enum NotificationType {
  EXPIRY_WARNING = "EXPIRY_WARNING",
  VALIDATION_REQUEST = "VALIDATION_REQUEST",
  VALIDATION_APPROVED = "VALIDATION_APPROVED",
  VALIDATION_REJECTED = "VALIDATION_REJECTED",
  EVIDENCE_SUBMITTED = "EVIDENCE_SUBMITTED",
  SYSTEM_ALERT = "SYSTEM_ALERT",
}

@Entity("notifications")
export class Notification {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ name: "identity_id" })
  identityId: string;

  @Column({
    type: "enum",
    enum: NotificationType,
  })
  type: NotificationType;

  @Column()
  title: string;

  @Column({ type: "text" })
  message: string;

  @Column({ type: "jsonb", default: {} })
  data: Record<string, any>;

  @Column({ name: "is_read", default: false })
  isRead: boolean;

  @Column({ name: "push_sent", default: false })
  pushSent: boolean;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @ManyToOne(() => Identity)
  @JoinColumn({ name: "identity_id" })
  identity: Identity;
}
