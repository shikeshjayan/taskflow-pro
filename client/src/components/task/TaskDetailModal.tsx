import { useState } from 'react';
import { Trash2, Save, Plus, Users, Calendar, X } from 'lucide-react';
import { useBoardStore } from '@/store/boardStore';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Avatar } from '@/components/ui/Avatar';
import type { Task, TaskPriority, User, WorkspaceMember } from '@/types/index';

interface TaskDetailModalProps {
  task: Task | null;
  onClose: () => void;
}

export const TaskDetailModal = ({ task, onClose }: TaskDetailModalProps) => {
  if (!task) return null;

  const { currentWorkspace } = useBoardStore();
  const workspaceMembers = currentWorkspace?.members ?? [];

  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? '');
  const [priority, setPriority] = useState(task.priority);
  const [dueDate, setDueDate] = useState(task.dueDate ? toDateTimeLocal(task.dueDate) : '');
  const [labels, setLabels] = useState([...task.labels]);
  const [newLabel, setNewLabel] = useState('');
  const [assignees, setAssignees] = useState([...task.assignees]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const { updateTask, deleteTask } = useBoardStore();

  const memberOptions = workspaceMembers.filter(
    (m): m is WorkspaceMember & { user: User } => typeof m.user !== 'string'
  );

  const isAssigned = (userId: string) => assignees.includes(userId);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await updateTask(task._id, {
        title,
        description: description || undefined,
        priority,
        dueDate: dueDate ? new Date(dueDate).toISOString() : undefined,
        labels,
        assignees,
      });
      onClose();
    } catch (err: unknown) {
      const message =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response
              ?.data?.message
          : 'Failed to save task.';
      setError(typeof message === 'string' ? message : 'Failed to save task.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this task?')) {
      return;
    }
    setError(null);
    setDeleting(true);
    try {
      await deleteTask(task._id);
      onClose();
    } catch (err: unknown) {
      const message =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { message?: string } } }).response
              ?.data?.message
          : 'Failed to delete task.';
      setError(typeof message === 'string' ? message : 'Failed to delete task.');
    } finally {
      setDeleting(false);
    }
  };

  const addLabel = () => {
    const trimmed = newLabel.trim();
    if (!trimmed || labels.includes(trimmed)) {
      return;
    }
    setLabels([...labels, trimmed]);
    setNewLabel('');
  };

  const removeLabel = (label: string) => {
    setLabels(labels.filter((l) => l !== label));
  };

  const toggleAssignee = (userId: string) => {
    if (isAssigned(userId)) {
      setAssignees(assignees.filter((id) => id !== userId));
    } else {
      setAssignees([...assignees, userId]);
    }
  };

  const priorityOptions: Array<{ value: TaskPriority; label: string }> = [
    { value: 'Low', label: 'Low' },
    { value: 'Medium', label: 'Medium' },
    { value: 'High', label: 'High' },
    { value: 'Urgent', label: 'Urgent' },
  ];

  return (
    <Modal isOpen={true} onClose={onClose} title="Task Details">
      <form onSubmit={handleSave} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left column */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Input
                label="Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                autoFocus
              />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">Description</label>
              <textarea
                className="block w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-offset-0 focus:ring-indigo-500 focus:border-indigo-500"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
              />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="block w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-offset-0 focus:ring-indigo-500 focus:border-indigo-500"
              >
                {priorityOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">Due Date</label>
              <div className="relative">
                <input
                  type="datetime-local"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="block w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-offset-0 focus:ring-indigo-500 focus:border-indigo-500"
                />
                {dueDate && (
                  <button
                    type="button"
                    onClick={() => setDueDate('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-rose-600 hover:text-rose-700"
                    aria-label="Clear due date"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">Labels</label>
              <div className="flex flex-wrap gap-2">
                {labels.map((label) => (
                  <span
                    key={label}
                    className="inline-flex items-center gap-1.5 px-2 py-1 bg-slate-100 text-slate-700 text-xs border border-slate-200 rounded-full"
                  >
                    {label}
                    <button
                      type="button"
                      onClick={() => removeLabel(label)}
                      className="ml-1 p-0.5 text-slate-400 hover:text-rose-600"
                      aria-label={`Remove label ${label}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newLabel}
                    onChange={(e) => setNewLabel(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addLabel();
                      }
                    }}
                    placeholder="New label…"
                    className="px-2 py-1.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-offset-0 focus:ring-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={addLabel}
                    disabled={!newLabel.trim() || labels.includes(newLabel.trim())}
                    className="text-xs text-indigo-600 hover:text-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Add
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right column */}
          <div className="space-y-6">
            <div className="card p-4">
              <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                <Users className="w-4 h-4" /> Assignees
              </h3>
              <div className="flex flex-wrap gap-2">
                {assignees.map((assigneeId) => {
                  const member = memberOptions.find(
                    (m) =>
                      typeof m.user !== 'string' && m.user._id === assigneeId
                  );
                  const name = member
                    ? typeof member.user === 'string'
                      ? member.user.slice(0, 8)
                      : member.user.name
                    : assigneeId;
                  return (
                    <span
                      key={assigneeId}
                      className="inline-flex items-center gap-1.5 px-2 py-1 bg-indigo-50 text-indigo-700 text-xs border border-indigo-200 rounded-full"
                    >
                      <Avatar
                        name={name}
                        src={member
                          ? typeof member.user === 'string'
                            ? undefined
                            : member.user.avatar
                          : undefined}
                        size="sm"
                        className="border border-white"
                      />
                      <span>{name}</span>
                      <button
                        type="button"
                        onClick={() => toggleAssignee(assigneeId)}
                        className="ml-1 p-0.5 text-indigo-400 hover:text-indigo-600"
                        aria-label={`Unassign ${name}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    // Open a simple dropdown-like behavior: show unassigned members
                    // For now, cycle through assigning next available unassigned member
                    const unassigned = memberOptions.filter(
                      (m) =>
                        typeof m.user !== 'string' &&
                        !assignees.includes(m.user._id)
                    );
                    if (unassigned.length > 0) {
                      toggleAssignee(unassigned[0]!.user._id);
                    }
                  }}
                  disabled={
                    memberOptions.filter(
                      (m) =>
                        typeof m.user !== 'string' &&
                        !assignees.includes(m.user._id)
                    ).length === 0
                  }
                  className="text-xs text-indigo-600 hover:text-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" /> Assign
                </button>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Select workspace members to assign to this task.
              </p>
            </div>

            <div className="card p-4">
              <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                <Calendar className="w-4 h-4" /> Due Date
              </h3>
              <p className="text-sm text-slate-500">
                {dueDate ? new Date(dueDate).toLocaleString() : 'No due date set'}
              </p>
            </div>

            <div className="card p-4">
              <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                <Users className="w-4 h-4" /> Comments &amp; Activity
              </h3>
              <p className="text-sm text-slate-500">
                Comments &amp; Activity coming soon — backend endpoints not yet implemented.
              </p>
            </div>

            {error && (
              <div className="flex items-center gap-2 text-sm text-rose-600">
                <span className="w-4 h-4">{error}</span>
              </div>
            )}

            <div className="pt-4">
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className={`w-full btn-ghost text-rose-600 hover:bg-rose-50 ${
                  deleting ? 'opacity-50 cursor-wait' : ''
                }`}
              >
                {deleting ? (
                  <>Deleting...</>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4 mr-2" /> Delete Task
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t border-slate-200">
          <Button variant="secondary" type="button" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving} loading={saving}>
            <Save className="w-4 h-4 mr-2" /> Save
          </Button>
        </div>
      </form>
    </Modal>
  );
};

function toDateTimeLocal(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
