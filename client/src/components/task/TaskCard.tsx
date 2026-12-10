import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ChevronRight } from 'lucide-react';
import { useBoardStore } from '@/store/boardStore';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import type { Task } from '@/types/index';

interface TaskCardProps {
  task: Task;
}

export const TaskCard = ({ task }: TaskCardProps) => {
  const { setSelectedTask } = useBoardStore();

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: task._id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const handleClick = () => {
    setSelectedTask(task);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={handleClick}
      className="card p-3 mb-3 cursor-pointer hover:shadow-sm transition-shadow group relative"
    >
      <Badge
        variant={task.priority}
        className="absolute top-2 left-2 z-10"
      >
        {task.priority}
      </Badge>
      <h4 className="font-medium text-slate-800 mt-2 mb-2 line-clamp-1">{task.title}</h4>
      <div className="flex items-center justify-between gap-2">
        {task.dueDate && (
          <span className="text-xs text-rose-600 flex items-center gap-1">
            {new Date(task.dueDate).toLocaleDateString()}
          </span>
        )}
        {task.assignees.length > 0 && (
          <div className="flex gap-1">
            {task.assignees.slice(0, 2).map((assigneeId) => (
              <Avatar key={assigneeId} name={assigneeId} size="sm" className="border border-white" />
            ))}
          </div>
        )}
        <ChevronRight className="w-3 h-3 text-slate-400 group-hover:text-slate-600" />
      </div>
    </div>
  );
};
