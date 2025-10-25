/**
 * Slot filling and conflict resolution
 */

export interface Slot {
  name: string;
  value: any;
  confidence?: number;
  source?: 'user' | 'ai' | 'system';
  timestamp?: Date;
}

export interface SlotConfig {
  name: string;
  required: boolean;
  type?: 'string' | 'number' | 'boolean' | 'email' | 'phone' | 'date';
  validation?: (value: any) => boolean;
  description?: string;
}

export class SlotManager {
  private slots: Map<string, Slot> = new Map();
  private config: Map<string, SlotConfig> = new Map();

  constructor(slotConfigs: SlotConfig[] = []) {
    for (const config of slotConfigs) {
      this.config.set(config.name, config);
    }
  }

  /**
   * Set a slot value
   */
  setSlot(
    name: string,
    value: any,
    options: { confidence?: number; source?: 'user' | 'ai' | 'system' } = {}
  ): void {
    const existing = this.slots.get(name);

    // Conflict detection: if value changed and confidence is lower, ask for confirmation
    if (existing && existing.value !== value) {
      const newConfidence = options.confidence ?? 1.0;
      if (newConfidence < (existing.confidence ?? 1.0)) {
        // Lower confidence - might need user confirmation
        // This is handled by orchestrator
      }
    }

    this.slots.set(name, {
      name,
      value,
      confidence: options.confidence ?? 1.0,
      source: options.source ?? 'user',
      timestamp: new Date(),
    });
  }

  /**
   * Get a slot value
   */
  getSlot(name: string): Slot | undefined {
    return this.slots.get(name);
  }

  /**
   * Get slot value (just the value, not metadata)
   */
  getValue(name: string): any {
    return this.slots.get(name)?.value;
  }

  /**
   * Get all slots as object
   */
  getAllSlots(): Record<string, any> {
    const result: Record<string, any> = {};
    for (const [name, slot] of this.slots.entries()) {
      result[name] = slot.value;
    }
    return result;
  }

  /**
   * Get all slot metadata
   */
  getAllSlotMetadata(): Slot[] {
    return Array.from(this.slots.values());
  }

  /**
   * Check if all required slots are filled
   */
  isComplete(): boolean {
    for (const [name, config] of this.config.entries()) {
      if (config.required && !this.slots.has(name)) {
        return false;
      }
    }
    return true;
  }

  /**
   * Get missing required slots
   */
  getMissingSlots(): SlotConfig[] {
    const missing: SlotConfig[] = [];
    for (const [name, config] of this.config.entries()) {
      if (config.required && !this.slots.has(name)) {
        missing.push(config);
      }
    }
    return missing;
  }

  /**
   * Validate a slot value against its config
   */
  validateSlot(name: string, value: any): boolean {
    const config = this.config.get(name);
    if (!config) return true; // No config, assume valid

    // Type validation
    if (config.type) {
      switch (config.type) {
        case 'string':
          if (typeof value !== 'string') return false;
          break;
        case 'number':
          if (typeof value !== 'number') return false;
          break;
        case 'boolean':
          if (typeof value !== 'boolean') return false;
          break;
        case 'email':
          if (typeof value !== 'string' || !value.includes('@')) return false;
          break;
        case 'phone':
          if (typeof value !== 'string' || !/^\+?[\d\s-()]+$/.test(value)) return false;
          break;
      }
    }

    // Custom validation
    if (config.validation && !config.validation(value)) {
      return false;
    }

    return true;
  }

  /**
   * Clear all slots
   */
  clear(): void {
    this.slots.clear();
  }

  /**
   * Load slots from JSON
   */
  loadFromJson(json: Record<string, any>): void {
    for (const [name, value] of Object.entries(json)) {
      this.setSlot(name, value, { source: 'system' });
    }
  }
}
