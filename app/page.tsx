import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-5xl font-bold text-gray-900 mb-4">
              AInForm
            </h1>
            <p className="text-xl text-gray-600 mb-8">
              AI-Powered Conversational Forms with RAG
            </p>
            <p className="text-gray-500 max-w-2xl mx-auto">
              Build intelligent forms that have natural conversations with users,
              powered by your own knowledge base and retrieval-augmented generation.
            </p>
          </div>

          {/* Quick Links */}
          <div className="grid md:grid-cols-2 gap-6 mb-12">
            <Link
              href="/dashboard"
              className="block p-6 bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow"
            >
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <svg
                    className="h-8 w-8 text-primary-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                    />
                  </svg>
                </div>
                <div className="ml-4">
                  <h2 className="text-lg font-semibold text-gray-900 mb-2">
                    Dashboard
                  </h2>
                  <p className="text-gray-600">
                    View analytics, conversation metrics, and form performance
                  </p>
                </div>
              </div>
            </Link>

            <Link
              href="/forms"
              className="block p-6 bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow"
            >
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <svg
                    className="h-8 w-8 text-primary-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                </div>
                <div className="ml-4">
                  <h2 className="text-lg font-semibold text-gray-900 mb-2">
                    Forms
                  </h2>
                  <p className="text-gray-600">
                    Create and manage your conversational forms
                  </p>
                </div>
              </div>
            </Link>

            <Link
              href="/ingest"
              className="block p-6 bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow"
            >
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <svg
                    className="h-8 w-8 text-primary-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                    />
                  </svg>
                </div>
                <div className="ml-4">
                  <h2 className="text-lg font-semibold text-gray-900 mb-2">
                    Ingest Content
                  </h2>
                  <p className="text-gray-600">
                    Upload files, add URLs, or paste text to build your knowledge base
                  </p>
                </div>
              </div>
            </Link>

            <Link
              href="/embed/demo"
              className="block p-6 bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow"
            >
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <svg
                    className="h-8 w-8 text-primary-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
                    />
                  </svg>
                </div>
                <div className="ml-4">
                  <h2 className="text-lg font-semibold text-gray-900 mb-2">
                    Demo Chat
                  </h2>
                  <p className="text-gray-600">
                    Try out the conversational interface
                  </p>
                </div>
              </div>
            </Link>
          </div>

          {/* Features */}
          <div className="bg-white rounded-lg shadow-md p-8 mb-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              Key Features
            </h2>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">
                  Retrieval-Augmented Generation
                </h3>
                <p className="text-gray-600 text-sm">
                  Ground AI responses in your own knowledge base using semantic search
                  and pgvector
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">
                  Streaming Responses
                </h3>
                <p className="text-gray-600 text-sm">
                  Real-time streaming responses via Server-Sent Events for a smooth UX
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">
                  Embeddable Widget
                </h3>
                <p className="text-gray-600 text-sm">
                  Drop a simple script tag on any website to embed your conversational form
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">
                  Smart Slot Filling
                </h3>
                <p className="text-gray-600 text-sm">
                  Automatically extract and validate structured data from natural conversations
                </p>
              </div>
            </div>
          </div>

          {/* Quick Start */}
          <div className="bg-primary-50 rounded-lg p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Quick Start
            </h2>
            <ol className="list-decimal list-inside space-y-2 text-gray-700">
              <li>Create a form with required fields in the Forms section</li>
              <li>Ingest your knowledge base (docs, URLs, or text snippets)</li>
              <li>Embed the widget on your site or test in the demo</li>
              <li>Monitor conversations and analytics in the Dashboard</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
