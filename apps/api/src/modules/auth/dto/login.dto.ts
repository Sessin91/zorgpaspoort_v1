import { IsEmail, IsString, IsOptional } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class LoginDto {
  @ApiProperty({ example: "user@example.com" })
  @IsEmail()
  email: string;

  @ApiProperty({ example: "Password123" })
  @IsString()
  password: string;

  @ApiPropertyOptional({
    description: "Device fingerprint for session tracking",
  })
  @IsOptional()
  @IsString()
  deviceFingerprint?: string;

  @ApiPropertyOptional({
    example: "iPhone 15 Pro",
    description: "Human-readable device name",
  })
  @IsOptional()
  @IsString()
  deviceName?: string;
}
