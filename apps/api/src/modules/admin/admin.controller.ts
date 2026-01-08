import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  UseGuards,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { RolesGuard } from "../../common/guards/roles.guard";
import { Roles } from "../../common/decorators/roles.decorator";
import { IdentityType } from "../../database/entities/identity.entity";
import { AdminService } from "./admin.service";

@ApiTags("admin")
@Controller("admin")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(IdentityType.ORG_ADMIN, IdentityType.SYSTEM_AGENT)
@ApiBearerAuth("JWT-auth")
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Post("definitions")
  @ApiOperation({ summary: "Create a new competence definition" })
  @ApiResponse({ status: 201, description: "Definition created" })
  @ApiResponse({ status: 403, description: "Admin role required" })
  async createDefinition(@Body() createDto: any) {
    return this.adminService.createDefinition(createDto);
  }

  @Patch("definitions/:id")
  @ApiOperation({ summary: "Update a competence definition" })
  @ApiResponse({ status: 200, description: "Definition updated" })
  @ApiResponse({ status: 403, description: "Admin role required" })
  async updateDefinition(@Param("id") id: string, @Body() updateDto: any) {
    return this.adminService.updateDefinition(id, updateDto);
  }

  @Get("fraud-alerts")
  @ApiOperation({
    summary: "Get fraud alerts (hash duplicates, suspicious activity)",
  })
  @ApiResponse({ status: 200, description: "Returns fraud alerts" })
  @ApiResponse({ status: 403, description: "Admin role required" })
  async getFraudAlerts() {
    return this.adminService.getFraudAlerts();
  }
}
