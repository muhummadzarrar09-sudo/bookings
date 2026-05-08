export interface User {
  id: string;
  email: string;
  name: string;
  slug: string;
  bio: string | null;
  avatarUrl: string | null;
  timezone: string;
  createdAt: string;
  updatedAt: string;
}

export interface EventType {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  duration: number;
  color: string;
  active: boolean;
  position: number;
  location: string | null;
  locationUrl: string | null;
  minNotice: number;
  maxBookings: number;
  bufferBefore: number;
  bufferAfter: number;
  secret: boolean;
  userId: string;
  createdAt: string;
  updatedAt: string;
  questions?: BookingQuestion[];
  _count?: { bookings: number; questions: number };
}

export interface BookingQuestion {
  id: string;
  label: string;
  type: 'text' | 'textarea' | 'select' | 'phone';
  required: boolean;
  options: string | null;
  position: number;
  eventTypeId: string;
}

export interface BookingAnswer {
  id: string;
  answer: string;
  questionId: string;
  bookingId: string;
  question?: BookingQuestion;
}

export interface Availability {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  active: boolean;
  timezone: string;   // FIXED: BUG-5 — timezone for availability window
  userId: string;
}

export interface Booking {
  id: string;
  inviteeName: string;
  inviteeEmail: string;
  startTime: string;
  endTime: string;
  status: 'confirmed' | 'cancelled' | 'pending';
  notes: string | null;
  timezone: string;
  createdAt: string;
  updatedAt: string;
  eventTypeId: string;
  hostId: string;
  eventType?: EventType;
  answers?: BookingAnswer[];
}

export interface TimeSlot {
  startTime: string;
  endTime: string;
  available: boolean;
}

export type AppView =
  | 'landing'
  | 'dashboard'
  | 'event-types'
  | 'event-type-editor'
  | 'availability'
  | 'analytics'
  | 'integrations'
  | 'team'
  | 'bookings'
  | 'booking-detail'
  | 'booking-page'
  | 'booking-form'
  | 'booking-confirmation'
  | 'notifications'
  | 'settings'
  | 'schedule-overrides'
  | 'branding'
  | 'questions'
  | 'email-templates'
  | 'webhooks'
  | 'workflows'
  | 'meeting-notes'
  | 'onboarding';

export interface Notification {
  id: string;
  type: 'booking_created' | 'booking_confirmed' | 'booking_cancelled' | 'booking_rescheduled';
  title: string;
  description: string;
  timestamp: string;
  read: boolean;
  bookingId?: string;
  eventTypeId?: string;
}

export interface BrandingSettings {
  primaryColor: string;
  secondaryColor: string;
  fontFamily: string;
  welcomeMessage: string;
  logoUrl: string | null;
  hideBranding: boolean;
  customCss: string;
}

export interface BufferTime {
  before: number; // minutes
  after: number;  // minutes
}

export interface ScheduleOverride {
  id: string;
  date: string;
  type: 'override' | 'block';
  startTime: string | null;
  endTime: string | null;
  reason: string | null;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface WebhookEndpoint {
  id: string;
  url: string;
  events: string;
  secret: string | null;
  active: boolean;
  lastTriggered: string | null;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  completed: boolean;
}

export interface BookingStats {
  totalBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
  pendingBookings: number;
  averageDuration: number;
  totalMinutesBooked: number;
  bookingsByDay: Record<string, number>;
  bookingsByHour: Record<string, number>;
  topEventType: { id: string; title: string; count: number } | null;
  confirmationRate: number;
  period: { start: string; end: string };
}

export interface MeetingNote {
  id: string;
  content: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
  bookingId: string;
  userId: string;
  user?: {
    id: string;
    name: string;
    email: string;
  };
}

export interface Integration {
  id: string;
  provider: string;
  name: string;
  category: 'calendar' | 'video' | 'notification' | 'automation' | 'crm' | 'payment';
  status: 'connected' | 'disconnected' | 'error';
  connectedAt: string | null;
  lastSyncAt: string | null;
  config: string | null;
  scopes: string | null;
  error: string | null;
  syncEnabled: boolean;
  createdAt: string;
  updatedAt: string;
  userId: string;
  logs?: IntegrationLog[];
}

export interface IntegrationLog {
  id: string;
  action: string;
  message: string;
  status: 'success' | 'error' | 'warning';
  createdAt: string;
  integrationId: string;
  userId: string;
}

export interface AppState {
  currentView: AppView;
  selectedEventTypeId: string | null;
  selectedBookingId: string | null;
  bookingEventTypeSlug: string | null;
  bookingDate: string | null;
  bookingSlot: TimeSlot | null;
  sidebarCollapsed: boolean;
}
