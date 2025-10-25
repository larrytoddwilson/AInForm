'use client';

import { useEffect } from 'react';

export default function DemoPage() {
  useEffect(() => {
    // Load widget script dynamically
    const script = document.createElement('script');
    script.src = '/widget/ai-forms-widget.js';
    script.async = true;
    document.body.appendChild(script);

    return () => {
      document.body.removeChild(script);
    };
  }, []);

  return (
    <div className="min-h-screen p-8 bg-gray-50">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">Widget Demo</h1>

        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Interactive Demo</h2>
          <p className="text-gray-600 mb-4">
            The chat widget should appear in the bottom-right corner of this page. Click the
            chat icon to start a conversation.
          </p>
          <p className="text-sm text-gray-500">
            This demo uses the seeded "Support Intake" form from the database.
          </p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Sample Content</h2>
          <p className="text-gray-600 mb-4">
            This is a sample page to demonstrate the widget. Scroll down to see how it behaves.
          </p>
          <div className="space-y-4">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="p-4 bg-gray-50 rounded">
                <h3 className="font-semibold mb-2">Section {i + 1}</h3>
                <p className="text-gray-600">
                  Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod
                  tempor incididunt ut labore et dolore magna aliqua.
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Widget will be injected here */}
      <ai-forms-widget
        api-url="http://localhost:3000/api"
        tenant="demo-tenant"
        theme="light"
        position="bottom-right"
      ></ai-forms-widget>
    </div>
  );
}
