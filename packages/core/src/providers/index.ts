export { LLMProvider } from './base';
export { OpenAIProvider } from './openai';
export { AnthropicProvider } from './anthropic';
export * from '../types';

import { OpenAIProvider } from './openai';
import { AnthropicProvider } from './anthropic';
import { LLMProvider } from './base';
import { ProviderName } from '../types';

export interface ProviderConfig {
  openai?: {
    apiKey: string;
  };
  anthropic?: {
    apiKey: string;
  };
  defaultProvider?: ProviderName;
}

export class ProviderFactory {
  private providers: Map<ProviderName, LLMProvider> = new Map();
  private defaultProvider: ProviderName;

  constructor(config: ProviderConfig) {
    if (config.openai?.apiKey) {
      this.providers.set('openai', new OpenAIProvider(config.openai.apiKey));
    }

    if (config.anthropic?.apiKey) {
      this.providers.set('anthropic', new AnthropicProvider(config.anthropic.apiKey));
    }

    // Default to OpenAI if available, otherwise Anthropic
    this.defaultProvider =
      config.defaultProvider ||
      (this.providers.has('openai') ? 'openai' : 'anthropic');

    if (!this.providers.has(this.defaultProvider)) {
      throw new Error(
        `Default provider ${this.defaultProvider} is not configured`
      );
    }
  }

  getProvider(name?: ProviderName): LLMProvider {
    const providerName = name || this.defaultProvider;
    const provider = this.providers.get(providerName);

    if (!provider) {
      throw new Error(`Provider ${providerName} is not configured`);
    }

    return provider;
  }

  getDefaultProvider(): LLMProvider {
    return this.getProvider(this.defaultProvider);
  }

  hasProvider(name: ProviderName): boolean {
    return this.providers.has(name);
  }

  listProviders(): ProviderName[] {
    return Array.from(this.providers.keys());
  }
}
