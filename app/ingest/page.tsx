'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import type { Form, KnowledgeSource } from '@/lib/types';

export default function IngestPage() {
  const [forms, setForms] = useState<Form[]>([]);
  const [selectedFormId, setSelectedFormId] = useState('');
  const [sources, setSources] = useState<KnowledgeSource[]>([]);
  const [activeTab, setActiveTab] = useState<'text' | 'url' | 'file'>('text');
  const [loading, setLoading] = useState(false);

  const [textInput, setTextInput] = useState({ title: '', content: '' });
  const [urlInput, setUrlInput] = useState('');
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    fetchForms();
  }, []);

  useEffect(() => {
    if (selectedFormId) {
      fetchSources();
    }
  }, [selectedFormId]);

  async function fetchForms() {
    try {
      const response = await fetch('/api/forms');
      if (response.ok) {
        const data = await response.json();
        setForms(data);
        if (data.length > 0 && !selectedFormId) {
          setSelectedFormId(data[0].id);
        }
      }
    } catch (error) {
      console.error('Error fetching forms:', error);
    }
  }

  async function fetchSources() {
    try {
      const response = await fetch(`/api/ingest?form_id=${selectedFormId}`);
      if (response.ok) {
        const data = await response.json();
        setSources(data);
      }
    } catch (error) {
      console.error('Error fetching sources:', error);
    }
  }

  async function handleTextSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!textInput.title || !textInput.content) return;

    setLoading(true);
    try {
      const response = await fetch('/api/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          form_id: selectedFormId,
          type: 'snippet',
          title: textInput.title,
          content: textInput.content,
        }),
      });

      if (response.ok) {
        setTextInput({ title: '', content: '' });
        alert('Text snippet ingested successfully!');
        fetchSources();
      } else {
        alert('Failed to ingest text');
      }
    } catch (error) {
      console.error('Error ingesting text:', error);
      alert('Error ingesting text');
    } finally {
      setLoading(false);
    }
  }

  async function handleUrlSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!urlInput) return;

    setLoading(true);
    try {
      const response = await fetch('/api/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          form_id: selectedFormId,
          type: 'url',
          url: urlInput,
        }),
      });

      if (response.ok) {
        setUrlInput('');
        alert('URL ingestion started! Check status below.');
        fetchSources();
      } else {
        alert('Failed to start URL ingestion');
      }
    } catch (error) {
      console.error('Error ingesting URL:', error);
      alert('Error ingesting URL');
    } finally {
      setLoading(false);
    }
  }

  async function handleFileSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('form_id', selectedFormId);
      formData.append('type', 'file');
      formData.append('file', file);

      const response = await fetch('/api/ingest', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        setFile(null);
        alert('File ingested successfully!');
        fetchSources();
      } else {
        alert('Failed to ingest file');
      }
    } catch (error) {
      console.error('Error ingesting file:', error);
      alert('Error ingesting file');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Ingest Content</h1>
            <p className="text-gray-600 mt-1">
              Build your knowledge base for RAG-powered responses
            </p>
          </div>
          <Link
            href="/"
            className="text-primary-600 hover:text-primary-700 font-medium"
          >
            ← Back to Home
          </Link>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Ingest Form */}
          <div>
            {/* Form Selector */}
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Form
              </label>
              <select
                value={selectedFormId}
                onChange={(e) => setSelectedFormId(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
              >
                {forms.map((form) => (
                  <option key={form.id} value={form.id}>
                    {form.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Tabs */}
            <div className="bg-white rounded-lg shadow">
              <div className="border-b border-gray-200">
                <nav className="flex -mb-px">
                  <button
                    onClick={() => setActiveTab('text')}
                    className={`px-6 py-3 text-sm font-medium ${
                      activeTab === 'text'
                        ? 'border-b-2 border-primary-600 text-primary-600'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    Text Snippet
                  </button>
                  <button
                    onClick={() => setActiveTab('url')}
                    className={`px-6 py-3 text-sm font-medium ${
                      activeTab === 'url'
                        ? 'border-b-2 border-primary-600 text-primary-600'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    URL
                  </button>
                  <button
                    onClick={() => setActiveTab('file')}
                    className={`px-6 py-3 text-sm font-medium ${
                      activeTab === 'file'
                        ? 'border-b-2 border-primary-600 text-primary-600'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    File
                  </button>
                </nav>
              </div>

              <div className="p-6">
                {activeTab === 'text' && (
                  <form onSubmit={handleTextSubmit} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Title *
                      </label>
                      <input
                        type="text"
                        required
                        value={textInput.title}
                        onChange={(e) => setTextInput({ ...textInput, title: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md"
                        placeholder="e.g., Product Documentation"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Content *
                      </label>
                      <textarea
                        required
                        value={textInput.content}
                        onChange={(e) => setTextInput({ ...textInput, content: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md"
                        rows={8}
                        placeholder="Paste your text content here..."
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading || !selectedFormId}
                      className="w-full px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50"
                    >
                      {loading ? 'Ingesting...' : 'Ingest Text'}
                    </button>
                  </form>
                )}

                {activeTab === 'url' && (
                  <form onSubmit={handleUrlSubmit} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        URL *
                      </label>
                      <input
                        type="url"
                        required
                        value={urlInput}
                        onChange={(e) => setUrlInput(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md"
                        placeholder="https://example.com/docs"
                      />
                      <p className="text-sm text-gray-500 mt-1">
                        We'll fetch and extract text content from this URL
                      </p>
                    </div>
                    <button
                      type="submit"
                      disabled={loading || !selectedFormId}
                      className="w-full px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50"
                    >
                      {loading ? 'Fetching...' : 'Fetch & Ingest URL'}
                    </button>
                  </form>
                )}

                {activeTab === 'file' && (
                  <form onSubmit={handleFileSubmit} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        File *
                      </label>
                      <input
                        type="file"
                        accept=".txt,.md,.pdf"
                        onChange={(e) => setFile(e.target.files?.[0] || null)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md"
                      />
                      <p className="text-sm text-gray-500 mt-1">
                        Supported: .txt, .md, .pdf
                      </p>
                    </div>
                    <button
                      type="submit"
                      disabled={loading || !file || !selectedFormId}
                      className="w-full px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50"
                    >
                      {loading ? 'Uploading...' : 'Upload & Ingest File'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>

          {/* Sources List */}
          <div>
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Knowledge Sources
              </h2>
              {sources.length === 0 ? (
                <p className="text-gray-500 text-center py-8">
                  No sources yet. Ingest some content to get started!
                </p>
              ) : (
                <div className="space-y-3">
                  {sources.map((source) => (
                    <div
                      key={source.id}
                      className="border border-gray-200 rounded-md p-4"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-medium text-gray-900">{source.title}</h3>
                        <span
                          className={`text-xs px-2 py-1 rounded-full ${
                            source.status === 'completed'
                              ? 'bg-green-100 text-green-800'
                              : source.status === 'failed'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-yellow-100 text-yellow-800'
                          }`}
                        >
                          {source.status}
                        </span>
                      </div>
                      <div className="text-sm text-gray-600">
                        <span className="capitalize">{source.type}</span>
                        {source.url && (
                          <>
                            {' • '}
                            <a
                              href={source.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-primary-600 hover:underline"
                            >
                              View source
                            </a>
                          </>
                        )}
                      </div>
                      {source.error && (
                        <p className="text-sm text-red-600 mt-2">{source.error}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
