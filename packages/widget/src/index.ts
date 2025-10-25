import { AIFormsWidget } from './components/widget';

// Register the custom element
if (!customElements.get('ai-forms-widget')) {
  customElements.define('ai-forms-widget', AIFormsWidget);
}

export { AIFormsWidget };
