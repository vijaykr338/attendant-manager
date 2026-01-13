"use client";

import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type {
  SlotsResponse,
  BookingsResponse,
  Booking,
  ParkingSlot,
  ParkingLocation,
  ZonesByLocationResponse,
  ZoneSlotsResponse,
} from '../types/parking';



// ============= QUERY KEYS =============
/**
 * Centralized query keys for cache management
 * Best Practice: Hierarchical keys for easy invalidation
 */
export const parkingKeys = {
  all: ['parking'] as const,
  locations: () => [...parkingKeys.all, 'locations'] as const,

  slotsRoot: (locationId: number) =>
    [...parkingKeys.all, 'slots', locationId] as const,
  slotsPage: (locationId: number, page: number, pageSize: number) =>
    [...parkingKeys.slotsRoot(locationId), page, pageSize] as const,

  zones: (locationId: number) =>
    [...parkingKeys.all, 'zones', locationId] as const,
  zoneSlots: (zoneId: number) =>
    [...parkingKeys.all, 'zoneSlots', zoneId] as const,

  bookings: (locationId: number) => 
    [...parkingKeys.all, 'bookings', locationId] as const,
};


// ============= QUERY HOOKS =============

/**
 * Fetch parking slots for a location with pagination support
 * 
 * @param locationId - Parking location ID
 * @param page - Page number (default: 1)
 * @param pageSize - Number of slots per page (default: 12)
 * @param options - Optional query configuration
 * @returns Query result with paginated slots data
 * 
 * @example
 * ```
 * const { data, isPending, error } = useParkingSlots(1, 1, 12);
 * const slots = data?.slots || [];
 * const pagination = data?.pagination;
 * ```
 */
export function useParkingSlots(
  locationId: number,
  page: number = 1,
  pageSize: number = 12,
  options?: {
    enabled?: boolean;
    refetchInterval?: number;
  }
): UseQueryResult<{ slots: ParkingSlot[]; count: number; next: string | null; previous: string | null }, Error> {
  return useQuery({
    queryKey: parkingKeys.slotsPage(locationId, page, pageSize),
    queryFn: async () => {
      const { data } = await api.get<SlotsResponse>(
        `/parking/locations/${locationId}/slots/`,
        {
          params: {
            page,
            page_size: pageSize,
          },
        }
      );
      // Transform DRF paginated response to simpler format
      return {
        slots: data.results.slots,
        count: data.count,
        next: data.next,
        previous: data.previous,
      };
    },
    staleTime: 30 * 1000, // Fresh for 30 seconds
    gcTime: 5 * 60 * 1000, // Cache for 5 minutes (v5: renamed from cacheTime)
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    retry: 2,
    enabled: options?.enabled ?? true,
    refetchInterval: options?.refetchInterval,
  });
}

/**
 * Fetch all parking locations (manager can pick a location).
 * GET /api/parking/
 */
export function useParkingLocations(
  options?: {
    enabled?: boolean;
    refetchInterval?: number;
  }
): UseQueryResult<ParkingLocation[], Error> {
  return useQuery({
    queryKey: parkingKeys.locations(),
    queryFn: async () => {
      const { data } = await api.get<ParkingLocation[]>('/parking/');
      return data;
    },
    staleTime: 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    retry: 2,
    enabled: options?.enabled ?? true,
    refetchInterval: options?.refetchInterval,
  });
}

/**
 * Fetch zones for a location.
 * GET /api/parking/locations/{location_id}/zones/
 */
export function useZonesByLocation(
  locationId: number,
  options?: {
    enabled?: boolean;
    refetchInterval?: number;
  }
): UseQueryResult<ZonesByLocationResponse, Error> {
  return useQuery({
    queryKey: parkingKeys.zones(locationId),
    queryFn: async () => {
      const { data } = await api.get<ZonesByLocationResponse>(
        `/parking/locations/${locationId}/zones/`
      );
      return data;
    },
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    retry: 2,
    enabled: options?.enabled ?? true,
    refetchInterval: options?.refetchInterval,
  });
}

/**
 * Fetch all slots for a zone.
 * GET /api/parking/zones/{zone_id}/slots/
 */
export function useZoneSlots(
  zoneId: number,
  options?: {
    enabled?: boolean;
    refetchInterval?: number;
  }
): UseQueryResult<ZoneSlotsResponse, Error> {
  return useQuery({
    queryKey: parkingKeys.zoneSlots(zoneId),
    queryFn: async () => {
      const { data } = await api.get<ZoneSlotsResponse>(
        `/parking/zones/${zoneId}/slots/`
      );
      return data;
    },
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    retry: 2,
    enabled: options?.enabled ?? true,
    refetchInterval: options?.refetchInterval,
  });
}

/**
 * Fetch all bookings for a location
 * 
 * @param locationId - Parking location ID
 * @param options - Optional query configuration
 * @returns Query result with bookings array
 * 
 * @example
 * ```
 * const { data: bookings, isPending } = useLocationBookings(1);
 * ```
 */
export function useLocationBookings(
  locationId: number,
  options?: {
    enabled?: boolean;
    refetchInterval?: number;
  }
): UseQueryResult<BookingsResponse, Error> {
  return useQuery({
    queryKey: parkingKeys.bookings(locationId),
    queryFn: async () => {
      const { data } = await api.get<BookingsResponse>(
        `/booking/location/${locationId}/bookings/`
      );
      return data;
    },
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    retry: 2,
    enabled: options?.enabled ?? true,
    refetchInterval: options?.refetchInterval,
  });
}


//COMPLETELY OPTIONAL - THIS ONE JUST COMBINES ABOVE TWO TOGETHER
//ABOVE TWO ARE to be used 

export function useParkingData(locationId: number) {
  // Note: bookings tabs need to be able to map bookings -> slots.
  // Fetch up to 100 slots (backend caps page_size to 100).
  const slotsQuery = useParkingSlots(locationId, 1, 100);
  const bookingsQuery = useLocationBookings(locationId);

  return {
    // Slots
    slots: slotsQuery.data?.slots || [],
    slotsData: slotsQuery.data,
    slotsLoading: slotsQuery.isPending,
    slotsError: slotsQuery.error,
    
    // Bookings
    bookings: bookingsQuery.data || [],
    bookingsLoading: bookingsQuery.isPending,
    bookingsError: bookingsQuery.error,
    
    // Combined state
    isLoading: slotsQuery.isPending || bookingsQuery.isPending,
    isError: slotsQuery.isError || bookingsQuery.isError,
    error: slotsQuery.error || bookingsQuery.error,
    
    // Refetch functions
    refetch: () => {
      slotsQuery.refetch();
      bookingsQuery.refetch();
    },
  };
}

export function useAttendantParkingData(locationId: number, zoneId: number | null) {
  const isValidLocation = locationId > 0;
  const isValidZone = Boolean(zoneId) && zoneId! > 0;

  const bookingsQuery = useLocationBookings(locationId, {
    enabled: isValidLocation
  });

  const zoneSlotsQuery = useZoneSlots(zoneId ?? -1, {
    enabled: isValidZone && isValidLocation,
  });

  const slots: ParkingSlot[] = zoneSlotsQuery.data?.slots ?? [];

  const bookingsUnfiltered: Booking[] = bookingsQuery.data ?? [];

  // Filter bookings to only show those for slots in the selected zone
  // Match by slot_id (if provided) OR slot_number (fallback)
  const bookings: Booking[] = isValidZone
    ? bookingsUnfiltered.filter((booking) => 
        slots.some((s) => s.id === booking.slot_id || s.number === booking.slot_number)
      )
    : [];

  const isLoading = bookingsQuery.isPending || zoneSlotsQuery.isPending;
  const isError = bookingsQuery.isError || zoneSlotsQuery.isError;
  const error = zoneSlotsQuery.error || bookingsQuery.error;

  const refetch = () => {
    bookingsQuery.refetch();
    zoneSlotsQuery.refetch();
  };

  return {
    slots,
    bookings,
    isLoading,
    isError,
    error,
    refetch,
  };
}

