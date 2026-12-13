import { handleUpdateReservation } from '@/modules/reservations/reservation.controller';
import { withApiHandler } from '@/lib/http/handler';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Params = { id: string };

/** Admin: move a request through the manual workflow, or add an internal note. */
export const PATCH = withApiHandler<Params>(async (request, { params }) =>
  handleUpdateReservation(request, (await params).id),
);
