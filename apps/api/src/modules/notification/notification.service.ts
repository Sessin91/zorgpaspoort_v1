import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, LessThanOrEqual, In } from "typeorm";
import {
  Notification,
  NotificationType,
} from "../../database/entities/notification.entity";
import {
  CompetenceState,
  CompetenceStatus,
} from "../../database/entities/competence-state.entity";
import { CompetenceDefinition } from "../../database/entities/competence-definition.entity";

@Injectable()
export class NotificationService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
    @InjectRepository(CompetenceState)
    private readonly stateRepository: Repository<CompetenceState>,
    @InjectRepository(CompetenceDefinition)
    private readonly definitionRepository: Repository<CompetenceDefinition>,
  ) {}

  async getNotifications(
    identityId: string,
    options?: { unreadOnly?: boolean; limit?: number },
  ) {
    const queryBuilder = this.notificationRepository
      .createQueryBuilder("notification")
      .where("notification.identityId = :identityId", { identityId });

    if (options?.unreadOnly) {
      queryBuilder.andWhere("notification.isRead = false");
    }

    queryBuilder.orderBy("notification.createdAt", "DESC");

    if (options?.limit) {
      queryBuilder.limit(options.limit);
    }

    return queryBuilder.getMany();
  }

  async getUnreadCount(identityId: string) {
    return this.notificationRepository.count({
      where: { identityId, isRead: false },
    });
  }

  async markAsRead(notificationId: string, identityId: string) {
    const notification = await this.notificationRepository.findOne({
      where: { id: notificationId, identityId },
    });

    if (!notification) {
      throw new NotFoundException("Notification not found");
    }

    notification.isRead = true;
    await this.notificationRepository.save(notification);

    return notification;
  }

  async markAllAsRead(identityId: string) {
    await this.notificationRepository.update(
      { identityId, isRead: false },
      { isRead: true },
    );

    return { message: "All notifications marked as read" };
  }

  async createNotification(data: {
    identityId: string;
    type: NotificationType;
    title: string;
    message: string;
    data?: Record<string, any>;
  }) {
    const notification = this.notificationRepository.create({
      identityId: data.identityId,
      type: data.type,
      title: data.title,
      message: data.message,
      data: data.data || {},
    });

    await this.notificationRepository.save(notification);
    return notification;
  }

  // Called by scheduled job or can be triggered manually
  async checkExpiryWarnings() {
    // Get all competence definitions with their thresholds
    const definitions = await this.definitionRepository.find({
      where: { isActive: true },
    });

    const notifications: Notification[] = [];
    const now = new Date();

    for (const definition of definitions) {
      const thresholds = definition.alertThresholdsJson || [60, 30, 7];

      for (const days of thresholds) {
        const targetDate = new Date();
        targetDate.setDate(targetDate.getDate() + days);

        // Set to start and end of the day to check for exactly that day
        const dayStart = new Date(targetDate);
        dayStart.setHours(0, 0, 0, 0);
        const dayEnd = new Date(targetDate);
        dayEnd.setHours(23, 59, 59, 999);

        // Find competences expiring on this threshold day
        const expiringStates = await this.stateRepository
          .createQueryBuilder("state")
          .where("state.definitionId = :definitionId", {
            definitionId: definition.id,
          })
          .andWhere("state.status = :status", {
            status: CompetenceStatus.VALID,
          })
          .andWhere("state.validUntil >= :dayStart", { dayStart })
          .andWhere("state.validUntil <= :dayEnd", { dayEnd })
          .getMany();

        for (const state of expiringStates) {
          // Check if we already sent this notification (prevent duplicates)
          const existingNotification = await this.notificationRepository.findOne(
            {
              where: {
                identityId: state.identityId,
                type: NotificationType.EXPIRY_WARNING,
                data: { definitionId: definition.id, daysThreshold: days },
              },
            },
          );

          if (!existingNotification) {
            const notification = this.notificationRepository.create({
              identityId: state.identityId,
              type: NotificationType.EXPIRY_WARNING,
              title: `${definition.name} Expiring Soon`,
              message: `Your ${definition.name} certification will expire in ${days} days. Please submit new evidence to renew.`,
              data: {
                definitionId: definition.id,
                competenceName: definition.name,
                daysThreshold: days,
                expiryDate: state.validUntil,
              },
            });

            notifications.push(notification);
          }
        }
      }
    }

    if (notifications.length > 0) {
      await this.notificationRepository.save(notifications);
    }

    return {
      checked: true,
      notificationsCreated: notifications.length,
    };
  }

  async sendValidationNotification(
    identityId: string,
    competenceName: string,
    status: "APPROVED" | "REJECTED",
    reason?: string,
  ) {
    const type =
      status === "APPROVED"
        ? NotificationType.VALIDATION_APPROVED
        : NotificationType.VALIDATION_REJECTED;

    const title =
      status === "APPROVED"
        ? `${competenceName} Approved`
        : `${competenceName} Rejected`;

    const message =
      status === "APPROVED"
        ? `Your evidence for ${competenceName} has been approved by a validator.`
        : `Your evidence for ${competenceName} was rejected. ${reason ? `Reason: ${reason}` : ""}`;

    return this.createNotification({
      identityId,
      type,
      title,
      message,
      data: { competenceName, status, reason },
    });
  }
}
