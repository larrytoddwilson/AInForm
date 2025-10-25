import Link from 'next/link';

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24 bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-4xl w-full space-y-8 text-center">
        <h1 className="text-6xl font-bold text-gray-900">
          AI<span className="text-blue-600">n</span>Form
        </h1>
        <p className="text-xl text-gray-600">
          AI-Powered Forms + On-Site Chat Platform
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="text-4xl mb-4">📝</div>
            <h3 className="text-lg font-semibold mb-2">Smart Forms</h3>
            <p className="text-gray-600 text-sm">
              Create intelligent forms with AI-powered suggestions, validations, and dynamic choices
            </p>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="text-4xl mb-4">💬</div>
            <h3 className="text-lg font-semibold mb-2">Chat Widget</h3>
            <p className="text-gray-600 text-sm">
              Embeddable chat interface for conversational data capture and support
            </p>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="text-4xl mb-4">📊</div>
            <h3 className="text-lg font-semibold mb-2">Analytics</h3>
            <p className="text-gray-600 text-sm">
              Gain insights with sentiment analysis, topic clustering, and conversion metrics
            </p>
          </div>
        </div>

        <div className="flex gap-4 justify-center mt-8">
          <Link
            href="/forms"
            className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition"
          >
            View Forms
          </Link>
          <Link
            href="/demo"
            className="px-6 py-3 bg-gray-200 text-gray-800 rounded-lg font-semibold hover:bg-gray-300 transition"
          >
            Try Demo
          </Link>
        </div>

        <div className="mt-12 p-6 bg-white rounded-lg shadow-lg text-left">
          <h3 className="text-lg font-semibold mb-4">Quick Start</h3>
          <pre className="bg-gray-900 text-gray-100 p-4 rounded overflow-x-auto text-sm">
{`<!-- Embed the widget on any page -->
<script src="/widget/ai-forms-widget.js"></script>
<ai-forms-widget
  tenant="demo-tenant"
  form="your-form-id"
  theme="light"
  position="bottom-right"
></ai-forms-widget>`}
          </pre>
        </div>

        <div className="text-sm text-gray-500 mt-8">
          <p>Powered by OpenAI & Anthropic • Built with Next.js & TypeScript</p>
        </div>
      </div>
    </main>
  );
}
