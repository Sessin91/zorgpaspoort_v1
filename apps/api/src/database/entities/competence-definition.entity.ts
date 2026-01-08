import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from "typeorm";

export enum RiskLevel {
  LOW = "LOW",
  MEDIUM = "MEDIUM",
  HIGH = "HIGH",
}

@Entity("competence_definitions")
export class CompetenceDefinition {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ unique: true })
  code: string;

  @Column()
  name: string;

  @Column({ type: "text", nullable: true })
  description: string;

  @Column()
  sector: string;

  @Column({ name: "expiry_days", default: 365 })
  expiryDays: number;

  @Column({
    name: "risk_level",
    type: "enum",
    enum: RiskLevel,
    default: RiskLevel.LOW,
  })
  riskLevel: RiskLevel;

  @Column({ name: "ai_automation_allowed", default: false })
  aiAutomationAllowed: boolean;

  @Column({
    name: "alert_thresholds_json",
    type: "jsonb",
    default: [60, 30, 7],
  })
  alertThresholdsJson: number[];

  @Column({ name: "validation_logic", type: "jsonb", default: {} })
  validationLogic: Record<string, any>;

  @Column({ name: "is_active", default: true })
  isActive: boolean;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;
}
