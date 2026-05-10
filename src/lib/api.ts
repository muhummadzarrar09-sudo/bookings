import type { User, EventType, Availability, Booking, TimeSlot, BookingQuestion, ScheduleOverride, BrandingSettings, WebhookEndpoint, BookingStats, MeetingNote, Integration, IntegrationLog } from './types';

const API_BASE = '/api';

async function fetchAPI<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: `Request failed with status ${res.status}` })); // FIXED: V6-L9 — include status in fallback error
    throw new Error(error.error || `HTTP ${res.status}`);
  }
  return res.json();
}

// ── Users ──────────────────────────────────────────────────────────────────────

export const getUser = (id: string) =>
  fetchAPI<User>(`/users?id=${id}`);

export const getUserBySlug = (slug: string) =>
  fetchAPI<User>(`/users?slug=${slug}`);

export const updateUser = (id: string, data: Partial<User>) =>
  fetchAPI<User>(`/users`, {
    method: 'PUT',
    body: JSON.stringify({ id, ...data }),
  });

// ── Event Types ────────────────────────────────────────────────────────────────

export const getEventTypes = (userId: string) =>
  fetchAPI<EventType[]>(`/event-types?userId=${userId}`);

export const getEventType = (id: string) =>
  fetchAPI<EventType>(`/event-types/${id}`);

export const createEventType = (data: Partial<EventType> & { userId: string }) =>
  fetchAPI<EventType>('/event-types', {
    method: 'POST',
    body: JSON.stringify(data),
  });

export const updateEventType = (id: string, data: Partial<EventType>) =>
  fetchAPI<EventType>(`/event-types/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });

export const deleteEventType = (id: string, userId: string) =>
  fetchAPI<void>(`/event-types/${id}?userId=${encodeURIComponent(userId)}`, { method: 'DELETE' }); // SEC: ISSUE-5

export const reorderEventTypes = (orders: Record<string, number>) =>
  fetchAPI<EventType[]>('/event-types', {
    method: 'PATCH',
    body: JSON.stringify({ action: 'reorder', orders }),
  });

// ── Availability ───────────────────────────────────────────────────────────────

export const getAvailability = (userId: string) =>
  fetchAPI<Availability[]>(`/availability?userId=${userId}`);

export const updateAvailability = (userId: string, schedule: Partial<Availability>[]) =>
  fetchAPI<Availability[]>('/availability', {
    method: 'PUT',
    body: JSON.stringify({ userId, schedule }),
  });

// ── Bookings ───────────────────────────────────────────────────────────────────

export const getBookings = (params: {
  hostId: string;
  status?: string;
  eventTypeId?: string;
  dateFrom?: string;
  dateTo?: string;
}) => {
  const query = new URLSearchParams({ hostId: params.hostId });
  if (params.status) query.set('status', params.status);
  if (params.eventTypeId) query.set('eventTypeId', params.eventTypeId);
  if (params.dateFrom) query.set('dateFrom', params.dateFrom);
  if (params.dateTo) query.set('dateTo', params.dateTo);
  return fetchAPI<Booking[]>(`/bookings?${query}`);
};

export const getBooking = (id: string) =>
  fetchAPI<Booking>(`/bookings/${id}`);

export const createBooking = (data: {
  eventTypeId: string;
  hostId: string;
  inviteeName: string;
  inviteeEmail: string;
  startTime: string;
  endTime: string;
  timezone: string;
  notes?: string;
  answers?: { questionId: string; answer: string }[];
}) =>
  fetchAPI<Booking>('/bookings', {
    method: 'POST',
    body: JSON.stringify(data),
  });

export const cancelBooking = (id: string, userId: string, cancellationReason?: string) => // FIXED: V5-BUG-1
  fetchAPI<Booking>(`/bookings/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'cancelled', cancellationReason, userId }), // FIXED: V5-BUG-1
  });

export const rescheduleBooking = (id: string, userId: string, data: { startTime: string; endTime: string; timezone?: string }) => // FIXED: V5-BUG-1
  fetchAPI<Booking>(`/bookings/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ ...data, userId }), // FIXED: V5-BUG-1
  });

export const deleteBooking = (id: string, userId: string) => // FIXED: V5-BUG-2
  fetchAPI<void>(`/bookings/${id}?userId=${encodeURIComponent(userId)}`, { method: 'DELETE' }); // FIXED: V5-BUG-2

// ── Booking Notes ──────────────────────────────────────────────────────────────

export const addBookingNote = (bookingId: string, text: string) =>
  fetchAPI<Booking>(`/bookings/${bookingId}/notes`, {
    method: 'POST',
    body: JSON.stringify({ text }),
  });

export const deleteBookingNote = (bookingId: string, noteId: string) =>
  fetchAPI<Booking>(`/bookings/${bookingId}/notes?noteId=${encodeURIComponent(noteId)}`, {
    method: 'DELETE',
  });

// ── Time Slots ─────────────────────────────────────────────────────────────────

export const getAvailableSlots = (eventTypeId: string, date: string, userId: string) =>
  fetchAPI<TimeSlot[]>(
    `/slots?eventTypeId=${eventTypeId}&date=${date}&userId=${userId}`,
  );

// ── Questions ──────────────────────────────────────────────────────────────────

export const getQuestions = (eventTypeId: string) =>
  fetchAPI<BookingQuestion[]>(`/questions?eventTypeId=${eventTypeId}`);

export const createQuestion = (data: Partial<BookingQuestion> & { eventTypeId: string }) =>
  fetchAPI<BookingQuestion>('/questions', {
    method: 'POST',
    body: JSON.stringify(data),
  });

export const updateQuestion = (id: string, data: Partial<BookingQuestion>) =>
  fetchAPI<BookingQuestion>('/questions', {
    method: 'PUT',
    body: JSON.stringify({ id, ...data }),
  });

export const deleteQuestion = (id: string) =>
  fetchAPI<void>('/questions', {
    method: 'DELETE',
    body: JSON.stringify({ id }),
  });

// ── Schedule Overrides ─────────────────────────────────────────────────────────

export const getScheduleOverrides = (userId: string) =>
  fetchAPI<ScheduleOverride[]>(`/schedule-overrides?userId=${userId}`);

export const createScheduleOverride = (data: {
  userId: string;
  date: string;
  type: string;
  startTime?: string;
  endTime?: string;
  reason?: string;
}) =>
  fetchAPI<ScheduleOverride>('/schedule-overrides', {
    method: 'POST',
    body: JSON.stringify(data),
  });

export const updateScheduleOverride = (
  id: string,
  data: {
    date?: string;
    type?: string;
    startTime?: string;
    endTime?: string;
    reason?: string;
    userId?: string; // SEC: ISSUE-5
  },
) =>
  fetchAPI<ScheduleOverride>(`/schedule-overrides/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });

export const deleteScheduleOverride = (id: string, userId: string) =>
  fetchAPI<void>(`/schedule-overrides/${id}?userId=${encodeURIComponent(userId)}`, { method: 'DELETE' }); // SEC: ISSUE-5

// ── Branding ───────────────────────────────────────────────────────────────────

export const getBranding = (userId: string) =>
  fetchAPI<BrandingSettings>(`/branding?userId=${userId}`);

export const updateBranding = (userId: string, data: Partial<BrandingSettings>) =>
  fetchAPI<BrandingSettings>('/branding', {
    method: 'PUT',
    body: JSON.stringify({ userId, ...data }),
  });

// ── Webhooks ──────────────────────────────────────────────────────────────────

export const getWebhooks = (userId: string) =>
  fetchAPI<WebhookEndpoint[]>(`/webhooks?userId=${userId}`);

export const createWebhook = (data: { userId: string; url: string; events: string; secret?: string; active: boolean }) =>
  fetchAPI<WebhookEndpoint>('/webhooks', {
    method: 'POST',
    body: JSON.stringify(data),
  });

export const updateWebhook = (id: string, data: { url?: string; events?: string; secret?: string; active?: boolean; userId?: string }) =>
  fetchAPI<WebhookEndpoint>(`/webhooks/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data), // SEC: ISSUE-5 — userId included in data for ownership check
  });

export const deleteWebhook = (id: string, userId: string) =>
  fetchAPI<void>(`/webhooks/${id}?userId=${encodeURIComponent(userId)}`, { method: 'DELETE' }); // SEC: ISSUE-5

// ── Seed ───────────────────────────────────────────────────────────────────────

export const seedDatabase = () => fetchAPI<User>('/seed');

// ── Preferences ────────────────────────────────────────────────────────────────

export const getUserPreferences = (userId: string) =>
  fetchAPI<Record<string, string>>(`/preferences?userId=${userId}`);

export const setUserPreference = (userId: string, key: string, value: string) =>
  fetchAPI<void>('/preferences', {
    method: 'PUT',
    body: JSON.stringify({ userId, key, value }),
  });

export const deleteUserPreference = (userId: string, key: string) =>
  fetchAPI<void>(`/preferences/${encodeURIComponent(key)}?userId=${userId}`, {
    method: 'DELETE',
  });

// ── Meeting Notes ────────────────────────────────────────────────────────────

export const getMeetingNotes = (bookingId: string) =>
  fetchAPI<MeetingNote[]>(`/meeting-notes?bookingId=${bookingId}`);

export const createMeetingNote = (data: { bookingId: string; content: string; userId: string; pinned?: boolean }) =>
  fetchAPI<MeetingNote>('/meeting-notes', {
    method: 'POST',
    body: JSON.stringify(data),
  });

export const updateMeetingNote = (id: string, data: { content?: string; pinned?: boolean; userId?: string }) =>
  fetchAPI<MeetingNote>(`/meeting-notes/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data), // SEC: ISSUE-5 — userId included in data for ownership check
  });

export const deleteMeetingNote = (id: string, userId: string) =>
  fetchAPI<void>(`/meeting-notes/${id}?userId=${encodeURIComponent(userId)}`, { method: 'DELETE' }); // SEC: ISSUE-5

// ── Booking Stats ──────────────────────────────────────────────────────────────

export const getBookingStats = (userId: string, period?: string) => {
  const query = new URLSearchParams({ userId });
  if (period) query.set('period', period);
  return fetchAPI<BookingStats>(`/bookings/stats?${query}`);
};

// ── Integrations ───────────────────────────────────────────────────────────

export const getIntegrations = (userId: string) =>
  fetchAPI<Integration[]>(`/integrations?userId=${userId}`);

export const getIntegration = (id: string, userId?: string) => {
  const query = userId ? `?userId=${encodeURIComponent(userId)}` : ''
  return fetchAPI<Integration>(`/integrations/${id}${query}`)
}

export const connectIntegration = (data: {
  userId: string;
  provider: string;
  name: string;
  category: string;
  config?: Record<string, unknown>;
  scopes?: string;
}) =>
  fetchAPI<Integration>('/integrations', {
    method: 'POST',
    body: JSON.stringify(data),
  });

export const updateIntegration = (
  id: string,
  data: {
    status?: string;
    config?: Record<string, unknown>;
    syncEnabled?: boolean;
    error?: string | null;
    userId?: string; // SEC: ISSUE-5
  },
) =>
  fetchAPI<Integration>(`/integrations/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });

export const disconnectIntegration = (id: string, userId?: string) =>
  fetchAPI<Integration>(`/integrations/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'disconnected', userId }), // SEC: ISSUE-5
  });

export const deleteIntegration = (id: string, userId: string) =>
  fetchAPI<void>(`/integrations/${id}?userId=${encodeURIComponent(userId)}`, { method: 'DELETE' }); // SEC: ISSUE-5

export const testIntegration = (id: string) =>
  fetchAPI<{ success: boolean; message: string; latency?: number }>(`/integrations/${id}/test`, {
    method: 'POST',
  });

export const syncIntegration = (id: string, userId: string) =>
  fetchAPI<{ success: boolean; message: string; syncedAt: string; integration: Integration }>(`/integrations/${id}/sync?userId=${encodeURIComponent(userId)}`, {
    method: 'POST',
  });
