// Unit tests for slot validation

import { describe, it, expect } from 'vitest';
import { validateSlot, validateAllSlots, isConversationComplete } from '../lib/slots';
import type { Slot, Form, ConversationState } from '../lib/types';

describe('Slot Validation', () => {
  describe('validateSlot', () => {
    it('should validate a valid string slot', () => {
      const slot: Slot = {
        name: 'name',
        type: 'string',
        description: 'Your name',
        validation: { required: true },
      };

      const result = validateSlot(slot, 'John Doe');
      expect(result.valid).toBe(true);
    });

    it('should validate a valid email slot', () => {
      const slot: Slot = {
        name: 'email',
        type: 'email',
        description: 'Your email',
      };

      expect(validateSlot(slot, 'test@example.com').valid).toBe(true);
      expect(validateSlot(slot, 'invalid-email').valid).toBe(false);
    });

    it('should validate a valid number slot', () => {
      const slot: Slot = {
        name: 'rating',
        type: 'number',
        description: 'Rating',
        validation: { min: 1, max: 10 },
      };

      expect(validateSlot(slot, 5).valid).toBe(true);
      expect(validateSlot(slot, 0).valid).toBe(false);
      expect(validateSlot(slot, 11).valid).toBe(false);
    });

    it('should allow optional slots to be empty', () => {
      const slot: Slot = {
        name: 'optional',
        type: 'string',
        description: 'Optional field',
        validation: { required: false },
      };

      const result = validateSlot(slot, undefined);
      expect(result.valid).toBe(true);
    });
  });

  describe('validateAllSlots', () => {
    const form: Form = {
      id: '123',
      title: 'Test Form',
      purpose: 'Testing',
      config: {
        required_slots: [
          {
            name: 'email',
            type: 'email',
            description: 'Email address',
            validation: { required: true },
          },
          {
            name: 'rating',
            type: 'number',
            description: 'Rating 1-10',
            validation: { required: true, min: 1, max: 10 },
          },
        ],
        optional_slots: [],
      },
      tone: 'friendly',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    it('should validate when all required slots are filled correctly', () => {
      const filledSlots = {
        email: 'test@example.com',
        rating: 8,
      };

      const result = validateAllSlots(form, filledSlots);
      expect(result.valid).toBe(true);
      expect(Object.keys(result.errors)).toHaveLength(0);
    });

    it('should fail when required slots are missing', () => {
      const filledSlots = {
        email: 'test@example.com',
        // rating is missing
      };

      const result = validateAllSlots(form, filledSlots);
      expect(result.valid).toBe(false);
      expect(result.errors.rating).toBeDefined();
    });

    it('should fail when slot values are invalid', () => {
      const filledSlots = {
        email: 'invalid-email',
        rating: 11, // Out of range
      };

      const result = validateAllSlots(form, filledSlots);
      expect(result.valid).toBe(false);
      expect(result.errors.email).toBeDefined();
      expect(result.errors.rating).toBeDefined();
    });
  });

  describe('isConversationComplete', () => {
    it('should return false when slots are pending', () => {
      const state: ConversationState = {
        conversation_id: '123',
        form: {
          id: '123',
          title: 'Test',
          purpose: 'Test',
          config: {
            required_slots: [
              { name: 'email', type: 'email', description: 'Email' },
            ],
            optional_slots: [],
          },
          tone: 'friendly',
          created_at: '',
          updated_at: '',
        },
        pending_slots: [
          { name: 'email', type: 'email', description: 'Email' },
        ],
        filled_slots: {},
        language: 'en',
        mode: 'ask',
      };

      expect(isConversationComplete(state)).toBe(false);
    });
  });
});
