// Slot management and validation for conversational forms
// Handles slot extraction, validation, and conversation flow

import { z } from 'zod';
import { chat } from './llm';
import type { Slot, Form, ConversationState, LLMMessage } from './types';

/**
 * Create a Zod schema for a slot based on its type and validation rules
 */
function createSlotSchema(slot: Slot): z.ZodType {
  let schema: z.ZodType;

  switch (slot.type) {
    case 'string':
      schema = z.string();
      if (slot.validation?.pattern) {
        schema = (schema as z.ZodString).regex(
          new RegExp(slot.validation.pattern),
          `Invalid format for ${slot.name}`
        );
      }
      break;

    case 'number':
      schema = z.number();
      if (slot.validation?.min !== undefined) {
        schema = (schema as z.ZodNumber).min(slot.validation.min);
      }
      if (slot.validation?.max !== undefined) {
        schema = (schema as z.ZodNumber).max(slot.validation.max);
      }
      break;

    case 'email':
      schema = z.string().email(`Invalid email format for ${slot.name}`);
      break;

    case 'phone':
      schema = z
        .string()
        .regex(/^[\d\s\-\+\(\)]+$/, `Invalid phone number format for ${slot.name}`);
      break;

    case 'date':
      schema = z.string().datetime({ message: `Invalid date format for ${slot.name}` });
      break;

    case 'boolean':
      schema = z.boolean();
      break;

    default:
      schema = z.string();
  }

  // Make optional if not required
  if (!slot.validation?.required) {
    schema = schema.optional();
  }

  return schema;
}

/**
 * Validate a slot value against its schema
 */
export function validateSlot(slot: Slot, value: any): { valid: boolean; error?: string } {
  try {
    const schema = createSlotSchema(slot);
    schema.parse(value);
    return { valid: true };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { valid: false, error: error.errors[0].message };
    }
    return { valid: false, error: 'Validation failed' };
  }
}

/**
 * Validate all filled slots in a conversation state
 */
export function validateAllSlots(
  form: Form,
  filledSlots: Record<string, any>
): { valid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};

  // Check all required slots
  for (const slot of form.config.required_slots) {
    const value = filledSlots[slot.name];

    if (value === undefined || value === null || value === '') {
      errors[slot.name] = `${slot.name} is required`;
      continue;
    }

    const result = validateSlot(slot, value);
    if (!result.valid) {
      errors[slot.name] = result.error || 'Invalid value';
    }
  }

  // Check optional slots if present
  for (const slot of form.config.optional_slots || []) {
    const value = filledSlots[slot.name];
    if (value !== undefined && value !== null && value !== '') {
      const result = validateSlot(slot, value);
      if (!result.valid) {
        errors[slot.name] = result.error || 'Invalid value';
      }
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Extract slot values from conversation using LLM
 * Uses structured extraction to identify filled slots from messages
 */
export async function extractSlots(
  form: Form,
  conversationMessages: Array<{ role: string; content: string }>,
  currentSlots: Record<string, any>
): Promise<Record<string, any>> {
  // Build extraction prompt
  const allSlots = [...form.config.required_slots, ...(form.config.optional_slots || [])];

  const slotDescriptions = allSlots
    .map(
      (slot) =>
        `- ${slot.name} (${slot.type}): ${slot.description}${slot.validation?.required ? ' [REQUIRED]' : ''}`
    )
    .join('\n');

  const recentMessages = conversationMessages
    .slice(-6) // Last 6 messages for context
    .map((m) => `${m.role}: ${m.content}`)
    .join('\n');

  const messages: LLMMessage[] = [
    {
      role: 'system',
      content: `You are a data extraction assistant. Extract slot values from the conversation.
Return ONLY a JSON object with slot names as keys and extracted values as values.
If a value is not mentioned or unclear, omit that key from the JSON.
Only extract information explicitly stated by the user.

Available slots:
${slotDescriptions}

Current values:
${JSON.stringify(currentSlots, null, 2)}`,
    },
    {
      role: 'user',
      content: `Extract slot values from this conversation:\n\n${recentMessages}\n\nReturn only the JSON object with extracted values.`,
    },
  ];

  try {
    const response = await chat(messages, { temperature: 0, max_tokens: 500 });

    // Parse JSON response
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.warn('No JSON found in extraction response');
      return currentSlots;
    }

    const extracted = JSON.parse(jsonMatch[0]);

    // Merge with current slots
    return { ...currentSlots, ...extracted };
  } catch (error) {
    console.error('Error extracting slots:', error);
    return currentSlots; // Return current state on error
  }
}

/**
 * Get the next question to ask based on pending slots
 */
export function getNextQuestion(state: ConversationState): string | null {
  if (state.pending_slots.length === 0) {
    return null; // All slots filled
  }

  const nextSlot = state.pending_slots[0];

  // Use custom question if provided, otherwise generate one
  if (nextSlot.question) {
    return nextSlot.question;
  }

  // Generate a friendly question based on slot type
  return generateSlotQuestion(nextSlot, state.form.tone);
}

/**
 * Generate a natural question for a slot
 */
function generateSlotQuestion(slot: Slot, tone: string): string {
  const friendlyPrefix = tone === 'friendly' ? 'Great! ' : '';
  const casualPrefix = tone === 'casual' ? 'Cool! ' : '';
  const prefix = friendlyPrefix || casualPrefix || '';

  switch (slot.type) {
    case 'email':
      return `${prefix}What's your email address?`;
    case 'phone':
      return `${prefix}What's your phone number?`;
    case 'date':
      return `${prefix}What ${slot.description.toLowerCase()}?`;
    case 'number':
      if (slot.name.includes('rating') || slot.name.includes('score')) {
        const range = slot.validation?.min && slot.validation?.max
          ? ` from ${slot.validation.min} to ${slot.validation.max}`
          : '';
        return `${prefix}How would you rate it${range}?`;
      }
      return `${prefix}What's the ${slot.description.toLowerCase()}?`;
    default:
      return `${prefix}${slot.description.endsWith('?') ? slot.description : slot.description + '?'}`;
  }
}

/**
 * Initialize conversation state for a form
 */
export function initializeConversationState(
  form: Form,
  conversationId: string,
  language: string = 'en'
): ConversationState {
  return {
    conversation_id: conversationId,
    form,
    pending_slots: [...form.config.required_slots],
    filled_slots: {},
    language,
    mode: 'ask',
  };
}

/**
 * Update conversation state after receiving user input
 */
export async function updateConversationState(
  state: ConversationState,
  messages: Array<{ role: string; content: string }>
): Promise<ConversationState> {
  // Extract slots from conversation
  const updatedSlots = await extractSlots(state.form, messages, state.filled_slots);

  // Update filled and pending slots
  const filledSlotNames = new Set(Object.keys(updatedSlots));
  const pendingSlots = state.form.config.required_slots.filter(
    (slot) => !filledSlotNames.has(slot.name)
  );

  return {
    ...state,
    filled_slots: updatedSlots,
    pending_slots: pendingSlots,
  };
}

/**
 * Check if conversation is complete (all required slots filled and valid)
 */
export function isConversationComplete(state: ConversationState): boolean {
  if (state.pending_slots.length > 0) return false;

  const validation = validateAllSlots(state.form, state.filled_slots);
  return validation.valid;
}

/**
 * Format validation errors for user feedback
 */
export function formatValidationErrors(errors: Record<string, string>): string {
  const errorMessages = Object.entries(errors)
    .map(([slot, error]) => `- ${error}`)
    .join('\n');

  return `I noticed some issues with the information provided:\n${errorMessages}\n\nCould you please provide the correct information?`;
}
