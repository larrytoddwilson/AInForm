'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface SlotInput {
  name: string;
  type: string;
  description: string;
  question?: string;
  validation?: {
    required?: boolean;
    min?: number;
    max?: number;
    pattern?: string;
  };
}

export default function NewFormPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    purpose: '',
    tone: 'friendly',
  });

  const [requiredSlots, setRequiredSlots] = useState<SlotInput[]>([
    { name: '', type: 'string', description: '' },
  ]);

  const [optionalSlots, setOptionalSlots] = useState<SlotInput[]>([]);

  function addRequiredSlot() {
    setRequiredSlots([...requiredSlots, { name: '', type: 'string', description: '' }]);
  }

  function removeRequiredSlot(index: number) {
    setRequiredSlots(requiredSlots.filter((_, i) => i !== index));
  }

  function updateRequiredSlot(index: number, field: string, value: any) {
    const updated = [...requiredSlots];
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      updated[index] = {
        ...updated[index],
        [parent]: { ...(updated[index] as any)[parent], [child]: value },
      };
    } else {
      updated[index] = { ...updated[index], [field]: value };
    }
    setRequiredSlots(updated);
  }

  function addOptionalSlot() {
    setOptionalSlots([...optionalSlots, { name: '', type: 'string', description: '' }]);
  }

  function removeOptionalSlot(index: number) {
    setOptionalSlots(optionalSlots.filter((_, i) => i !== index));
  }

  function updateOptionalSlot(index: number, field: string, value: any) {
    const updated = [...optionalSlots];
    updated[index] = { ...updated[index], [field]: value };
    setOptionalSlots(updated);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch('/api/forms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          config: {
            required_slots: requiredSlots.filter((s) => s.name && s.description),
            optional_slots: optionalSlots.filter((s) => s.name && s.description),
          },
        }),
      });

      if (response.ok) {
        const form = await response.json();
        router.push(`/forms/${form.id}`);
      } else {
        alert('Failed to create form');
      }
    } catch (error) {
      console.error('Error creating form:', error);
      alert('Error creating form');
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
            <h1 className="text-3xl font-bold text-gray-900">Create Form</h1>
            <p className="text-gray-600 mt-1">
              Define your conversational form structure
            </p>
          </div>
          <Link
            href="/forms"
            className="text-primary-600 hover:text-primary-700 font-medium"
          >
            ← Back to Forms
          </Link>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="max-w-4xl mx-auto">
          {/* Basic Info */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Basic Information
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Form Title *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                  placeholder="e.g., Product Feedback Form"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Purpose *
                </label>
                <textarea
                  required
                  value={formData.purpose}
                  onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                  rows={3}
                  placeholder="Describe what this form aims to collect or achieve"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Conversation Tone
                </label>
                <select
                  value={formData.tone}
                  onChange={(e) => setFormData({ ...formData, tone: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                >
                  <option value="friendly">Friendly</option>
                  <option value="professional">Professional</option>
                  <option value="casual">Casual</option>
                  <option value="formal">Formal</option>
                </select>
              </div>
            </div>
          </div>

          {/* Required Slots */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-gray-900">
                Required Fields
              </h2>
              <button
                type="button"
                onClick={addRequiredSlot}
                className="text-primary-600 hover:text-primary-700 text-sm font-medium"
              >
                + Add Field
              </button>
            </div>

            <div className="space-y-4">
              {requiredSlots.map((slot, index) => (
                <div key={index} className="border border-gray-200 rounded-md p-4">
                  <div className="flex justify-between items-start mb-3">
                    <span className="text-sm font-medium text-gray-700">
                      Field {index + 1}
                    </span>
                    {requiredSlots.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeRequiredSlot(index)}
                        className="text-red-600 hover:text-red-700 text-sm"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Field name (e.g., email)"
                      value={slot.name}
                      onChange={(e) => updateRequiredSlot(index, 'name', e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-md text-sm"
                    />
                    <select
                      value={slot.type}
                      onChange={(e) => updateRequiredSlot(index, 'type', e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-md text-sm"
                    >
                      <option value="string">Text</option>
                      <option value="number">Number</option>
                      <option value="email">Email</option>
                      <option value="phone">Phone</option>
                      <option value="date">Date</option>
                      <option value="boolean">Yes/No</option>
                    </select>
                  </div>

                  <input
                    type="text"
                    placeholder="Description (what you're asking for)"
                    value={slot.description}
                    onChange={(e) => updateRequiredSlot(index, 'description', e.target.value)}
                    className="w-full mt-2 px-3 py-2 border border-gray-300 rounded-md text-sm"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Optional Slots */}
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-gray-900">
                Optional Fields
              </h2>
              <button
                type="button"
                onClick={addOptionalSlot}
                className="text-primary-600 hover:text-primary-700 text-sm font-medium"
              >
                + Add Field
              </button>
            </div>

            {optionalSlots.length === 0 ? (
              <p className="text-sm text-gray-500">No optional fields yet.</p>
            ) : (
              <div className="space-y-4">
                {optionalSlots.map((slot, index) => (
                  <div key={index} className="border border-gray-200 rounded-md p-4">
                    <div className="flex justify-between items-start mb-3">
                      <span className="text-sm font-medium text-gray-700">
                        Optional Field {index + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeOptionalSlot(index)}
                        className="text-red-600 hover:text-red-700 text-sm"
                      >
                        Remove
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="text"
                        placeholder="Field name"
                        value={slot.name}
                        onChange={(e) => updateOptionalSlot(index, 'name', e.target.value)}
                        className="px-3 py-2 border border-gray-300 rounded-md text-sm"
                      />
                      <select
                        value={slot.type}
                        onChange={(e) => updateOptionalSlot(index, 'type', e.target.value)}
                        className="px-3 py-2 border border-gray-300 rounded-md text-sm"
                      >
                        <option value="string">Text</option>
                        <option value="number">Number</option>
                        <option value="email">Email</option>
                        <option value="phone">Phone</option>
                        <option value="date">Date</option>
                        <option value="boolean">Yes/No</option>
                      </select>
                    </div>

                    <input
                      type="text"
                      placeholder="Description"
                      value={slot.description}
                      onChange={(e) => updateOptionalSlot(index, 'description', e.target.value)}
                      className="w-full mt-2 px-3 py-2 border border-gray-300 rounded-md text-sm"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Submit */}
          <div className="flex justify-end gap-4">
            <Link
              href="/forms"
              className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create Form'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
