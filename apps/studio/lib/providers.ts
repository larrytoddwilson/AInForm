import { ProviderFactory, ProviderConfig } from '@ai-forms/core';

let providerFactory: ProviderFactory | null = null;

export function getProviderFactory(): ProviderFactory {
  if (!providerFactory) {
    const config: ProviderConfig = {};

    if (process.env.OPENAI_API_KEY) {
      config.openai = {
        apiKey: process.env.OPENAI_API_KEY,
      };
    }

    if (process.env.ANTHROPIC_API_KEY) {
      config.anthropic = {
        apiKey: process.env.ANTHROPIC_API_KEY,
      };
    }

    if (!config.openai && !config.anthropic) {
      throw new Error(
        'No AI provider configured. Set OPENAI_API_KEY or ANTHROPIC_API_KEY environment variable.'
      );
    }

    providerFactory = new ProviderFactory(config);
  }

  return providerFactory;
}
