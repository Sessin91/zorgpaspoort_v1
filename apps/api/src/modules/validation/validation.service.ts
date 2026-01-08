import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  UnauthorizedException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import {
  EvidenceLedger,
  EvidenceType,
  EvidenceStatus,
} from "../../database/entities/evidence-ledger.entity";
import {
  CompetenceState,
  CompetenceStatus,
} from "../../database/entities/competence-state.entity";
import { AuthService } from "../auth/auth.service";

@Injectable()
export class ValidationService {
  constructor(
    @InjectRepository(EvidenceLedger)
    private readonly evidenceRepository: Repository<EvidenceLedger>,
    @InjectRepository(CompetenceState)
    private readonly stateRepository: Repository<CompetenceState>,
    private readonly authService: AuthService,
  ) {}

  async getPendingQueue(validatorId: string) {
    // Get competences the validator is qualified to validate
    const validatorStates = await this.stateRepository.find({
      where: { identityId: validatorId, status: CompetenceStatus.VALID },
    });

    const validatorDefinitionIds = validatorStates.map((s) => s.definitionId);

    if (validatorDefinitionIds.length === 0) {
      return [];
    }

    // Get pending evidence for those competences
    return this.evidenceRepository
      .createQueryBuilder("evidence")
      .where("evidence.status = :status", {
        status: EvidenceStatus.PENDING_PEER,
      })
      .andWhere("evidence.definitionId IN (:...definitionIds)", {
        definitionIds: validatorDefinitionIds,
      })
      .andWhere("evidence.identityId != :validatorId", { validatorId })
      .leftJoinAndSelect("evidence.definition", "definition")
      .leftJoinAndSelect("evidence.identity", "identity")
      .orderBy("evidence.recordedAt", "ASC")
      .getMany();
  }

  async getValidationDetails(evidenceId: string, validatorId: string) {
    const evidence = await this.evidenceRepository.findOne({
      where: { id: evidenceId },
      relations: ["definition", "identity"],
    });

    if (!evidence) {
      throw new NotFoundException("Evidence not found");
    }

    // Check eligibility
    await this.checkEligibility(validatorId, evidence.definitionId);

    return {
      evidence,
      canValidate: true,
    };
  }

  async submitVerdict(
    evidenceId: string,
    validatorId: string,
    status: "APPROVED" | "REJECTED",
    reAuthToken: string,
    comment?: string,
  ) {
    // Verify re-auth token (30s validity)
    const isValidReAuth =
      await this.authService.validateReAuthToken(reAuthToken);
    if (!isValidReAuth) {
      throw new UnauthorizedException(
        "Re-authentication token invalid or expired",
      );
    }

    const evidence = await this.evidenceRepository.findOne({
      where: { id: evidenceId, status: EvidenceStatus.PENDING_PEER },
    });

    if (!evidence) {
      throw new NotFoundException(
        "Evidence not found or not pending validation",
      );
    }

    // Check eligibility
    await this.checkEligibility(validatorId, evidence.definitionId);

    // Cannot validate own evidence
    if (evidence.identityId === validatorId) {
      throw new ForbiddenException("Cannot validate your own evidence");
    }

    // Create peer verification record
    const peerVerification = this.evidenceRepository.create({
      identityId: evidence.identityId,
      definitionId: evidence.definitionId,
      validatorId,
      type: EvidenceType.PEER_VERIFICATION,
      payload: {
        originalEvidenceId: evidenceId,
        verdict: status,
        comment,
        validatedAt: new Date().toISOString(),
      },
      contextJson: evidence.contextJson,
      status:
        status === "APPROVED"
          ? EvidenceStatus.APPROVED
          : EvidenceStatus.REJECTED,
    });

    await this.evidenceRepository.save(peerVerification);

    // Update original evidence status
    await this.evidenceRepository.update(evidenceId, {
      status:
        status === "APPROVED"
          ? EvidenceStatus.APPROVED
          : EvidenceStatus.REJECTED,
      validatorId,
    });

    // Update competence state if approved
    if (status === "APPROVED") {
      await this.updateCompetenceState(
        evidence.identityId,
        evidence.definitionId,
      );
    }

    return {
      message: `Evidence ${status.toLowerCase()}`,
      verificationId: peerVerification.id,
    };
  }

  private async checkEligibility(validatorId: string, definitionId: string) {
    const validatorState = await this.stateRepository.findOne({
      where: {
        identityId: validatorId,
        definitionId,
        status: CompetenceStatus.VALID,
      },
    });

    if (!validatorState) {
      throw new ForbiddenException(
        "You are not eligible to validate this competence. You must hold a valid certification for this competence.",
      );
    }
  }

  private async updateCompetenceState(
    identityId: string,
    definitionId: string,
  ) {
    // Get the latest approved evidence
    const latestEvidence = await this.evidenceRepository.findOne({
      where: {
        identityId,
        definitionId,
        status: EvidenceStatus.APPROVED,
      },
      relations: ["definition"],
      order: { recordedAt: "DESC" },
    });

    if (!latestEvidence) return;

    const validUntil = new Date(latestEvidence.recordedAt);
    validUntil.setDate(
      validUntil.getDate() + (latestEvidence.definition?.expiryDays || 365),
    );

    await this.stateRepository.upsert(
      {
        identityId,
        definitionId,
        status: CompetenceStatus.VALID,
        validUntil,
        lastEvidenceId: latestEvidence.id,
      },
      ["identityId", "definitionId"],
    );
  }
}
