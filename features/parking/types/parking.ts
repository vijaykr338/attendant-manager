/**
 * Parking domain types matching Django backend models
 */

// ============= ENUMS =============
export type SlotStatus = 'free' | 'reserved' | 'occupied';

export type Money = number | string;

// ============= CORE ENTITIES =============

/**
 * Parking slot entity
 * Maps to Django ParkingSlot model
 */
export interface ParkingSlot {
  id: number;
  number: number;
  zone: number;
  zone_name?: string;
  parking_lot: number;
  status: SlotStatus;
  status_display?: string; // Human-readable from get_status_display()
}

export interface ZoneImage {
  id: number;
  zone: number;
  image: string;
  caption: string | null;
  is_primary: boolean;
}

export interface Zone {
  id: number;
  name: string;
  description: string | null;
  parking_location: number;
  images: ZoneImage[];
  total_slots: number;
  available_slots: number;
  reserved_slots: number;
  occupied_slots: number;
}

export interface ZonesByLocationResponse {
  location_id: number;
  location_name: string;
  total_zones: number;
  zones: Zone[];
}

export interface ZoneSlotsResponse {
  zone_id: number;
  zone_name: string;
  description: string | null;
  total_slots: number;
  available_slots: number;
  reserved_slots: number;
  occupied_slots: number;
  slots: ParkingSlot[];
}

export interface ParkingLocationImage {
  id: number;
  parking_location_id: number;
  image: string;
}

export interface ParkingLocation {
  id: number;
  name: string;
  address: string;
  // GeoJSON-ish payload as used by the serializer
  location: {
    type: string;
    coordinates: [number, number];
  };
  parkingSlots: number;
  hourly_rate: Money;
  images: ParkingLocationImage[];
}

/**
 * Booking entity
 * Maps to Django Booking model with serializer fields
 */
export interface Booking {
  id: number;
  vehicle_id: number;
  location_id: number;
  slot_id: number;
  start_time: string; // ISO 8601 datetime
  exit_time: string | null;
  fare: Money | null;
  // Serializer computed fields
  location_name: string;
  vehicle_plate: string;
  slot_number: number;
  slot_status: SlotStatus;
  hourly_rate: Money;
}

// ============= API RESPONSES =============

/**
 * Response from GET /parking/locations/{id}/slots/
 * Uses DRF PageNumberPagination wrapper
 */
export interface DRFPaginationInfo {
  count: number;
  next: string | null;
  previous: string | null;
}

export interface SlotAvailability {
  total: number;
  free: number;
  reserved: number;
  occupied: number;
}

export interface SlotsResponseData {
  location: string;
  location_id: number;
  availability: SlotAvailability;
  slots: ParkingSlot[];
}

export interface SlotsResponse extends DRFPaginationInfo {
  results: SlotsResponseData;
}

/**
 * Response from GET /booking/location/{id}/bookings/
 */
export type BookingsResponse = Booking[];

/**
 * Response from POST /booking/verify-arrival/
 */
export interface CheckInResponse {
  message: string;
  slot_number: number;
  status: 'checked_in';
}

/**
 * Response from POST /booking/{id}/process-exit/
 */
export interface CheckoutResponse {
  message: string;
  fare: Money;
  total_hours: number;
}

// ============= MUTATION PARAMS =============

export interface CheckInParams {
  vehicle_plate: string;
}

export interface CheckoutParams {
  bookingId: number;
}

export interface UpdateSlotParams {
  slotId: number;
  status: 'free' | 'occupied';
}

// ============= COMPUTED TYPES =============

/**
 * Slot statistics for dashboard
 */
export interface SlotStats {
  total: number;
  free: number;
  reserved: number;
  occupied: number;
  occupancyRate: number; // Percentage
}

/**
 * Booking with computed duration
 */
export interface BookingWithDuration extends Booking {
  durationHours: number;
  durationDisplay: string; // "2h 30m"
}
