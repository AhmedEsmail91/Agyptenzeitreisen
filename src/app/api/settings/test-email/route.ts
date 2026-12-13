import { handleSendTestEmail } from '@/modules/settings/settings.controller';
import { withApiHandler } from '@/lib/http/handler';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = withApiHandler(() => handleSendTestEmail());
