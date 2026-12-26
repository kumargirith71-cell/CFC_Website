import { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Mail,
  MailOpen,
  Reply,
  Trash2,
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import type { ContactMessage, MessageStatus } from '@/types/portfolio';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LoadingState,
  extractErrorMessage,
  formatDateTime,
  formatRelativeTime,
  useToast,
} from './ui';

const FILTERS: { value: '' | MessageStatus; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'NEW', label: 'New' },
  { value: 'READ', label: 'Read' },
  { value: 'REPLIED', label: 'Replied' },
  { value: 'ARCHIVED', label: 'Archived' },
];

const STATUS_BADGE: Record<MessageStatus, 'orange' | 'blue' | 'green' | 'neutral'> = {
  NEW: 'orange',
  READ: 'blue',
  REPLIED: 'green',
  ARCHIVED: 'neutral',
};

const PAGE_SIZE = 12;

export default function MessagesModule() {
  const toast = useToast();
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [statusFilter, setStatusFilter] = useState<'' | MessageStatus>('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ContactMessage | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadMessages = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getMessages({
        status: statusFilter,
        page,
        size: PAGE_SIZE,
      });
      if (Array.isArray(res)) {
        const filtered = statusFilter ? res.filter((m) => m.status === statusFilter) : res;
        setMessages(filtered);
        setTotalPages(1);
        setTotalElements(filtered.length);
        setSelectedId((prev) =>
          prev && filtered.some((m) => m.id === prev) ? prev : (filtered[0]?.id ?? null),
        );
      } else {
        setMessages(res.content || []);
        setTotalPages(Math.max(1, res.totalPages || 1));
        setTotalElements(res.totalElements ?? (res.content?.length || 0));
        setSelectedId((prev) =>
          prev && (res.content || []).some((m) => m.id === prev)
            ? prev
            : (res.content?.[0]?.id ?? null),
        );
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load contact messages.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  const handleStatusChange = async (msg: ContactMessage, nextStatus: MessageStatus) => {
    if (msg.status === nextStatus) return;
    setUpdatingId(msg.id);
    try {
      const updated = await adminApi.updateMessageStatus(msg.id, nextStatus);
      setMessages((prev) => {
        const replaced = prev.map((m) => (m.id === msg.id ? { ...m, ...updated } : m));
        return statusFilter ? replaced.filter((m) => m.status === statusFilter) : replaced;
      });
      toast.success(`Marked as ${nextStatus}`);
    } catch (err) {
      toast.error('Status update failed', extractErrorMessage(err));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteMessage(deleteTarget.id);
      setMessages((prev) => prev.filter((m) => m.id !== deleteTarget.id));
      setTotalElements((c) => Math.max(0, c - 1));
      if (selectedId === deleteTarget.id) setSelectedId(null);
      toast.success('Message deleted');
      setDeleteTarget(null);
    } catch (err) {
      toast.error('Delete failed', extractErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const selected = messages.find((m) => m.id === selectedId) || null;

  return (
    <div className="space-y-5">
      {/* Status filter bar */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {FILTERS.map((f) => (
              <button
                key={f.label}
                type="button"
                onClick={() => {
                  setStatusFilter(f.value);
                  setPage(0);
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
                  statusFilter === f.value
                    ? 'bg-[#111111] text-white'
                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <span className="font-mono text-xs text-neutral-500">
            {totalElements} message{totalElements === 1 ? '' : 's'}
          </span>
        </div>
      </Card>

      {loading ? (
        <LoadingState label="Loading inbox..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadMessages} />
      ) : messages.length === 0 ? (
        <EmptyState
          icon={Mail}
          title={statusFilter ? `No ${statusFilter.toLowerCase()} messages` : 'Inbox is empty'}
          description="Incoming enquiries from your public portfolio contact form will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Message list */}
          <Card className="flex flex-col p-0 sm:p-0 xl:col-span-5">
            <div className="divide-y divide-neutral-100">
              {messages.map((msg) => {
                const isSelected = msg.id === selected?.id;
                return (
                  <button
                    key={msg.id}
                    type="button"
                    onClick={() => setSelectedId(msg.id)}
                    className={`flex w-full items-start justify-between gap-3 p-4 text-left transition ${
                      isSelected ? 'bg-[#FF5A1F]/[0.06]' : 'hover:bg-neutral-50'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        {msg.status === 'NEW' && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-[#FF5A1F]" />
                        )}
                        <span className="truncate text-sm font-bold text-[#171717]">
                          {msg.name}
                        </span>
                        <Badge variant={STATUS_BADGE[msg.status] || 'neutral'}>{msg.status}</Badge>
                      </div>
                      <p className="mt-0.5 truncate text-xs font-medium text-neutral-600">
                        {msg.subject || 'General Enquiry'}
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs text-neutral-500">{msg.message}</p>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-neutral-400">
                      {formatRelativeTime(msg.createdAt)}
                    </span>
                  </button>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-neutral-200 px-4 py-3 text-xs">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </Button>
                <span className="font-mono text-neutral-500">
                  Page {page + 1} / {totalPages}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page + 1 >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </Card>

          {/* Message Detail Pane */}
          <Card className="xl:col-span-7">
            {selected ? (
              <div className="space-y-5">
                <CardHeader
                  title={selected.subject || 'General Enquiry'}
                  description={`Received ${formatDateTime(selected.createdAt)}`}
                  actions={
                    <Badge variant={STATUS_BADGE[selected.status] || 'neutral'}>
                      {selected.status}
                    </Badge>
                  }
                />

                <div className="rounded-xl border border-neutral-200/80 bg-neutral-50/70 p-4 text-sm">
                  <p className="font-bold text-[#171717]">{selected.name}</p>
                  <a
                    href={`mailto:${selected.email}`}
                    className="mt-0.5 inline-block font-mono text-xs text-[#E94B0B] hover:underline"
                  >
                    {selected.email}
                  </a>
                </div>

                <div className="min-h-[180px] whitespace-pre-wrap rounded-xl border border-neutral-100 bg-white p-4 text-sm leading-relaxed text-[#171717]">
                  {selected.message}
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-neutral-200 pt-4">
                  <a
                    href={`mailto:${selected.email}?subject=${encodeURIComponent(
                      `Re: ${selected.subject || 'Portfolio Enquiry'}`,
                    )}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5A1F] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#E94B0B]"
                  >
                    <Reply className="h-3.5 w-3.5" /> Reply via Email
                  </a>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={updatingId === selected.id || selected.status === 'READ'}
                    onClick={() => handleStatusChange(selected, 'READ')}
                  >
                    <MailOpen className="h-3.5 w-3.5" /> Mark Read
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={updatingId === selected.id || selected.status === 'REPLIED'}
                    onClick={() => handleStatusChange(selected, 'REPLIED')}
                  >
                    <CheckCheck className="h-3.5 w-3.5" /> Mark Replied
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={updatingId === selected.id || selected.status === 'ARCHIVED'}
                    onClick={() => handleStatusChange(selected, 'ARCHIVED')}
                  >
                    <Archive className="h-3.5 w-3.5" /> Archive
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    className="ml-auto"
                    onClick={() => setDeleteTarget(selected)}
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex h-[320px] items-center justify-center text-sm text-neutral-400">
                Select a message to read details.
              </div>
            )}
          </Card>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Message"
        message={`Permanently delete the message from "${deleteTarget?.name}"?`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
