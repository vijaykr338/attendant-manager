// features/parking/api/mutations.ts
"use client";

import { 
  useMutation, 
  useQueryClient, 
  type UseMutationResult 
} from '@tanstack/react-query';
import { toast } from 'sonner';
import {api} from '@/lib/api';
import { parkingKeys } from './queries';
import type {
  CheckInParams,
  CheckInResponse,
  CheckoutParams,
  CheckoutResponse,
  UpdateSlotParams,
} from '../types/parking';

// ============= MUTATION HOOKS =============

/**
 * Check-in a vehicle (reserved → occupied)
 * No optimistic updates - waits for server confirmation
 * 
 * @param locationId - Parking location ID for cache invalidation
 * @returns Mutation result with mutate/mutateAsync functions
 * 
 * @example
 * ```
 * const checkIn = useCheckInBooking(1);
 * 
 * const handleCheckIn = async () => {
 *   try {
 *     await checkIn.mutateAsync({ vehicle_plate: "DL01AB1234" });
 *   } catch (error) {
 *     // Error already handled in onError
 *   }
 * };
 * ```
 */
export function useCheckInBooking(
  locationId: number
): UseMutationResult<CheckInResponse, Error, CheckInParams> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: CheckInParams) => {
      const { data } = await api.post<CheckInResponse>(
        '/booking/verify-arrival/',
        params
      );
      return data;
    },
    
    onSuccess: (data) => {
      // Invalidate both queries to refetch fresh data
      queryClient.invalidateQueries({ 
        queryKey: parkingKeys.slotsRoot(locationId) 
      });
      queryClient.invalidateQueries({ 
        queryKey: parkingKeys.bookings(locationId) 
      });
      
      // Success notification
      toast.success('Check-in Successful', {
        description: `Vehicle checked into slot P${data.slot_number}`,
        duration: 4000,
      });
    },
    
    onError: (error: Error) => {
      // Extract error message from API response
      const errorMessage = error.message || 'Failed to check in vehicle';
      
      toast.error('Check-in Failed', {
        description: errorMessage,
        duration: 5000,
      });
    },
  });
}

/**
 * Checkout a vehicle and calculate fare
 * Transitions slot from occupied → free
 * 
 * @param locationId - Parking location ID
 * @returns Mutation result
 * 
 * @example
 * ```
 * const checkout = useCheckoutBooking(1);
 * 
 * const handleCheckout = async (bookingId: number) => {
 *   await checkout.mutateAsync({ bookingId });
 * };
 * ```
 */
export function useCheckoutBooking(
  locationId: number
): UseMutationResult<CheckoutResponse, Error, CheckoutParams> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: CheckoutParams) => {
      const { data } = await api.post<CheckoutResponse>(
        `/booking/${params.bookingId}/process-exit/`
      );
      return data;
    },
    
    onSuccess: (data) => {
      // Invalidate both queries
      queryClient.invalidateQueries({ 
        queryKey: parkingKeys.slotsRoot(locationId) 
      });
      queryClient.invalidateQueries({ 
        queryKey: parkingKeys.bookings(locationId) 
      });
      
      // Success with fare information
      const fare = typeof data.fare === 'string' ? Number.parseFloat(data.fare) : data.fare;
      toast.success('Checkout Complete', {
        description: `Fare: ₹${Number.isFinite(fare) ? fare.toFixed(2) : data.fare} (${data.total_hours}h)`,
        duration: 5000,
      });
    },
    
    onError: (error: Error) => {
      const errorMessage = error.message || 'Failed to process checkout';
      
      toast.error('Checkout Failed', {
        description: errorMessage,
        duration: 5000,
      });
    },
  });
}

/**
 * Update slot status manually (for offline walk-ins)
 * Directly changes slot status without booking
 * 
 * @param locationId - Parking location ID
 * @returns Mutation result
 * 
 * @example
 * ```
 * const updateSlot = useUpdateSlotStatus(1);
 * 
 * const assignSlot = async (slotId: number) => {
 *   await updateSlot.mutateAsync({ 
 *     slotId, 
 *     status: 'occupied' 
 *   });
 * };
 * ```
 */
export function useUpdateSlotStatus(
  locationId: number
): UseMutationResult<void, Error, UpdateSlotParams> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: UpdateSlotParams) => {
      await api.patch(
        `/parking/slots/${params.slotId}/update/`,
        { status: params.status }
      );
    },
    
    onSuccess: (_, variables) => {
      // Only invalidate slots (bookings not affected)
      queryClient.invalidateQueries({ 
        queryKey: parkingKeys.slotsRoot(locationId) 
      });
      
      const action = variables.status === 'occupied' 
        ? 'assigned' 
        : 'freed';
      
      toast.success(`Slot ${action}`, {
        description: 'Slot status updated successfully',
        duration: 4000,
      });
    },
    
    onError: (error: Error) => {
      const errorMessage = error.message || 'Failed to update slot';
      
      toast.error('Update Failed', {
        description: errorMessage,
        duration: 5000,
      });
    },
  });
}
