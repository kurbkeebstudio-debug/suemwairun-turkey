import crypto from "crypto";
import { NextRequest } from "next/server";

export const ADMIN_COOKIE_NAME = "turkey_admin_session";

function getSecret(): string {
  return process.env.ADMIN_PASSWORD || "turkey-admin-1234";
}

export function createAdminToken(): string {
  return crypto
    .createHmac("sha256", getSecret())
    .update("suemwairun-turkey-admin-v1")
    .digest("hex");
}

export function verifyAdminPassword(password: string): boolean {
  return Boolean(password) && password === getSecret();
}

export function isAdminRequest(req: NextRequest): boolean {
  const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  return Boolean(token) && token === createAdminToken();
}
