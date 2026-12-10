import { DndContext, useSensors, PointerSensor, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove } from '@dnd-kit/sortable';
import { ListColumn } from './ListColumn';
import { AddList } from './AddList';
import { useBoardStore } from '@/store/boardStore';

interface KanbanCanvasProps {
  boardId: string;
}

export const KanbanCanvas = ({ boardId }: KanbanCanvasProps) => {
  const sensors = useSensors({ sensor: PointerSensor, options: {} });
  const {
    lists,
    reorderLists,
    tasks,
    moveTask,
    filters,
    clearFilters,
  } = useBoardStore();

  const hasAnyFilter =
    filters.searchQuery !== '' ||
    filters.priorityFilter !== 'ALL' ||
    filters.assigneeFilter !== 'ALL';

  const handleDragEnd = (event: DragEndEvent) => {
    // Prevent drag-and-drop reordering while filters are active so
    // position indexing stays accurate against the underlying data.
    if (hasAnyFilter) {
      return;
    }

    const { active, over } = event;

    if (!over || active.id === over.id) {
      return;
    }

    const activeIsList = lists.some((l) => l._id === active.id);
    const overIsList = lists.some((l) => l._id === over.id);

    // List reorder: both active and over are list IDs
    if (activeIsList && overIsList) {
      const activeIndex = lists.findIndex((l) => l._id === active.id);
      const overIndex = lists.findIndex((l) => l._id === over.id);
      const orderedListIds = arrayMove(lists.map((l) => l._id), activeIndex, overIndex);
      reorderLists(boardId, orderedListIds);
      return;
    }

    // Task move: both active and over are task IDs
    if (!activeIsList && !overIsList) {
      const activeTask = tasks.find((t) => t._id === active.id);
      const overTask = tasks.find((t) => t._id === over.id);
      if (activeTask && overTask) {
        const destTasks = tasks
          .filter((t) => t.list === overTask.list)
          .sort((a, b) => a.position - b.position);
        const newPosition = destTasks.findIndex((t) => t._id === overTask._id);
        moveTask(activeTask._id, {
          targetListId: overTask.list,
          newPosition: newPosition >= 0 ? newPosition : destTasks.length,
        });
      }
    }
  };

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      {hasAnyFilter && (
        <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-amber-500" />
          <span className="text-sm text-amber-800">
            Filters are active — drag-and-drop reordering is disabled.{' '}
            <button
              type="button"
              onClick={clearFilters}
              className="ml-2 text-xs text-amber-600 underline hover:text-amber-800"
            >
              Clear filters
            </button>
          </span>
        </div>
      )}
      <div className="flex gap-5 overflow-x-auto h-[calc(100vh-3.5rem)] p-6">
        <SortableContext items={lists.map((list) => list._id)}>
          {lists.map((list) => (
            <ListColumn key={list._id} list={list} />
          ))}
          <AddList boardId={boardId} />
        </SortableContext>
      </div>
    </DndContext>
  );
};
