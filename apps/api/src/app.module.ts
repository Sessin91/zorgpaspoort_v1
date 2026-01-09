import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ThrottlerModule } from "@nestjs/throttler";

// Feature Modules
import { AuthModule } from "./modules/auth/auth.module";
import { IdentityModule } from "./modules/identity/identity.module";
import { EvidenceModule } from "./modules/evidence/evidence.module";
import { ValidationModule } from "./modules/validation/validation.module";
import { CompetenceModule } from "./modules/competence/competence.module";
import { OrganizationModule } from "./modules/organization/organization.module";
import { ComplianceModule } from "./modules/compliance/compliance.module";
import { AdminModule } from "./modules/admin/admin.module";
import { NotificationModule } from "./modules/notification/notification.module";

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [".env.local", ".env"],
    }),

    // Database
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: "postgres",
        host: configService.get("DATABASE_HOST", "localhost"),
        port: configService.get("DATABASE_PORT", 5432),
        username: configService.get("DATABASE_USER", "zorgpaspoort"),
        password: configService.get(
          "DATABASE_PASSWORD",
          "zorgpaspoort_dev_password_2024",
        ),
        database: configService.get("DATABASE_NAME", "zorgpaspoort_db"),
        entities: [__dirname + "/database/entities/**/*.entity{.ts,.js}"],
        migrations: [__dirname + "/database/migrations/**/*{.ts,.js}"],
        synchronize: configService.get("NODE_ENV") === "development",
        logging: configService.get("NODE_ENV") === "development",
      }),
      inject: [ConfigService],
    }),

    // Rate Limiting
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => [
        {
          ttl: configService.get("RATE_LIMIT_TTL", 60) * 1000,
          limit: configService.get("RATE_LIMIT_MAX", 100),
        },
      ],
      inject: [ConfigService],
    }),

    // Feature Modules
    AuthModule,
    IdentityModule,
    EvidenceModule,
    ValidationModule,
    CompetenceModule,
    OrganizationModule,
    ComplianceModule,
    AdminModule,
    NotificationModule,
  ],
})
export class AppModule {}
