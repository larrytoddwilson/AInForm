import { LLMProvider } from '../providers/base';
import { ChatMessage, ChatOptions, StreamChunk } from '../types';
import { PromptTemplate } from '../prompts/template';
import { SlotManager, SlotConfig } from './slots';

export interface OrchestratorConfig {
  provider: LLMProvider;
  systemPrompt?: string;
  slotConfigs?: SlotConfig[];
  enableModeration?: boolean;
  enablePIIRedaction?: boolean;
  redactionPatterns?: RegExp[];
}

export interface CompletionRequest {
  messages: ChatMessage[];
  fieldId?: string;
  input?: string;
  slots?: Record<string, any>;
  options?: ChatOptions;
}

export class Orchestrator {
  private provider: LLMProvider;
  private systemPrompt: string;
  private slotManager: SlotManager;
  private enableModeration: boolean;
  private enablePIIRedaction: boolean;
  private redactionPatterns: RegExp[];

  constructor(config: OrchestratorConfig) {
    this.provider = config.provider;
    this.systemPrompt = config.systemPrompt || 'You are a helpful assistant.';
    this.slotManager = new SlotManager(config.slotConfigs);
    this.enableModeration = config.enableModeration ?? false;
    this.enablePIIRedaction = config.enablePIIRedaction ?? false;
    this.redactionPatterns = config.redactionPatterns || [
      // Email pattern
      /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
      // Phone pattern (simple)
      /\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/g,
      // SSN pattern
      /\b\d{3}-\d{2}-\d{4}\b/g,
    ];

    // Load initial slots if provided
    if (config.slotConfigs) {
      // Slots will be filled during conversation
    }
  }

  /**
   * Render a prompt template with current slots
   */
  renderPrompt(template: string, additionalContext: Record<string, any> = {}): string {
    const context = {
      ...this.slotManager.getAllSlots(),
      ...additionalContext,
    };
    return new PromptTemplate(template).render(context);
  }

  /**
   * Moderate content for safety
   */
  private async moderateContent(text: string): Promise<{ safe: boolean; reason?: string }> {
    if (!this.enableModeration) {
      return { safe: true };
    }

    if (!this.provider.moderate) {
      // Provider doesn't support moderation
      return { safe: true };
    }

    try {
      const result = await this.provider.moderate(text);
      if (result.flagged) {
        const flaggedCategories = Object.entries(result.categories || {})
          .filter(([_, flagged]) => flagged)
          .map(([category]) => category);

        return {
          safe: false,
          reason: `Content flagged for: ${flaggedCategories.join(', ')}`,
        };
      }
      return { safe: true };
    } catch (error) {
      console.error('Moderation error:', error);
      // Fail open - don't block if moderation fails
      return { safe: true };
    }
  }

  /**
   * Redact PII from text
   */
  private redactPII(text: string): string {
    if (!this.enablePIIRedaction) {
      return text;
    }

    let redacted = text;
    for (const pattern of this.redactionPatterns) {
      redacted = redacted.replace(pattern, '[REDACTED]');
    }
    return redacted;
  }

  /**
   * Stream a completion with orchestration
   */
  async *streamCompletion(request: CompletionRequest): AsyncIterable<StreamChunk> {
    // Load slots from request
    if (request.slots) {
      this.slotManager.loadFromJson(request.slots);
    }

    // Build messages with system prompt
    const messages: ChatMessage[] = [
      { role: 'system', content: this.systemPrompt },
      ...request.messages,
    ];

    // If there's input, add user message
    if (request.input) {
      // Moderate input
      const moderation = await this.moderateContent(request.input);
      if (!moderation.safe) {
        yield {
          text: `I'm sorry, but I can't process that request. ${moderation.reason || 'Content policy violation.'}`,
          finish: true,
        };
        return;
      }

      // Redact PII
      const processedInput = this.redactPII(request.input);
      messages.push({ role: 'user', content: processedInput });
    }

    // Stream from provider
    try {
      for await (const chunk of this.provider.streamChat(
        messages,
        request.options || { model: this.provider.getDefaultModel() }
      )) {
        yield chunk;
      }
    } catch (error: any) {
      yield {
        text: `Error: ${error.message}`,
        finish: true,
      };
    }
  }

  /**
   * Extract slots from user message using AI
   */
  async extractSlots(userMessage: string): Promise<Record<string, any>> {
    const missingSlots = this.slotManager.getMissingSlots();
    if (missingSlots.length === 0) {
      return {};
    }

    const extractionPrompt = `Extract the following information from the user's message: ${missingSlots.map((s) => s.name).join(', ')}
User message: "${userMessage}"

Output as JSON with extracted values. If a value is not present, omit it from the JSON.`;

    const messages: ChatMessage[] = [
      { role: 'system', content: 'You are a data extraction assistant. Extract requested information and output as JSON.' },
      { role: 'user', content: extractionPrompt },
    ];

    let fullResponse = '';
    for await (const chunk of this.provider.streamChat(messages, {
      model: this.provider.getDefaultModel(),
      jsonSchema: true,
    })) {
      if (chunk.text) {
        fullResponse += chunk.text;
      }
    }

    try {
      const extracted = JSON.parse(fullResponse);
      // Set extracted slots
      for (const [key, value] of Object.entries(extracted)) {
        if (this.slotManager.validateSlot(key, value)) {
          this.slotManager.setSlot(key, value, { source: 'ai', confidence: 0.8 });
        }
      }
      return extracted;
    } catch {
      return {};
    }
  }

  /**
   * Get slot manager instance
   */
  getSlotManager(): SlotManager {
    return this.slotManager;
  }

  /**
   * Check if conversation is complete
   */
  isComplete(): boolean {
    return this.slotManager.isComplete();
  }

  /**
   * Get next question to ask based on missing slots
   */
  getNextQuestion(): string | null {
    const missing = this.slotManager.getMissingSlots();
    if (missing.length === 0) {
      return null;
    }

    const nextSlot = missing[0];
    return `Could you please provide your ${nextSlot.description || nextSlot.name}?`;
  }
}
