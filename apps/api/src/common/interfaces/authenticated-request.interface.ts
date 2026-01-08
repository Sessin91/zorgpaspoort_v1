import { Request } from "express";

export interface AuthenticatedUser {
  id: string;
  email: string;
  type: string;
}

export interface AuthenticatedRequest extends Request {
  user: AuthenticatedUser;
}
