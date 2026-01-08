import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, MoreThan, IsNull } from "typeorm";
import * as crypto from "crypto";
import { Identity } from "../../database/entities/identity.entity";
import { ShareLink } from "../../database/entities/share-link.entity";

@Injectable()
export class IdentityService {
  constructor(
    @InjectRepository(Identity)
    private readonly identityRepository: Repository<Identity>,
    @InjectRepository(ShareLink)
    private readonly shareLinkRepository: Repository<ShareLink>,
  ) {}

  async findById(id: string) {
    const identity = await this.identityRepository.findOne({
      where: { id },
    });

    if (!identity) {
      throw new NotFoundException("Identity not found");
    }

    return {
      id: identity.id,
      email: identity.email,
      displayName: identity.displayName,
      type: identity.type,
      contextJson: identity.contextJson,
      createdAt: identity.createdAt,
      updatedAt: identity.updatedAt,
    };
  }

  async update(id: string, updateDto: any) {
    const identity = await this.identityRepository.findOne({
      where: { id },
    });

    if (!identity) {
      throw new NotFoundException("Identity not found");
    }

    if (updateDto.displayName) {
      identity.displayName = updateDto.displayName;
    }

    if (updateDto.contextJson) {
      identity.contextJson = {
        ...identity.contextJson,
        ...updateDto.contextJson,
      };
    }

    await this.identityRepository.save(identity);

    return {
      message: "Profile updated successfully",
      identity: {
        id: identity.id,
        displayName: identity.displayName,
        contextJson: identity.contextJson,
        updatedAt: identity.updatedAt,
      },
    };
  }

  async createShareLink(identityId: string, shareDto: any) {
    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + (shareDto.validityHours || 24));

    const shareLink = this.shareLinkRepository.create({
      identityId,
      tokenHash,
      scopeJson: shareDto.scope || {},
      expiresAt,
    });

    await this.shareLinkRepository.save(shareLink);

    return {
      shareUrl: `/api/v1/identities/validate-share/${token}`,
      token,
      expiresAt,
    };
  }

  async validateShareLink(token: string) {
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    const shareLink = await this.shareLinkRepository.findOne({
      where: {
        tokenHash,
        expiresAt: MoreThan(new Date()),
        revokedAt: IsNull(),
      },
      relations: ["identity"],
    });

    if (!shareLink) {
      throw new NotFoundException("Invalid or expired share link");
    }

    return {
      displayName: shareLink.identity.displayName,
      scope: shareLink.scopeJson,
      expiresAt: shareLink.expiresAt,
    };
  }

  async getPublicProfile(targetId: string, _requesterId: string) {
    // TODO: Implement consent check
    const identity = await this.identityRepository.findOne({
      where: { id: targetId },
    });

    if (!identity) {
      throw new NotFoundException("Identity not found");
    }

    // For now, return limited public info
    return {
      id: identity.id,
      displayName: identity.displayName,
      type: identity.type,
    };
  }

  async revokeShareLink(identityId: string, linkId: string) {
    const shareLink = await this.shareLinkRepository.findOne({
      where: { id: linkId, identityId },
    });

    if (!shareLink) {
      throw new NotFoundException("Share link not found");
    }

    shareLink.revokedAt = new Date();
    await this.shareLinkRepository.save(shareLink);

    return { message: "Share link revoked" };
  }
}
