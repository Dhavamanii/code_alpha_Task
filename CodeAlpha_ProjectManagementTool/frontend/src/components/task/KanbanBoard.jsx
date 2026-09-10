import { DndContext, DragOverlay, PointerSensor, TouchSensor, closestCorners, useSensor, useSensors } from "@dnd-kit/core";
import { useMemo, useState } from "react";
import { TASK_STATUSES } from "../../utils/constants";
import KanbanColumn from "./KanbanColumn";
import TaskCard from "./TaskCard";

export default function KanbanBoard({ tasks, onTaskClick, onAddTask, onMoveTask }) {
  const [activeTask, setActiveTask] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 8 } })
  );

  const columns = useMemo(() => {
    const grouped = {};
    for (const status of TASK_STATUSES) grouped[status.value] = [];
    for (const task of tasks) {
      if (!grouped[task.status]) grouped[task.status] = [];
      grouped[task.status].push(task);
    }
    for (const key of Object.keys(grouped)) {
      grouped[key].sort((a, b) => a.position - b.position);
    }
    return grouped;
  }, [tasks]);

  function handleDragStart(event) {
    const task = tasks.find((t) => t.id === event.active.id);
    setActiveTask(task || null);
  }

  function handleDragEnd(event) {
    const { active, over } = event;
    setActiveTask(null);
    if (!over) return;

    const activeTaskObj = tasks.find((t) => t.id === active.id);
    if (!activeTaskObj) return;

    let targetStatus = over.data?.current?.type === "column" ? over.data.current.status : null;
    let targetIndex = 0;

    if (!targetStatus) {
      const overTask = tasks.find((t) => t.id === over.id);
      if (overTask) {
        targetStatus = overTask.status;
        const columnTasks = columns[targetStatus] || [];
        targetIndex = columnTasks.findIndex((t) => t.id === overTask.id);
      }
    } else {
      targetIndex = (columns[targetStatus] || []).length;
    }

    if (!targetStatus) return;
    if (targetStatus === activeTaskObj.status && targetIndex === activeTaskObj.position) return;

    onMoveTask?.(activeTaskObj, targetStatus, targetIndex);
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="flex h-full gap-4 overflow-x-auto pb-4 no-scrollbar">
        {TASK_STATUSES.map((column) => (
          <KanbanColumn key={column.value} column={column} tasks={columns[column.value] || []} onTaskClick={onTaskClick} onAddTask={onAddTask} />
        ))}
      </div>
      <DragOverlay>{activeTask && <div className="w-[280px] rotate-2"><TaskCard task={activeTask} /></div>}</DragOverlay>
    </DndContext>
  );
}
