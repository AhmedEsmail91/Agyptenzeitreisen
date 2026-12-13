import 'server-only';

import type { NextResponse } from 'next/server';

import { ok, type ApiSuccess } from '@/lib/http/response';
import { requireAdmin } from '@/modules/auth/auth.service';
import { updateSettingsSchema } from './settings.schema';
import * as service from './settings.service';
import { sendTestNotification } from '@/modules/reservations/reservation.notify';
import type { SiteSettings } from './settings.types';

/**
 * Admin only: the full document includes internal values (the notification address)
 * that the public site never shows. Public pages read settings through the service.
 */
export async function handleGetSettings(): Promise<NextResponse<ApiSuccess<SiteSettings>>> {
  await requireAdmin();
  return ok(await service.getSiteSettingsForAdmin());
}

/** Admin only: sends a test message to the notification address. */
export async function handleSendTestEmail(): Promise<NextResponse<ApiSuccess<{ to: string }>>> {
  await requireAdmin();
  return ok(await sendTestNotification());
}

export async function handleUpdateSettings(
  request: Request,
): Promise<NextResponse<ApiSuccess<SiteSettings>>> {
  await requireAdmin();

  const body: unknown = await request.json().catch(() => ({}));
  const input = updateSettingsSchema.parse(body);

  return ok(await service.updateSiteSettings(input));
}
