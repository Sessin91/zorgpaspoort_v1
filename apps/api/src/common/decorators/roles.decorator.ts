import { SetMetadata } from "@nestjs/common";
import { IdentityType } from "../../database/entities/identity.entity";

export const ROLES_KEY = "roles";
export const Roles = (...roles: IdentityType[]) =>
  SetMetadata(ROLES_KEY, roles);
