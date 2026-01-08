import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { CompetenceDefinition } from "../../database/entities/competence-definition.entity";

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(CompetenceDefinition)
    private readonly definitionRepository: Repository<CompetenceDefinition>,
  ) {}

  async createDefinition(createDto: any) {
    const definition = this.definitionRepository.create({
      code: createDto.code,
      name: createDto.name,
      description: createDto.description,
      sector: createDto.sector || "ZORG",
      expiryDays: createDto.expiryDays || 365,
      riskLevel: createDto.riskLevel || "MEDIUM",
      aiAutomationAllowed: createDto.aiAutomationAllowed ?? false,
      alertThresholdsJson: createDto.alertThresholdsJson || [60, 30, 7],
      validationLogic: createDto.validationLogic || {},
      isActive: true,
    });

    await this.definitionRepository.save(definition);

    return {
      message: "Competence definition created",
      definition,
    };
  }

  async updateDefinition(id: string, updateDto: any) {
    const definition = await this.definitionRepository.findOne({
      where: { id },
    });

    if (!definition) {
      throw new NotFoundException("Definition not found");
    }

    if (updateDto.name) definition.name = updateDto.name;
    if (updateDto.description) definition.description = updateDto.description;
    if (updateDto.expiryDays) definition.expiryDays = updateDto.expiryDays;
    if (updateDto.riskLevel) definition.riskLevel = updateDto.riskLevel;
    if (updateDto.aiAutomationAllowed !== undefined) {
      definition.aiAutomationAllowed = updateDto.aiAutomationAllowed;
    }
    if (updateDto.alertThresholdsJson) {
      definition.alertThresholdsJson = updateDto.alertThresholdsJson;
    }
    if (updateDto.validationLogic) {
      definition.validationLogic = updateDto.validationLogic;
    }
    if (updateDto.isActive !== undefined) {
      definition.isActive = updateDto.isActive;
    }

    await this.definitionRepository.save(definition);

    return {
      message: "Definition updated",
      definition,
    };
  }

  async getFraudAlerts() {
    // In production, this would query the evidence_ledger for:
    // - Duplicate hash attempts from different users
    // - Suspicious patterns
    // - Rejected validations
    return {
      alerts: [],
      message: "No fraud alerts at this time",
    };
  }
}
