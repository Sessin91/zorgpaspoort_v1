import {
  Controller,
  Get,
  Patch,
  Post,
  Body,
  Param,
  UseGuards,
  Request,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { IdentityService } from "./identity.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { Public } from "../../common/decorators/public.decorator";

@ApiTags("identities")
@Controller("identities")
@UseGuards(JwtAuthGuard)
export class IdentityController {
  constructor(private readonly identityService: IdentityService) {}

  @Get("me")
  @ApiBearerAuth("JWT-auth")
  @ApiOperation({ summary: "Get current user profile" })
  @ApiResponse({
    status: 200,
    description: "Returns user profile with context_json",
  })
  async getMe(@Request() req) {
    return this.identityService.findById(req.user.id);
  }

  @Patch("me")
  @ApiBearerAuth("JWT-auth")
  @ApiOperation({ summary: "Update current user profile" })
  @ApiResponse({ status: 200, description: "Profile updated successfully" })
  async updateMe(@Request() req, @Body() updateDto: any) {
    return this.identityService.update(req.user.id, updateDto);
  }

  @Post("me/share-link")
  @ApiBearerAuth("JWT-auth")
  @ApiOperation({ summary: "Generate a temporary share link for profile" })
  @ApiResponse({ status: 201, description: "Share link generated" })
  async createShareLink(@Request() req, @Body() shareDto: any) {
    return this.identityService.createShareLink(req.user.id, shareDto);
  }

  @Get("validate-share/:token")
  @Public()
  @ApiOperation({ summary: "Validate a share link and return profile summary" })
  @ApiResponse({
    status: 200,
    description: "Returns limited profile for shared view",
  })
  @ApiResponse({ status: 404, description: "Invalid or expired share link" })
  async validateShare(@Param("token") token: string) {
    return this.identityService.validateShareLink(token);
  }

  @Get(":id/public")
  @ApiBearerAuth("JWT-auth")
  @ApiOperation({ summary: "Get public profile (requires consent)" })
  @ApiResponse({ status: 200, description: "Returns public profile" })
  @ApiResponse({ status: 403, description: "No consent to view this profile" })
  async getPublicProfile(@Param("id") id: string, @Request() req) {
    return this.identityService.getPublicProfile(id, req.user.id);
  }
}
