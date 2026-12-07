'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { apiClient, isApiClientError, type ApiVisionBoardItem } from '../../lib/api-client';
import { useAuth } from '../../lib/auth-context';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import { SkeletonCard } from '../ui/Skeleton';
import { useToast } from '../ui/Toast';

export interface VisionBoardSectionProps {
  items: ApiVisionBoardItem[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onItemsChange: (items: ApiVisionBoardItem[]) => void;
}

const HTTP_URL_REGEX = /^https?:\/\/.+/i;

export function VisionBoardSection({
  items,
  loading,
  error,
  onRetry,
  onItemsChange,
}: VisionBoardSectionProps) {
  const { isSuspended } = useAuth();
  const { showToast } = useToast();
  const [showAddForm, setShowAddForm] = useState(false);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newCaption, setNewCaption] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCaption, setEditCaption] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const atLimit = items.length >= 12;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedUrl = newImageUrl.trim();
    if (!HTTP_URL_REGEX.test(trimmedUrl)) {
      setActionError('Please enter a valid http:// or https:// image URL.');
      return;
    }
    if (newCaption.trim().length > 120) {
      setActionError('Caption must be 120 characters or fewer.');
      return;
    }

    setActionBusy(true);
    setActionError(null);
    try {
      const res = await apiClient.createVisionBoardItem({
        imageUrl: trimmedUrl,
        caption: newCaption.trim(),
      });
      onItemsChange([...items, res.data]);
      setNewImageUrl('');
      setNewCaption('');
      setShowAddForm(false);
      showToast({ title: 'Vision tile added', variant: 'success' });
    } catch (err) {
      const msg = isApiClientError(err) ? err.message : 'Unable to add vision board tile.';
      setActionError(msg);
      showToast({ title: 'Failed to add tile', description: msg, variant: 'error' });
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveEdit = async (id: string) => {
    if (editCaption.trim().length > 120) {
      setActionError('Caption must be 120 characters or fewer.');
      return;
    }
    setActionBusy(true);
    setActionError(null);
    try {
      const res = await apiClient.updateVisionBoardItem(id, { caption: editCaption.trim() });
      onItemsChange(items.map((item) => (item.id === id ? res.data : item)));
      setEditingId(null);
      showToast({ title: 'Vision caption updated', variant: 'success' });
    } catch (err) {
      const msg = isApiClientError(err) ? err.message : 'Unable to update vision board tile.';
      setActionError(msg);
      showToast({ title: 'Update failed', description: msg, variant: 'error' });
    } finally {
      setActionBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    setActionBusy(true);
    setActionError(null);
    try {
      await apiClient.deleteVisionBoardItem(id);
      onItemsChange(items.filter((item) => item.id !== id));
      showToast({ title: 'Vision tile removed', variant: 'info' });
    } catch (err) {
      const msg = isApiClientError(err) ? err.message : 'Unable to remove vision board tile.';
      setActionError(msg);
      showToast({ title: 'Remove failed', description: msg, variant: 'error' });
    } finally {
      setActionBusy(false);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= items.length || actionBusy) return;

    const reordered = [...items];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    setActionBusy(true);
    setActionError(null);
    try {
      const res = await apiClient.reorderVisionBoardItems(reordered.map((x) => x.id));
      onItemsChange(res.data);
    } catch (err) {
      const msg = isApiClientError(err) ? err.message : 'Unable to reorder vision board items.';
      setActionError(msg);
      showToast({ title: 'Reorder failed', description: msg, variant: 'error' });
    } finally {
      setActionBusy(false);
    }
  };

  if (loading) {
    return <SkeletonCard lines={4} />;
  }

  if (error) {
    return (
      <Card
        style={{
          padding: '24px',
          backgroundColor: 'var(--color-slate-card)',
          border: '1px solid rgba(255, 92, 92, 0.35)',
          borderRadius: 'var(--radius-xl)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <AlertCircle size={18} color="var(--color-error)" />
          <h2 className="font-heading" style={{ fontSize: '20px', color: 'var(--color-cream)' }}>
            Founder Vision Board
          </h2>
        </div>
        <p style={{ fontSize: '13px', color: 'var(--color-muted)' }}>{error}</p>
        <div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            iconLeft={<RefreshCw size={14} />}
            onClick={onRetry}
          >
            Retry Vision Board
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card
      style={{
        padding: '24px',
        backgroundColor: 'var(--color-slate-card)',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-xl)',
        display: 'flex',
        flexDirection: 'column',
        gap: '18px',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <span className="eyebrow" style={{ display: 'block', marginBottom: '4px' }}>
            Long-Term Compass
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h2 className="font-heading" style={{ fontSize: '20px', color: 'var(--color-cream)' }}>
              Vision Board
            </h2>
            <Badge variant="slate" size="sm">
              {items.length}/12
            </Badge>
          </div>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={isSuspended || atLimit || actionBusy}
          title={isSuspended ? 'Disabled in read-only suspended mode' : undefined}
          iconLeft={showAddForm ? <X size={14} /> : <Plus size={14} />}
          onClick={() => {
            if (isSuspended) return;
            setActionError(null);
            setShowAddForm((prev) => !prev);
          }}
        >
          {isSuspended
            ? 'Read-Only Mode'
            : showAddForm
              ? 'Cancel'
              : atLimit
                ? 'Limit Reached (12)'
                : 'Add Vision Tile'}
        </Button>
      </div>

      {actionError && (
        <div
          role="alert"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 12px',
            borderRadius: 'var(--radius-md)',
            backgroundColor: 'rgba(255, 92, 92, 0.14)',
            border: '1px solid rgba(255, 92, 92, 0.35)',
            color: '#ff9c9c',
            fontSize: '12px',
          }}
        >
          <AlertCircle size={14} />
          <span>{actionError}</span>
        </div>
      )}

      {showAddForm && (
        <form
          onSubmit={handleCreate}
          style={{
            padding: '16px',
            borderRadius: 'var(--radius-lg)',
            backgroundColor: 'var(--color-navy-deep)',
            border: '1px solid var(--color-border-raised)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <Input
            label="Image URL *"
            type="url"
            placeholder="https://images.unsplash.com/photo-..."
            value={newImageUrl}
            onChange={(e) => setNewImageUrl(e.target.value)}
            required
          />
          <Input
            label="Caption (Optional)"
            placeholder="Milestone or reminder for this tile"
            value={newCaption}
            onChange={(e) => setNewCaption(e.target.value)}
            maxLength={120}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <Button type="submit" variant="primary" size="sm" isLoading={actionBusy}>
              Save Tile
            </Button>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <div
          style={{
            padding: '28px 16px',
            borderRadius: 'var(--radius-lg)',
            border: '1px dashed var(--color-border-raised)',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <ImagePlus size={22} color="var(--color-gold)" />
          <p style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-cream)' }}>
            Your vision board is empty
          </p>
          <p style={{ fontSize: '12px', color: 'var(--color-muted)', maxWidth: '380px' }}>
            Add up to 12 visual anchors representing the company and founder life you are building.
          </p>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))',
            gap: '14px',
          }}
        >
          {items.map((item, idx) => {
            const safeSrc = HTTP_URL_REGEX.test(item.imageUrl) && !brokenImages[item.id];
            const isEditing = editingId === item.id;

            return (
              <div
                key={item.id}
                style={{
                  borderRadius: 'var(--radius-lg)',
                  backgroundColor: 'var(--color-navy-deep)',
                  border: '1px solid var(--color-border)',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <div
                  style={{
                    height: '124px',
                    backgroundColor: 'var(--color-slate)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                  }}
                >
                  {safeSrc ? (
                    <img
                      src={item.imageUrl}
                      alt={item.caption || 'Vision board item'}
                      onError={() => setBrokenImages((prev) => ({ ...prev, [item.id]: true }))}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        display: 'block',
                      }}
                    />
                  ) : (
                    <span style={{ fontSize: '11px', color: 'var(--color-muted)', padding: '8px' }}>
                      Preview unavailable
                    </span>
                  )}
                </div>

                <div
                  style={{
                    padding: '10px 12px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    flex: 1,
                    justifyContent: 'space-between',
                  }}
                >
                  {isEditing ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <input
                        value={editCaption}
                        onChange={(e) => setEditCaption(e.target.value)}
                        maxLength={120}
                        aria-label="Edit tile caption"
                        style={{
                          padding: '6px 8px',
                          fontSize: '12px',
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: 'var(--color-slate-card)',
                          border: '1px solid var(--color-border)',
                          color: 'var(--color-cream)',
                        }}
                      />
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <Button
                          type="button"
                          size="sm"
                          variant="primary"
                          onClick={() => void handleSaveEdit(item.id)}
                          disabled={actionBusy}
                        >
                          Save
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setEditingId(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p
                      style={{
                        fontSize: '12px',
                        color: item.caption ? 'var(--color-cream)' : 'var(--color-muted)',
                        lineHeight: 1.4,
                      }}
                    >
                      {item.caption || 'Untitled milestone'}
                    </p>
                  )}

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingTop: '4px',
                      borderTop: '1px solid var(--color-border)',
                    }}
                  >
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button
                        type="button"
                        aria-label="Move tile earlier"
                        disabled={isSuspended || idx === 0 || actionBusy}
                        onClick={() => {
                          if (!isSuspended) void handleMove(idx, -1);
                        }}
                        style={{
                          padding: '4px',
                          color:
                            isSuspended || idx === 0
                              ? 'var(--color-muted-dim)'
                              : 'var(--color-muted)',
                          cursor: isSuspended || idx === 0 ? 'not-allowed' : 'pointer',
                        }}
                      >
                        <ArrowLeft size={13} />
                      </button>
                      <button
                        type="button"
                        aria-label="Move tile later"
                        disabled={isSuspended || idx === items.length - 1 || actionBusy}
                        onClick={() => {
                          if (!isSuspended) void handleMove(idx, 1);
                        }}
                        style={{
                          padding: '4px',
                          color:
                            isSuspended || idx === items.length - 1
                              ? 'var(--color-muted-dim)'
                              : 'var(--color-muted)',
                          cursor:
                            isSuspended || idx === items.length - 1 ? 'not-allowed' : 'pointer',
                        }}
                      >
                        <ArrowRight size={13} />
                      </button>
                    </div>

                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        aria-label="Edit tile caption"
                        disabled={isSuspended || actionBusy}
                        onClick={() => {
                          if (isSuspended) return;
                          setEditingId(item.id);
                          setEditCaption(item.caption || '');
                        }}
                        style={{
                          padding: '4px',
                          color: isSuspended ? 'var(--color-muted-dim)' : 'var(--color-muted)',
                          cursor: isSuspended ? 'not-allowed' : 'pointer',
                        }}
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        aria-label="Delete vision tile"
                        disabled={isSuspended || actionBusy}
                        onClick={() => {
                          if (!isSuspended) void handleDelete(item.id);
                        }}
                        style={{
                          padding: '4px',
                          color: isSuspended ? 'var(--color-muted-dim)' : 'var(--color-error)',
                          cursor: isSuspended ? 'not-allowed' : 'pointer',
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
