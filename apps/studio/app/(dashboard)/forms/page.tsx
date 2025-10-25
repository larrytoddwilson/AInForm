export default function FormsPage() {
  return (
    <div className="min-h-screen p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">Forms</h1>
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-gray-600">
            Form builder UI coming soon. Use the API to create forms for now.
          </p>
          <div className="mt-4">
            <a
              href="/api/forms?tenantId=demo-tenant"
              className="text-blue-600 hover:underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              View forms via API →
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
