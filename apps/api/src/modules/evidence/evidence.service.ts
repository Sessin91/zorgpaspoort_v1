import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import * as crypto from "crypto";
import { v4 as uuidv4 } from "uuid";
import {
  EvidenceLedger,
  EvidenceType,
  EvidenceStatus,
} from "../../database/entities/evidence-ledger.entity";
import { CompetenceDefinition } from "../../database/entities/competence-definition.entity";
import {
  CompetenceState,
  CompetenceStatus,
} from "../../database/entities/competence-state.entity";

@Injectable()
export class EvidenceService {
  // In-memory job status (in production, use Redis or similar)
  private jobs: Map<
    string,
    { status: string; evidenceId?: string; error?: string }
  > = new Map();

  constructor(
    @InjectRepository(EvidenceLedger)
    private readonly evidenceRepository: Repository<EvidenceLedger>,
    @InjectRepository(CompetenceDefinition)
    private readonly definitionRepository: Repository<CompetenceDefinition>,
    @InjectRepository(CompetenceState)
    private readonly stateRepository: Repository<CompetenceState>,
  ) {}

  async submit(
    identityId: string,
    file: Express.Multer.File,
    submitDto: any,
    clientHash?: string,
  ) {
    // Calculate server-side hash
    const serverHash = crypto
      .createHash("sha256")
      .update(file.buffer)
      .digest("hex");

    // Verify hash if provided
    if (clientHash && clientHash !== serverHash) {
      throw new BadRequestException(
        "File hash mismatch - possible data corruption",
      );
    }

    // Check for duplicate hash (fraud detection)
    const existingEvidence = await this.evidenceRepository.findOne({
      where: { checksumHash: serverHash },
    });

    if (existingEvidence) {
      if (existingEvidence.identityId === identityId) {
        // Same user, idempotent return
        return {
          message: "Evidence already submitted",
          evidenceId: existingEvidence.id,
          status: existingEvidence.status,
        };
      } else {
        // Different user - FRAUD ALERT
        throw new ConflictException({
          message:
            "FRAUD_ALERT: This document has already been submitted by another user",
          alertCode: "DUPLICATE_HASH_DIFFERENT_USER",
        });
      }
    }

    // Validate competence definition
    const definition = await this.definitionRepository.findOne({
      where: { id: submitDto.definitionId, isActive: true },
    });

    if (!definition) {
      throw new BadRequestException("Invalid competence definition");
    }

    // Create evidence record
    const jobId = uuidv4();
    const evidence = this.evidenceRepository.create({
      identityId,
      definitionId: submitDto.definitionId,
      type: EvidenceType.DOCUMENT_BLOB,
      payload: {
        fileName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        jobId,
        // In production, store file in S3/similar and store URL
      },
      contextJson: submitDto.context || {},
      checksumHash: serverHash,
      status: EvidenceStatus.PENDING_AI,
    });

    await this.evidenceRepository.save(evidence);

    // Start async AI processing (simulate)
    this.jobs.set(jobId, { status: "processing", evidenceId: evidence.id });
    this.processAIAsync(evidence, definition);

    return {
      message: "Evidence submitted for processing",
      jobId,
      evidenceId: evidence.id,
      status: evidence.status,
    };
  }

  async list(
    identityId: string,
    filters: { status?: string; type?: string; definitionId?: string },
  ) {
    const queryBuilder = this.evidenceRepository
      .createQueryBuilder("evidence")
      .where("evidence.identityId = :identityId", { identityId })
      .leftJoinAndSelect("evidence.definition", "definition");

    if (filters.status) {
      queryBuilder.andWhere("evidence.status = :status", {
        status: filters.status,
      });
    }
    if (filters.type) {
      queryBuilder.andWhere("evidence.type = :type", { type: filters.type });
    }
    if (filters.definitionId) {
      queryBuilder.andWhere("evidence.definitionId = :definitionId", {
        definitionId: filters.definitionId,
      });
    }

    queryBuilder.orderBy("evidence.recordedAt", "DESC");

    return queryBuilder.getMany();
  }

  async findById(id: string, requesterId: string) {
    const evidence = await this.evidenceRepository.findOne({
      where: { id },
      relations: ["definition", "validator"],
    });

    if (!evidence) {
      throw new NotFoundException("Evidence not found");
    }

    // Check access (owner or validator can view)
    if (evidence.identityId !== requesterId) {
      throw new ForbiddenException("Access denied");
    }

    return evidence;
  }

  async getJobStatus(jobId: string) {
    const job = this.jobs.get(jobId);

    if (!job) {
      throw new NotFoundException("Job not found");
    }

    return job;
  }

  async revoke(evidenceId: string, requesterId: string) {
    const evidence = await this.evidenceRepository.findOne({
      where: { id: evidenceId },
    });

    if (!evidence) {
      throw new NotFoundException("Evidence not found");
    }

    if (evidence.identityId !== requesterId) {
      throw new ForbiddenException("Only evidence owner can revoke");
    }

    // Append REVOCATION record (ledger is append-only)
    const revocation = this.evidenceRepository.create({
      identityId: evidence.identityId,
      definitionId: evidence.definitionId,
      validatorId: requesterId,
      type: EvidenceType.REVOCATION,
      payload: {
        originalEvidenceId: evidenceId,
        reason: "User-initiated revocation",
      },
      contextJson: evidence.contextJson,
      status: EvidenceStatus.REVOKED,
    });

    await this.evidenceRepository.save(revocation);

    // Update competence state
    await this.updateCompetenceState(
      evidence.identityId,
      evidence.definitionId,
    );

    return {
      message: "Evidence revoked",
      revocationId: revocation.id,
    };
  }

  private async processAIAsync(
    evidence: EvidenceLedger,
    definition: CompetenceDefinition,
  ) {
    // Simulate AI processing delay
    setTimeout(async () => {
      const jobId = evidence.payload.jobId;

      try {
        // Simulate AI OCR and validation
        const confidence = Math.random() * 100;
        const aiResult = {
          confidence,
          extractedName: "Test Name",
          extractedDate: new Date().toISOString(),
        };

        // Determine next status based on definition settings
        let newStatus: EvidenceStatus;
        if (definition.aiAutomationAllowed && confidence > 90) {
          newStatus = EvidenceStatus.APPROVED;
        } else {
          newStatus = EvidenceStatus.PENDING_PEER;
        }

        // Update evidence
        evidence.status = newStatus;
        evidence.payload = { ...evidence.payload, aiResult };
        await this.evidenceRepository.save(evidence);

        // Create AI verdict record
        const aiVerdict = this.evidenceRepository.create({
          identityId: evidence.identityId,
          definitionId: evidence.definitionId,
          type: EvidenceType.AI_VERDICT,
          payload: aiResult,
          contextJson: evidence.contextJson,
          status: newStatus,
        });
        await this.evidenceRepository.save(aiVerdict);

        // Update competence state if approved
        if (newStatus === EvidenceStatus.APPROVED) {
          await this.updateCompetenceState(
            evidence.identityId,
            evidence.definitionId,
          );
        }

        this.jobs.set(jobId, {
          status: "completed",
          evidenceId: evidence.id,
        });
      } catch (error) {
        this.jobs.set(jobId, {
          status: "failed",
          evidenceId: evidence.id,
          error: error.message,
        });
      }
    }, 2000); // Simulate 2s processing time
  }

  private async updateCompetenceState(
    identityId: string,
    definitionId: string,
  ) {
    const definition = await this.definitionRepository.findOne({
      where: { id: definitionId },
    });

    if (!definition) return;

    // Get latest approved evidence
    const latestEvidence = await this.evidenceRepository.findOne({
      where: {
        identityId,
        definitionId,
        status: EvidenceStatus.APPROVED,
      },
      order: { recordedAt: "DESC" },
    });

    // Check for revocations
    const latestRevocation = await this.evidenceRepository.findOne({
      where: {
        identityId,
        definitionId,
        type: EvidenceType.REVOCATION,
      },
      order: { recordedAt: "DESC" },
    });

    // Determine state
    let status: CompetenceStatus;
    let validUntil: Date | null = null;

    if (
      latestRevocation &&
      (!latestEvidence ||
        latestRevocation.recordedAt > latestEvidence.recordedAt)
    ) {
      status = CompetenceStatus.REVOKED;
    } else if (latestEvidence) {
      validUntil = new Date(latestEvidence.recordedAt);
      validUntil.setDate(validUntil.getDate() + definition.expiryDays);

      if (validUntil < new Date()) {
        status = CompetenceStatus.EXPIRED;
      } else {
        status = CompetenceStatus.VALID;
      }
    } else {
      status = CompetenceStatus.PENDING;
    }

    // Upsert competence state
    await this.stateRepository.upsert(
      {
        identityId,
        definitionId,
        status,
        validUntil,
        lastEvidenceId: latestEvidence?.id,
      },
      ["identityId", "definitionId"],
    );
  }
}
