import { create } from 'zustand';
import type { AppView, TimeSlot, Notification, BrandingSettings } from './types';

interface AppStore {
  currentView: AppView;
  selectedEventTypeId: string | null;
  selectedBookingId: string | null;
  bookingEventTypeSlug: string | null;
  bookingDate: string | null;
  bookingSlot: TimeSlot | null;
  sidebarCollapsed: boolean;
  mobileMenuOpen: boolean;
  userId: string | null;
  notifications: Notification[];
  branding: BrandingSettings;
  onboardingCompleted: boolean;

  setView: (view: AppView) => void;
  setSelectedEventTypeId: (id: string | null) => void;
  setSelectedBookingId: (id: string | null) => void;
  setBookingEventTypeSlug: (slug: string | null) => void;
  setBookingDate: (date: string | null) => void;
  setBookingSlot: (slot: TimeSlot | null) => void;
  toggleSidebar: () => void;
  setMobileMenuOpen: (open: boolean) => void;
  setUserId: (id: string | null) => void;
  navigateToEventType: (id: string | null) => void;
  navigateToBooking: (id: string) => void;
  navigateToBookingPage: (slug: string) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  addNotification: (notification: Notification) => void;
  setNotifications: (notifications: Notification[]) => void;
  setBranding: (branding: Partial<BrandingSettings>) => void;
  setOnboardingCompleted: (completed: boolean) => void;
}

export const useAppStore = create<AppStore>((set) => ({
  currentView: 'landing',
  selectedEventTypeId: null,
  selectedBookingId: null,
  bookingEventTypeSlug: null,
  bookingDate: null,
  bookingSlot: null,
  sidebarCollapsed: false,
  mobileMenuOpen: false,
  userId: null,
  notifications: [],
  branding: {
    primaryColor: '#10B981',
    secondaryColor: '#14B8A6',
    fontFamily: 'Inter',
    welcomeMessage: 'Welcome! Pick a time that works for you.',
    logoUrl: null,
    hideBookifyBranding: false,
    customCss: '',
  },
  onboardingCompleted: true,

  setView: (view) => set({ currentView: view, mobileMenuOpen: false }),

  setSelectedEventTypeId: (id) => set({ selectedEventTypeId: id }),

  setSelectedBookingId: (id) => set({ selectedBookingId: id }),

  setBookingEventTypeSlug: (slug) => set({ bookingEventTypeSlug: slug }),

  setBookingDate: (date) => set({ bookingDate: date }),

  setBookingSlot: (slot) => set({ bookingSlot: slot }),

  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

  setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),

  setUserId: (id) => set({ userId: id }),

  navigateToEventType: (id) =>
    set({ selectedEventTypeId: id, currentView: 'event-type-editor' }),

  navigateToBooking: (id) =>
    set({ selectedBookingId: id, currentView: 'booking-detail' }),

  navigateToBookingPage: (slug) =>
    set({ bookingEventTypeSlug: slug, currentView: 'booking-page' }),

  markAsRead: (id) =>
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
    })),

  markAllAsRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
    })),

  addNotification: (notification) =>
    set((state) => ({
      notifications: [notification, ...state.notifications],
    })),

  setNotifications: (notifications) => set({ notifications }),

  setBranding: (branding) =>
    set((state) => ({
      branding: { ...state.branding, ...branding },
    })),

  setOnboardingCompleted: (completed) => set({ onboardingCompleted: completed }),
}));
