import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  UseGuards,
  Request,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from "@nestjs/swagger";
import { NotificationService } from "./notification.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";

@ApiTags("notifications")
@Controller("notifications")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth("JWT-auth")
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Get()
  @ApiOperation({ summary: "Get user notifications" })
  @ApiQuery({ name: "unread_only", required: false, type: Boolean })
  @ApiQuery({ name: "limit", required: false, type: Number })
  @ApiResponse({ status: 200, description: "List of notifications" })
  async getNotifications(
    @Request() req,
    @Query("unread_only") unreadOnly?: string,
    @Query("limit") limit?: string,
  ) {
    return this.notificationService.getNotifications(req.user.id, {
      unreadOnly: unreadOnly === "true",
      limit: limit ? parseInt(limit, 10) : undefined,
    });
  }

  @Get("unread-count")
  @ApiOperation({ summary: "Get count of unread notifications" })
  @ApiResponse({ status: 200, description: "Unread notification count" })
  async getUnreadCount(@Request() req) {
    const count = await this.notificationService.getUnreadCount(req.user.id);
    return { count };
  }

  @Post(":id/read")
  @ApiOperation({ summary: "Mark a notification as read" })
  @ApiResponse({ status: 200, description: "Notification marked as read" })
  @ApiResponse({ status: 404, description: "Notification not found" })
  async markAsRead(@Request() req, @Param("id") id: string) {
    return this.notificationService.markAsRead(id, req.user.id);
  }

  @Post("read-all")
  @ApiOperation({ summary: "Mark all notifications as read" })
  @ApiResponse({ status: 200, description: "All notifications marked as read" })
  async markAllAsRead(@Request() req) {
    return this.notificationService.markAllAsRead(req.user.id);
  }

  @Post("check-expiry")
  @ApiOperation({ summary: "Trigger expiry warning check (admin/system)" })
  @ApiResponse({ status: 200, description: "Expiry check completed" })
  async checkExpiryWarnings() {
    return this.notificationService.checkExpiryWarnings();
  }
}
