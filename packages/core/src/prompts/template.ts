/**
 * Simple template engine for binding variables into prompts
 * Supports {{variable}} syntax with graceful handling of missing values
 */

export interface TemplateContext {
  [key: string]: any;
}

export class PromptTemplate {
  private template: string;

  constructor(template: string) {
    this.template = template;
  }

  /**
   * Render template with context, handling missing variables gracefully
   */
  render(context: TemplateContext): string {
    return this.template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
      const value = context[key];

      // Handle missing values
      if (value === undefined || value === null) {
        return `[${key}]`; // Placeholder for missing value
      }

      // Convert to string
      if (typeof value === 'object') {
        return JSON.stringify(value);
      }

      return String(value);
    });
  }

  /**
   * Extract variable names from template
   */
  getVariables(): string[] {
    const matches = this.template.matchAll(/\{\{(\w+)\}\}/g);
    return Array.from(matches).map((m) => m[1]);
  }

  /**
   * Check if all required variables are present in context
   */
  hasAllVariables(context: TemplateContext): boolean {
    const required = this.getVariables();
    return required.every((v) => context[v] !== undefined && context[v] !== null);
  }

  /**
   * Get missing variables
   */
  getMissingVariables(context: TemplateContext): string[] {
    const required = this.getVariables();
    return required.filter((v) => context[v] === undefined || context[v] === null);
  }
}

/**
 * Create a template from string
 */
export function createTemplate(template: string): PromptTemplate {
  return new PromptTemplate(template);
}

/**
 * Quick render without creating template instance
 */
export function renderTemplate(template: string, context: TemplateContext): string {
  return new PromptTemplate(template).render(context);
}
